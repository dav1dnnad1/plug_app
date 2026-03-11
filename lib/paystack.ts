// Paystack utility functions
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_PUBLIC_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;

export interface PaystackInitResponse {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data: {
    status: string;
    reference: string;
    amount: number;
    customer: {
      email: string;
    };
  };
}

// Initialize payment
export async function initializePayment(
  email: string,
  amount: number, // in naira
  reference: string,
  metadata?: any
): Promise<PaystackInitResponse> {
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: amount * 100, // Convert to kobo
      reference,
      callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/booking/verify`,
      metadata: {
        ...metadata,
        cancel_action: `${process.env.NEXT_PUBLIC_APP_URL}/bookings`
      }
    }),
  });

  const data = await response.json();
  
  if (!data.status) {
    throw new Error(data.message || "Payment initialization failed");
  }

  return data.data;
}

// Verify payment
export async function verifyPayment(reference: string): Promise<PaystackVerifyResponse> {
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${reference}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      },
    }
  );

  const data = await response.json();
  return data;
}

// Calculate platform fee (10%)
export function calculatePlatformFee(amount: number): number {
  return Math.round(amount * 0.1);
}

// Calculate provider payout (amount - platform fee)
export function calculateProviderPayout(amount: number): number {
  return amount - calculatePlatformFee(amount);
}

// Format amount for display
export function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
  }).format(amount);
}

// Generate unique payment reference
export function generatePaymentReference(bookingId: string): string {
  const timestamp = Date.now();
  return `PLUG_${bookingId}_${timestamp}`;
}