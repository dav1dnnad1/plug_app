'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Clock,
  MapPin,
  DollarSign,
  CreditCard,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Shield,
  Info,
} from 'lucide-react';

interface Service {
  id: string;
  title: string;
  description: string;
  location: string;
  rate: number;
  profiles: {
    id: string;
    username: string;
    full_name: string;
    provider_title?: string;
    average_plugz_rating: number;
  };
}

type BookingStep = 'details' | 'payment' | 'confirmation';

export default function ReviewPage() {
  const params = useParams() as { bookingId: string };
  const bookingId = params.bookingId;
  const supabase = createClient();

  const [service, setService] = useState<Service | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState<BookingStep>('details');
  const [bookingId, setBookingId] = useState<string | null>(null);

  // Form state
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [notes, setNotes] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  useEffect(() => {
    loadService();
    getCurrentUser();
  }, [providerId]);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    
    setCurrentUser(profile);
  };

  const loadService = async () => {
    try {
      const { data, error } = await supabase
        .from('providers')
        .select(`
          *,
          profiles!inner (
            id,
            username,
            full_name,
            provider_title,
            average_plugz_rating
          )
        `)
        .eq('id', providerId)
        .single();

      if (error) throw error;
      setService(data);
    } catch (error) {
      console.error('Error loading service:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDetailsSubmit = () => {
    if (!bookingDate || !bookingTime) {
      alert('Please select date and time');
      return;
    }
    if (!agreedToTerms) {
      alert('Please agree to terms and conditions');
      return;
    }
    setCurrentStep('payment');
  };

  const handlePaymentSubmit = async () => {
    if (!currentUser || !service) return;

    setSubmitting(true);

    try {
      // Create booking in database
      const scheduledFor = new Date(`${bookingDate}T${bookingTime}`);
      
      const { data, error } = await supabase
        .from('bookings')
        .insert([{
          user_id: currentUser.id,
          provider_id: service.profiles.id,
          service_id: service.id,
          amount: service.rate,
          scheduled_for: scheduledFor.toISOString(),
          status: 'pending',
          payment_status: 'pending', // Will be 'held' when Stripe is integrated
          notes: notes,
        }])
        .select()
        .single();

      if (error) throw error;

      setBookingId(data.id);
      setCurrentStep('confirmation');

      // TODO: Integrate Stripe here
      // const { clientSecret } = await createPaymentIntent(data.id, service.rate);
      // Stripe payment flow...
      
    } catch (error: any) {
      console.error('Booking error:', error);
      alert(error.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading booking...</p>
        </div>
      </div>
    );
  }

  if (!service || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center max-w-md glass-card p-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 hero-title lowercase">
            service not available
          </h2>
          <p className="text-gray-600 mb-6 lowercase">
            this service is not available for booking
          </p>
          <button onClick={() => router.back()} className="btn-accent">
            go back
          </button>
        </div>
      </div>
    );
  }

  // Get tomorrow as minimum date
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 md:px-6">
        {/* Back Button */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-6"
        >
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-gray-600 hover:text-accent transition lowercase text-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            back to service
          </button>
        </motion.div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-4">
            {['details', 'payment', 'confirmation'].map((step, idx) => (
              <div key={step} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full font-bold ${
                  currentStep === step
                    ? 'bg-accent text-white'
                    : ['details', 'payment'].indexOf(currentStep) > idx
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  {['details', 'payment'].indexOf(currentStep) > idx ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    idx + 1
                  )}
                </div>
                {idx < 2 && (
                  <div className={`w-16 h-1 ${
                    ['details', 'payment'].indexOf(currentStep) > idx ? 'bg-green-500' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {/* Step 1: Details */}
              {currentStep === 'details' && (
                <motion.div
                  key="details"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="glass-card p-6"
                >
                  <h2 className="hero-title text-2xl mb-6 lowercase">
                    booking details<span className="text-accent">.</span>
                  </h2>

                  <div className="space-y-6">
                    {/* Date */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                        <Calendar className="w-4 h-4 inline mr-1" />
                        select date
                      </label>
                      <input
                        type="date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        min={minDate}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                        required
                      />
                    </div>

                    {/* Time */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                        <Clock className="w-4 h-4 inline mr-1" />
                        select time
                      </label>
                      <input
                        type="time"
                        value={bookingTime}
                        onChange={(e) => setBookingTime(e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition"
                        required
                      />
                    </div>

                    {/* Notes */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                        additional notes (optional)
                      </label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={4}
                        placeholder="any special requirements or details..."
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition lowercase resize-none"
                      />
                    </div>

                    {/* Terms */}
                    <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-xl">
                      <input
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => setAgreedToTerms(e.target.checked)}
                        className="mt-1"
                        id="terms"
                      />
                      <label htmlFor="terms" className="text-sm text-gray-700 lowercase">
                        i agree to the terms and conditions. i understand that payment will be held
                        in escrow until service completion is confirmed.
                      </label>
                    </div>

                    <button
                      onClick={handleDetailsSubmit}
                      disabled={!bookingDate || !bookingTime || !agreedToTerms}
                      className="w-full bg-accent text-white py-4 rounded-xl font-bold hover:bg-accent/90 transition disabled:opacity-50 disabled:cursor-not-allowed lowercase"
                    >
                      continue to payment
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Payment */}
              {currentStep === 'payment' && (
                <motion.div
                  key="payment"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="glass-card p-6"
                >
                  <h2 className="hero-title text-2xl mb-6 lowercase">
                    payment<span className="text-accent">.</span>
                  </h2>

                  {/* Escrow Notice */}
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <Shield className="w-5 h-5 text-blue-600 mt-0.5" />
                      <div>
                        <h3 className="font-semibold text-blue-900 mb-1 lowercase">
                          protected by escrow
                        </h3>
                        <p className="text-sm text-blue-700 lowercase">
                          your payment is held securely until you confirm the service is completed.
                          providers receive payment only after your approval or automatic confirmation
                          after 48 hours.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Stripe Integration Placeholder */}
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 text-yellow-600 mt-0.5" />
                      <div>
                        <h3 className="font-semibold text-yellow-900 mb-1 lowercase">
                          stripe integration pending
                        </h3>
                        <p className="text-sm text-yellow-700 lowercase">
                          stripe payment will be integrated here. for now, booking will be created
                          without payment processing.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Payment Form Placeholder */}
                  <div className="space-y-4 mb-6 opacity-50">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                        card number
                      </label>
                      <input
                        type="text"
                        placeholder="1234 5678 9012 3456"
                        disabled
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-100"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                          expiry
                        </label>
                        <input
                          type="text"
                          placeholder="MM/YY"
                          disabled
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-100"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                          cvv
                        </label>
                        <input
                          type="text"
                          placeholder="123"
                          disabled
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-100"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setCurrentStep('details')}
                      className="flex-1 border-2 border-gray-200 text-gray-700 py-4 rounded-xl font-semibold hover:border-accent hover:text-accent transition lowercase"
                    >
                      back
                    </button>
                    <button
                      onClick={handlePaymentSubmit}
                      disabled={submitting}
                      className="flex-1 bg-accent text-white py-4 rounded-xl font-bold hover:bg-accent/90 transition disabled:opacity-50 lowercase"
                    >
                      {submitting ? 'processing...' : 'confirm booking'}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Confirmation */}
              {currentStep === 'confirmation' && (
                <motion.div
                  key="confirmation"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="glass-card p-10 text-center"
                >
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-12 h-12 text-green-600" />
                  </div>

                  <h2 className="hero-title text-3xl mb-4 lowercase">
                    booking confirmed<span className="text-accent">!</span>
                  </h2>

                  <p className="text-gray-600 mb-8 lowercase">
                    your booking has been created successfully. the provider will be notified
                    and will confirm your appointment soon.
                  </p>

                  <div className="bg-gray-50 rounded-xl p-6 mb-8 text-left">
                    <h3 className="font-semibold mb-4 lowercase">booking details:</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600 lowercase">booking id:</span>
                        <span className="font-mono">{bookingId?.slice(0, 8)}...</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 lowercase">date:</span>
                        <span>{new Date(bookingDate).toLocaleDateString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 lowercase">time:</span>
                        <span>{bookingTime}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 lowercase">amount:</span>
                        <span className="font-bold">₦{service.rate.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => router.push('/dashboard')}
                      className="flex-1 border-2 border-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:border-accent hover:text-accent transition lowercase"
                    >
                      view bookings
                    </button>
                    <button
                      onClick={() => router.push(`/messages?provider=${service.profiles.id}`)}
                      className="flex-1 bg-accent text-white py-3 rounded-xl font-bold hover:bg-accent/90 transition lowercase"
                    >
                      message provider
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sidebar - Order Summary */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-6 sticky top-24"
            >
              <h3 className="font-semibold mb-4 lowercase">order summary</h3>

              {/* Service Info */}
              <div className="mb-6">
                <p className="font-bold text-gray-900 mb-1 lowercase">{service.title}</p>
                <p className="text-sm text-gray-600 lowercase">
                  by @{service.profiles.username}
                </p>
              </div>

              {/* Pricing Breakdown */}
              <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 lowercase">service fee</span>
                  <span>₦{service.rate.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 lowercase">platform fee (5%)</span>
                  <span>₦{Math.round(service.rate * 0.05).toLocaleString()}</span>
                </div>
              </div>

              {/* Total */}
              <div className="flex justify-between items-center mb-6">
                <span className="font-bold lowercase">total</span>
                <span className="text-2xl font-bold text-accent">
                  ₦{Math.round(service.rate * 1.05).toLocaleString()}
                </span>
              </div>

              {/* Security Features */}
              <div className="space-y-3 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-green-600" />
                  <span className="lowercase">escrow protected payment</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="lowercase">verified provider</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-blue-600" />
                  <span className="lowercase">24/7 support available</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}