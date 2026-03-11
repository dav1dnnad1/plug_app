"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";

export default function VerifyPayment() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");

  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (!reference) {
      setError("No payment reference found");
      setVerifying(false);
      return;
    }

    verifyPayment();
  }, [reference]);

  const verifyPayment = async () => {
    try {
      const response = await fetch("/api/booking/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Verification failed");
      }

      setSuccess(true);
      setBookingId(data.booking?.id);

      // Redirect to success page after 2 seconds
      setTimeout(() => {
        router.push(`/booking/success?id=${data.booking?.id}`);
      }, 2000);

    } catch (error: any) {
      setError(error.message || "Payment verification failed");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-12 text-center"
        >
          {verifying && (
            <>
              <Loader2 size={64} className="animate-spin text-accent mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2 lowercase">verifying payment...</h2>
              <p className="text-gray-600 lowercase">please wait while we confirm your payment</p>
            </>
          )}

          {!verifying && success && (
            <>
              <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2 lowercase">payment successful!</h2>
              <p className="text-gray-600 mb-6 lowercase">
                redirecting to booking confirmation...
              </p>
            </>
          )}

          {!verifying && error && (
            <>
              <XCircle size={64} className="text-red-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2 lowercase">payment failed</h2>
              <p className="text-gray-600 mb-6 lowercase">{error}</p>
              <Link
                href="/bookings"
                className="inline-block px-6 py-3 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold lowercase"
              >
                view bookings
              </Link>
            </>
          )}
        </motion.div>
      </div>
    </main>
  );
}