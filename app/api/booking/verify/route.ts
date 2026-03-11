import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyPayment, calculateProviderPayout } from "@/lib/paystack";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { reference } = body;

    if (!reference) {
      return NextResponse.json({ error: "Reference required" }, { status: 400 });
    }

    // Verify payment with Paystack
    const verification = await verifyPayment(reference);

    if (!verification.status || verification.data.status !== "success") {
      return NextResponse.json(
        { error: "Payment verification failed", details: verification },
        { status: 400 }
      );
    }

    // Create Supabase client
    const supabase = createClient();

    // Find booking by payment reference
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("*")
      .eq("payment_reference", reference)
      .single();

    if (bookingError || !booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // Update booking status
    const { error: updateError } = await supabase
      .from("bookings")
      .update({
        payment_status: "paid",
        status: "confirmed",
        paid_at: new Date().toISOString(),
      })
      .eq("id", booking.id);

    if (updateError) {
      throw updateError;
    }

    // Calculate escrow release date (48 hours from now)
    const escrowReleaseDate = new Date();
    escrowReleaseDate.setHours(escrowReleaseDate.getHours() + 48);

    // Update booking with escrow info
    await supabase
      .from("bookings")
      .update({
        escrow_release_date: escrowReleaseDate.toISOString(),
        provider_payout: calculateProviderPayout(verification.data.amount / 100), // Convert from kobo
      })
      .eq("id", booking.id);

    // Create notification for provider
    await supabase.from("notifications").insert({
      user_id: booking.provider_id,
      type: "booking",
      title: "New Booking Request!",
      message: `You have a new booking request from ${booking.customer_name}`,
      link: `/bookings`,
      is_read: false,
    });

    // Create notification for customer
    await supabase.from("notifications").insert({
      user_id: booking.customer_id,
      type: "booking",
      title: "Booking Confirmed!",
      message: `Your booking has been confirmed. Payment successful.`,
      link: `/bookings`,
      is_read: false,
    });

    return NextResponse.json({
      success: true,
      booking: booking,
      message: "Payment verified successfully",
    });

  } catch (error: any) {
    console.error("Payment verification error:", error);
    return NextResponse.json(
      { error: error.message || "Payment verification failed" },
      { status: 500 }
    );
  }
}