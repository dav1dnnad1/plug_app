import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generatePaymentReference } from "@/lib/paystack";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { serviceId, bookingDate, bookingTime, specialRequests, customerName, customerPhone, customerEmail } = body;

    // Create Supabase client
    const supabase = createClient();

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get service details
    const { data: service, error: serviceError } = await supabase
      .from("services")
      .select("*, provider_id")
      .eq("id", serviceId)
      .single();

    if (serviceError || !service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    // Create booking record with pending payment
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        service_id: serviceId,
        provider_id: service.provider_id,
        customer_id: user.id,
        booking_date: bookingDate,
        booking_time: bookingTime,
        total_amount: service.price,
        status: "pending",
        payment_status: "pending",
        special_requests: specialRequests,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
      })
      .select()
      .single();

    if (bookingError || !booking) {
      return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
    }

    // Generate payment reference
    const reference = generatePaymentReference(booking.id);

    // Update booking with payment reference
    await supabase
      .from("bookings")
      .update({ payment_reference: reference })
      .eq("id", booking.id);

    return NextResponse.json({
      success: true,
      bookingId: booking.id,
      reference: reference,
      email: customerEmail,
      amount: service.price,
      publicKey: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
    });

  } catch (error: any) {
    console.error("Payment initialization error:", error);
    return NextResponse.json(
      { error: error.message || "Payment initialization failed" },
      { status: 500 }
    );
  }
}