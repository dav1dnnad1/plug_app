// pages/api/bookings/webhook.ts
import { buffer } from "micro";
import Stripe from "stripe";
import { serverSupabase } from "@/lib/serverSupabase";

export const config = { api: { bodyParser: false } };

const stripe = new Stripe(process.env.STRIPE_SECRET!, { apiVersion: "2024-08-14" });

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const sig = req.headers["stripe-signature"]!;
  const buf = await buffer(req);
  let event;
  try {
    event = stripe.webhooks.constructEvent(buf.toString(), sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err: any) {
    console.error("Webhook signature error:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object as Stripe.PaymentIntent;
    const bookingId = pi.metadata?.bookingId;
    if (bookingId) {
      // mark booking paid
      await serverSupabase.from("bookings").update({ status: "paid" }).eq("id", bookingId);
      // create conversation entry for chat (optional)
      const booking = await serverSupabase.from("bookings").select("*").eq("id", bookingId).single();
      if (booking.data) {
        await serverSupabase.from("conversations").insert([{
          booking_id: bookingId,
          user_id: booking.data.user_id,
          provider_id: booking.data.provider_id
        }]);
      }
    }
  }

  res.json({ received: true });
}
