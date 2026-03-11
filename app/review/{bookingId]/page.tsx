'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Star,
  ArrowLeft,
  CheckCircle,
  Image as ImageIcon,
  X,
  ThumbsUp,
  Zap,
  Award,
  DollarSign,
} from 'lucide-react';

interface Booking {
  id: string;
  provider_id: string;
  service_id: string;
  amount: number;
  status: string;
  provider: {
    username: string;
    full_name: string;
  };
  service: {
    title: string;
  };
}

export default function ReviewPage() {
  const params = useParams();
  const router = useRouter();
  const bookingId = params.bookingId as string;
  const supabase = createClient();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Rating states (0-10 scale)
  const [overallScore, setOverallScore] = useState(0);
  const [qualityRating, setQualityRating] = useState(0);
  const [speedRating, setSpeedRating] = useState(0);
  const [professionalismRating, setProfessionalismRating] = useState(0);
  const [valueRating, setValueRating] = useState(0);

  // Review details
  const [reviewText, setReviewText] = useState('');
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    loadBooking();
    getCurrentUser();
  }, [bookingId]);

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

  const loadBooking = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          provider:profiles!provider_id (
            username,
            full_name
          ),
          service:providers!service_id (
            title
          )
        `)
        .eq('id', bookingId)
        .single();

      if (error) throw error;

      // Check if booking is completed
      if (data.status !== 'completed' && data.status !== 'confirmed') {
        alert('You can only review completed bookings');
        router.push('/dashboard');
        return;
      }

      // Check if already reviewed
      const { data: existingReview } = await supabase
        .from('reviews')
        .select('id')
        .eq('booking_id', bookingId)
        .single();

      if (existingReview) {
        alert('You have already reviewed this booking');
        router.push('/dashboard');
        return;
      }

      setBooking(data);
    } catch (error) {
      console.error('Error loading booking:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (overallScore === 0) {
      alert('Please provide an overall rating');
      return;
    }

    if (!reviewText.trim()) {
      alert('Please write a review');
      return;
    }

    setSubmitting(true);

    try {
      // Calculate average of sub-ratings
      const subRatingsAvg = (qualityRating + speedRating + professionalismRating + valueRating) / 4;
      
      // Insert review
      const { error: reviewError } = await supabase
        .from('reviews')
        .insert([{
          booking_id: bookingId,
          reviewer_id: currentUser.id,
          provider_id: booking?.provider_id,
          overall_plugz_score: overallScore,
          quality_rating: qualityRating,
          speed_rating: speedRating,
          professionalism_rating: professionalismRating,
          value_rating: valueRating,
          review_text: reviewText.trim(),
          would_recommend: wouldRecommend,
          photos: photos,
        }]);

      if (reviewError) throw reviewError;

      // Update provider's average rating
      const { data: allReviews } = await supabase
        .from('reviews')
        .select('overall_plugz_score')
        .eq('provider_id', booking?.provider_id);

      if (allReviews) {
        const totalScore = allReviews.reduce((sum, r) => sum + r.overall_plugz_score, 0) + overallScore;
        const avgRating = totalScore / (allReviews.length + 1);

        await supabase
          .from('profiles')
          .update({
            average_plugz_rating: avgRating,
            total_ratings: allReviews.length + 1,
          })
          .eq('id', booking?.provider_id);
      }

      // Update booking status
      await supabase
        .from('bookings')
        .update({ status: 'confirmed' })
        .eq('id', bookingId);

      // Success - redirect
      router.push('/dashboard?reviewed=true');
    } catch (error: any) {
      console.error('Error submitting review:', error);
      alert(error.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const RatingSlider = ({ 
    value, 
    onChange, 
    label, 
    icon: Icon,
    color 
  }: { 
    value: number; 
    onChange: (val: number) => void; 
    label: string; 
    icon: any;
    color: string;
  }) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 lowercase">
          <Icon className={`w-4 h-4 ${color}`} />
          {label}
        </label>
        <span className="text-2xl font-bold text-accent">{value}/10</span>
      </div>
      <input
        type="range"
        min="0"
        max="10"
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-accent"
      />
      <div className="flex justify-between text-xs text-gray-500">
        <span>poor</span>
        <span>excellent</span>
      </div>
    </div>
  );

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

  if (!booking || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center max-w-md glass-card p-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 hero-title lowercase">
            booking not found
          </h2>
          <button onClick={() => router.push('/dashboard')} className="btn-accent">
            back to dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-3xl mx-auto px-4 md:px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-gray-600 hover:text-accent transition lowercase text-sm mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            back
          </button>
          
          <h1 className="hero-title text-4xl mb-4 lowercase">
            rate your experience<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 lowercase">
            help others discover great service providers. your honest feedback matters.
          </p>
        </motion.div>

        {/* Booking Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 mb-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-gray-900 mb-1 lowercase">{booking.service.title}</h3>
              <p className="text-sm text-gray-600 lowercase">
                by {booking.provider.full_name || booking.provider.username}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-accent">₦{booking.amount.toLocaleString()}</p>
              <p className="text-xs text-gray-600 lowercase">amount paid</p>
            </div>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Overall Rating */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6"
          >
            <h2 className="text-xl font-bold mb-6 lowercase">overall plugz score</h2>
            
            <div className="flex items-center justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setOverallScore(score)}
                  className={`w-12 h-12 rounded-xl font-bold transition ${
                    overallScore >= score
                      ? 'bg-accent text-white scale-110'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>

            <div className="text-center">
              {overallScore > 0 && (
                <p className="text-sm text-gray-600 lowercase">
                  {overallScore >= 9 ? '🔥 amazing!' : 
                   overallScore >= 7 ? '✨ great!' : 
                   overallScore >= 5 ? '👍 good!' : 
                   '😕 needs improvement'}
                </p>
              )}
            </div>
          </motion.div>

          {/* Detailed Ratings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <h2 className="text-xl font-bold mb-6 lowercase">detailed ratings</h2>
            
            <div className="space-y-6">
              <RatingSlider
                value={qualityRating}
                onChange={setQualityRating}
                label="quality of work"
                icon={Award}
                color="text-yellow-600"
              />
              
              <RatingSlider
                value={speedRating}
                onChange={setSpeedRating}
                label="speed & timeliness"
                icon={Zap}
                color="text-blue-600"
              />
              
              <RatingSlider
                value={professionalismRating}
                onChange={setProfessionalismRating}
                label="professionalism"
                icon={CheckCircle}
                color="text-green-600"
              />
              
              <RatingSlider
                value={valueRating}
                onChange={setValueRating}
                label="value for money"
                icon={DollarSign}
                color="text-purple-600"
              />
            </div>
          </motion.div>

          {/* Written Review */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-6"
          >
            <h2 className="text-xl font-bold mb-6 lowercase">write your review</h2>
            
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={6}
              placeholder="share your experience with this service provider..."
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-accent transition resize-none lowercase"
              required
            />
            <p className="text-xs text-gray-500 mt-2">
              {reviewText.length}/1000 characters
            </p>

            {/* Recommendation */}
            <div className="mt-6 flex items-center gap-3">
              <input
                type="checkbox"
                id="recommend"
                checked={wouldRecommend}
                onChange={(e) => setWouldRecommend(e.target.checked)}
                className="w-5 h-5 text-accent"
              />
              <label htmlFor="recommend" className="text-gray-700 lowercase">
                <ThumbsUp className="w-4 h-4 inline mr-1" />
                i would recommend this service provider
              </label>
            </div>
          </motion.div>

          {/* Photo Upload Placeholder */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card p-6"
          >
            <h2 className="text-xl font-bold mb-4 lowercase">add photos (optional)</h2>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
              <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-600 lowercase">photo upload coming soon</p>
            </div>
          </motion.div>

          {/* Submit */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <button
              type="submit"
              disabled={submitting || overallScore === 0 || !reviewText.trim()}
              className="w-full bg-accent text-white py-4 rounded-xl font-bold hover:bg-accent/90 transition disabled:opacity-50 disabled:cursor-not-allowed lowercase flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  submitting...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  submit review
                </>
              )}
            </button>
          </motion.div>
        </form>
      </div>
    </div>
  );
}