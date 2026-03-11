// pages/api/bookings/create.ts
import type { NextApiRequest, NextApiResponse } from "next";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-11-20.acacia",
});

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      service_id,
      provider_id,
      user_id,
      amount,
      scheduled_for,
      duration,
      notes,
    } = req.body;

    // Validate inputs
    if (!service_id || !provider_id || !user_id || !amount) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Create booking in database with PENDING status
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert([
        {
          user_id,
          provider_id,
          service_id,
          amount: parseFloat(amount),
          scheduled_for: scheduled_for || null,
          duration: duration || null,
          notes: notes || null,
          status: "pending", // Awaiting payment
          payment_status: "pending",
          created_at: new Date().toISOString(),
        },
      ])
      .select()
      .single();

    if (bookingError) {
      throw new Error(bookingError.message);
    }

    // Create Stripe Payment Intent with ESCROW metadata
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(parseFloat(amount) * 100), // Convert to kobo/cents
      currency: "ngn",
      metadata: {
        booking_id: booking.id,
        service_id,
        provider_id,
        user_id,
        escrow: "true", // Mark as escrow payment
      },
      description: `Booking for service ${service_id}`,
      // Automatic payment methods
      automatic_payment_methods: {
        enabled: true,
      },
    });

    // Update booking with payment intent ID
    await supabase
      .from("bookings")
      .update({
        payment_intent_id: paymentIntent.id,
        payment_status: "held", // Money is held in escrow
      })
      .eq("id", booking.id);

    // Set escrow release date (48 hours from now)
    const escrowReleaseDate = new Date();
    escrowReleaseDate.setHours(escrowReleaseDate.getHours() + 48);

    await supabase
      .from("bookings")
      .update({
        escrow_release_date: escrowReleaseDate.toISOString(),
      })
      .eq("id", booking.id);

    return res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      bookingId: booking.id,
      escrowReleaseDate: escrowReleaseDate.toISOString(),
    });
  } catch (error: any) {
    console.error("Booking creation error:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
}