"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Calendar, Clock, User, Phone, Mail, MessageSquare, Loader2, ArrowRight } from "lucide-react";
import { formatAmount } from "@/lib/paystack";
import { usePaystack } from "@/hooks/usePaystack";

interface Service {
  id: string;
  title: string;
  description: string;
  price: number;
  images: string[];
  provider_id: string;
  provider_businesses?: {
    business_name: string;
  };
}

export default function BookingPage() {
  const supabase = createClient();
  const router = useRouter();
  const params = useParams();
  const serviceId = params.serviceId as string;
  const { initializePayment, isLoaded } = usePaystack();

  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    bookingDate: "",
    bookingTime: "",
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    specialRequests: "",
  });

  const [errors, setErrors] = useState<any>({});

  useEffect(() => {
    loadService();
    loadUserData();
  }, [serviceId]);

  const loadService = async () => {
    try {
      const { data, error } = await supabase
        .from("services")
        .select(`
          *,
          provider_businesses!services_provider_id_fkey (
            business_name
          )
        `)
        .eq("id", serviceId)
        .single();

      if (error) throw error;
      setService(data);
    } catch (error) {
      console.error("Service load error:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email, phone")
        .eq("id", user.id)
        .single();

      if (profile) {
        setFormData(prev => ({
          ...prev,
          customerName: profile.full_name || "",
          customerEmail: profile.email || user.email || "",
          customerPhone: profile.phone || "",
        }));
      }
    } catch (error) {
      console.error("User data load error:", error);
    }
  };

  const validateForm = () => {
    const newErrors: any = {};

    if (!formData.bookingDate) newErrors.bookingDate = "Date is required";
    if (!formData.bookingTime) newErrors.bookingTime = "Time is required";
    if (!formData.customerName) newErrors.customerName = "Name is required";
    if (!formData.customerPhone) newErrors.customerPhone = "Phone is required";
    if (!formData.customerEmail) newErrors.customerEmail = "Email is required";

    // Validate date is not in the past
    const selectedDate = new Date(formData.bookingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      newErrors.bookingDate = "Cannot book in the past";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;
    if (!isLoaded) {
      alert("Payment system loading, please wait...");
      return;
    }

    setSubmitting(true);

    try {
      // Initialize payment
      const response = await fetch("/api/booking/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId,
          ...formData,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to initialize payment");
      }

      // Initialize Paystack payment
      initializePayment({
        email: data.email,
        amount: data.amount * 100, // Convert to kobo
        reference: data.reference,
        publicKey: data.publicKey,
        onSuccess: (reference: any) => {
          // Redirect to verification
          router.push(`/booking/verify?reference=${data.reference}`);
        },
        onClose: () => {
          setSubmitting(false);
        },
      });

    } catch (error: any) {
      alert(error.message || "Payment initialization failed");
      setSubmitting(false);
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

  if (!service) {
    return (
      <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-gray-600">Service not found</p>
        </div>
      </main>
    );
  }

  const totalAmount = service.price;

  return (
    <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8"
        >
          <h1 className="text-4xl font-bold hero-title lowercase mb-2">
            book service<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 mb-8 lowercase">
            complete the form below to book {service.title}
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Booking Form */}
            <div className="lg:col-span-2">
              <div className="space-y-6">
                {/* Date & Time */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase flex items-center gap-2">
                      <Calendar size={16} />
                      booking date *
                    </label>
                    <input
                      type="date"
                      value={formData.bookingDate}
                      onChange={(e) => setFormData({ ...formData, bookingDate: e.target.value })}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                    />
                    {errors.bookingDate && (
                      <p className="text-red-500 text-xs mt-1">{errors.bookingDate}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase flex items-center gap-2">
                      <Clock size={16} />
                      booking time *
                    </label>
                    <input
                      type="time"
                      value={formData.bookingTime}
                      onChange={(e) => setFormData({ ...formData, bookingTime: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                    />
                    {errors.bookingTime && (
                      <p className="text-red-500 text-xs mt-1">{errors.bookingTime}</p>
                    )}
                  </div>
                </div>

                {/* Customer Details */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 lowercase flex items-center gap-2">
                    <User size={16} />
                    full name *
                  </label>
                  <input
                    type="text"
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    placeholder="Your full name"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                  />
                  {errors.customerName && (
                    <p className="text-red-500 text-xs mt-1">{errors.customerName}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase flex items-center gap-2">
                      <Phone size={16} />
                      phone number *
                    </label>
                    <input
                      type="tel"
                      value={formData.customerPhone}
                      onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                      placeholder="08012345678"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                    />
                    {errors.customerPhone && (
                      <p className="text-red-500 text-xs mt-1">{errors.customerPhone}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 lowercase flex items-center gap-2">
                      <Mail size={16} />
                      email address *
                    </label>
                    <input
                      type="email"
                      value={formData.customerEmail}
                      onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                      placeholder="your@email.com"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                    />
                    {errors.customerEmail && (
                      <p className="text-red-500 text-xs mt-1">{errors.customerEmail}</p>
                    )}
                  </div>
                </div>

                {/* Special Requests */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 lowercase flex items-center gap-2">
                    <MessageSquare size={16} />
                    special requests (optional)
                  </label>
                  <textarea
                    value={formData.specialRequests}
                    onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                    placeholder="Any specific requirements or preferences..."
                    rows={4}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Booking Summary */}
            <div className="lg:col-span-1">
              <div className="glass-card p-6 sticky top-24">
                <h3 className="text-lg font-bold mb-4 lowercase">booking summary</h3>
                
                {service.images && service.images[0] && (
                  <img
                    src={service.images[0]}
                    alt={service.title}
                    className="w-full h-32 object-cover rounded-lg mb-4"
                  />
                )}

                <div className="space-y-3 mb-6">
                  <div>
                    <p className="text-sm text-gray-600 lowercase">service</p>
                    <p className="font-semibold">{service.title}</p>
                  </div>

                  {service.provider_businesses && (
                    <div>
                      <p className="text-sm text-gray-600 lowercase">provider</p>
                      <p className="font-semibold">{service.provider_businesses.business_name}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-sm text-gray-600 lowercase">date & time</p>
                    <p className="font-semibold">
                      {formData.bookingDate && formData.bookingTime
                        ? `${new Date(formData.bookingDate).toLocaleDateString()} at ${formData.bookingTime}`
                        : "Not selected"}
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 lowercase">service price</span>
                    <span className="font-semibold">{formatAmount(service.price)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 lowercase">platform fee</span>
                    <span className="text-green-600 font-semibold">Free!</span>
                  </div>
                  <div className="border-t border-gray-200 pt-2 flex justify-between">
                    <span className="font-bold lowercase">total</span>
                    <span className="font-bold text-accent text-lg">{formatAmount(totalAmount)}</span>
                  </div>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={submitting || !isLoaded}
                  className="w-full mt-6 px-6 py-4 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold flex items-center justify-center gap-2 lowercase disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      processing...
                    </>
                  ) : !isLoaded ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      loading...
                    </>
                  ) : (
                    <>
                      proceed to payment
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>

                <p className="text-xs text-gray-500 text-center mt-4 lowercase">
                  payment secured by paystack
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}