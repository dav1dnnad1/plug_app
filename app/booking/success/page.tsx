"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle, Calendar, Clock, MapPin, Phone, Mail, MessageSquare, Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatAmount } from "@/lib/paystack";

interface Booking {
  id: string;
  booking_date: string;
  booking_time: string;
  total_amount: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  provider_id: string;
  services?: {
    title: string;
    images: string[];
  };
}

interface ProviderBusiness {
  business_name: string;
  location: string;
  phone: string;
}

export default function BookingSuccess() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("id");
  
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [provider, setProvider] = useState<ProviderBusiness | null>(null);
  const supabase = createClient();

  useEffect(() => {
    if (bookingId) {
      loadBooking();
    }
  }, [bookingId]);

  const loadBooking = async () => {
    try {
      const { data, error } = await supabase
        .from("bookings")
        .select(`
          *,
          services (
            title,
            images
          )
        `)
        .eq("id", bookingId)
        .single();

      if (error) throw error;
      setBooking(data);

      // Get provider business info separately
      const { data: providerData } = await supabase
        .from("provider_businesses")
        .select("business_name, location, phone")
        .eq("user_id", data.provider_id)
        .single();

      setProvider(providerData);

    } catch (error) {
      console.error("Booking load error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
        <div className="max-w-4xl mx-auto flex items-center justify-center min-h-[50vh]">
          <Loader2 size={40} className="animate-spin text-accent" />
        </div>
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-gray-600 lowercase">booking not found</p>
          <Link
            href="/bookings"
            className="inline-block mt-4 px-6 py-3 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold lowercase"
          >
            view all bookings
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        {/* Success Header */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-8 text-center mb-8"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          >
            <CheckCircle size={80} className="text-green-500 mx-auto mb-4" />
          </motion.div>
          <h1 className="text-4xl font-bold hero-title lowercase mb-2">
            booking confirmed<span className="text-accent">!</span>
          </h1>
          <p className="text-gray-600 text-lg lowercase">
            your payment was successful and booking has been confirmed
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Booking Details */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-6"
          >
            <h2 className="text-xl font-bold mb-4 lowercase">booking details</h2>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-600 lowercase">date</p>
                  <p className="font-semibold">
                    {new Date(booking.booking_date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-600 lowercase">time</p>
                  <p className="font-semibold">{booking.booking_time}</p>
                </div>
              </div>

              {booking.services && (
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-600 lowercase">service</p>
                    <p className="font-semibold">{booking.services.title}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-600 lowercase">confirmation sent to</p>
                  <p className="font-semibold">{booking.customer_email}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-600 lowercase">amount paid</p>
                    <p className="font-bold text-accent text-2xl">
                      {formatAmount(booking.total_amount)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Provider Details */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card p-6"
          >
            <h2 className="text-xl font-bold mb-4 lowercase">provider details</h2>
            
            {provider ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600 lowercase">business name</p>
                  <p className="font-semibold text-lg">{provider.business_name}</p>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-600 lowercase">location</p>
                    <p className="font-semibold">{provider.location}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-gray-600 lowercase">phone</p>
                    <a 
                      href={`tel:${provider.phone}`}
                      className="font-semibold text-accent hover:underline"
                    >
                      {provider.phone}
                    </a>
                  </div>
                </div>

                <Link
                  href={`/messages`}
                  className="w-full mt-4 px-6 py-3 border-2 border-accent text-accent rounded-xl hover:bg-accent hover:text-white transition font-semibold flex items-center justify-center gap-2 lowercase"
                >
                  <MessageSquare size={20} />
                  message provider
                </Link>
              </div>
            ) : (
              <div className="text-center py-8">
                <Loader2 size={32} className="animate-spin text-accent mx-auto mb-2" />
                <p className="text-sm text-gray-600 lowercase">loading provider info...</p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Next Steps */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-6 mt-6"
        >
          <h2 className="text-xl font-bold mb-4 lowercase">what happens next?</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.6 }}
                className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-3"
              >
                <span className="text-accent font-bold text-2xl">1</span>
              </motion.div>
              <p className="font-semibold mb-2 lowercase">provider confirms</p>
              <p className="text-sm text-gray-600 lowercase">
                the provider will review and accept your booking request
              </p>
            </div>

            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.7 }}
                className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-3"
              >
                <span className="text-accent font-bold text-2xl">2</span>
              </motion.div>
              <p className="font-semibold mb-2 lowercase">service provided</p>
              <p className="text-sm text-gray-600 lowercase">
                meet at the scheduled time for your service
              </p>
            </div>

            <div className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.8 }}
                className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-3"
              >
                <span className="text-accent font-bold text-2xl">3</span>
              </motion.div>
              <p className="font-semibold mb-2 lowercase">leave a review</p>
              <p className="text-sm text-gray-600 lowercase">
                rate your experience and help others decide
              </p>
            </div>
          </div>

          {/* Important Note */}
          <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
            <p className="text-sm text-blue-800 lowercase">
              <strong>💰 payment protection:</strong> your payment is held securely in escrow and will be released to the provider 48 hours after service completion. if you have any issues, contact support within this time.
            </p>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="flex flex-col sm:flex-row gap-4 justify-center mt-8"
        >
          <Link
            href="/bookings"
            className="px-8 py-4 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold lowercase flex items-center justify-center gap-2"
          >
            view my bookings
            <ArrowRight size={20} />
          </Link>
          <Link
            href="/feed"
            className="px-8 py-4 border-2 border-gray-200 rounded-xl hover:border-accent hover:text-accent transition font-semibold lowercase text-center"
          >
            back to feed
          </Link>
        </motion.div>

        {/* Booking ID Reference */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center mt-8"
        >
          <p className="text-xs text-gray-500 lowercase">
            booking reference: <span className="font-mono">{booking.id.slice(0, 8)}</span>
          </p>
        </motion.div>
      </div>
    </main>
  );
}