'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import {
  Star,
  MapPin,
  Clock,
  DollarSign,
  MessageCircle,
  Share2,
  Bookmark,
  Calendar,
  CheckCircle,
  ArrowLeft,
  Heart,
  TrendingUp,
  Award,
  Zap,
} from 'lucide-react';

interface Service {
  id: string;
  title: string;
  description: string;
  location: string;
  rate: number;
  gallery: string[];
  category_id: string;
  created_at: string;
  profiles: {
    id: string;
    username: string;
    full_name: string;
    avatar_url?: string;
    provider_title?: string;
    provider_bio?: string;
    average_plugz_rating: number;
    total_ratings: number;
    total_bookings: number;
    response_time: number;
    is_verified: boolean;
    created_at: string;
  };
  categories: {
    name: string;
    slug: string;
  };
}

interface Review {
  id: string;
  overall_plugz_score: number;
  quality_rating: number;
  speed_rating: number;
  professionalism_rating: number;
  value_rating: number;
  review_text: string;
  would_recommend: boolean;
  photos: string[];
  created_at: string;
  profiles: {
    username: string;
    avatar_url?: string;
  };
}

export default function ServiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const serviceId = params.id as string;
  const supabase = createClient();

  const [service, setService] = useState<Service | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    loadService();
    loadReviews();
    getCurrentUser();
  }, [serviceId]);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      setCurrentUser(profile);
      
      // Check if saved
      if (profile?.saved_plugs?.includes(serviceId)) {
        setIsSaved(true);
      }
    }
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
            avatar_url,
            provider_title,
            provider_bio,
            average_plugz_rating,
            total_ratings,
            total_bookings,
            response_time,
            is_verified,
            created_at
          ),
          categories (
            name,
            slug
          )
        `)
        .eq('id', serviceId)
        .single();

      if (error) throw error;
      setService(data);
    } catch (error) {
      console.error('Error loading service:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          profiles!reviewer_id (
            username,
            avatar_url
          )
        `)
        .eq('provider_id', serviceId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!error && data) {
        setReviews(data);
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
    }
  };

  const handleSave = async () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }

    const savedPlugs = currentUser.saved_plugs || [];
    const newSavedPlugs = isSaved
      ? savedPlugs.filter((id: string) => id !== serviceId)
      : [...savedPlugs, serviceId];

    await supabase
      .from('profiles')
      .update({ saved_plugs: newSavedPlugs })
      .eq('id', currentUser.id);

    setIsSaved(!isSaved);
  };

  const handleBookNow = () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }
    router.push(`/book/${serviceId}`);
  };

  const handleMessage = () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }
    router.push(`/messages?provider=${service?.profiles.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading service...</p>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center max-w-md glass-card p-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 hero-title lowercase">
            service not found
          </h2>
          <p className="text-gray-600 mb-6 lowercase">
            this service doesn't exist or has been removed
          </p>
          <Link href="/explore" className="btn-accent">
            explore services
          </Link>
        </div>
      </div>
    );
  }

  const gallery = service.gallery && service.gallery.length > 0 
    ? service.gallery 
    : ['/placeholder-service.jpg'];

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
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
            back
          </button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Images & Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image Gallery */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card overflow-hidden"
            >
              {/* Main Image */}
              <div className="relative aspect-video bg-gray-100">
                <Image
                  src={gallery[selectedImage]}
                  alt={service.title}
                  fill
                  className="object-cover"
                />
                
                {/* Image Counter */}
                <div className="absolute bottom-4 right-4 bg-black/60 text-white px-3 py-1 rounded-full text-sm">
                  {selectedImage + 1} / {gallery.length}
                </div>
              </div>

              {/* Thumbnail Gallery */}
              {gallery.length > 1 && (
                <div className="p-4 flex gap-2 overflow-x-auto">
                  {gallery.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(idx)}
                      className={`relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 border-2 transition ${
                        selectedImage === idx ? 'border-accent' : 'border-transparent'
                      }`}
                    >
                      <Image
                        src={img}
                        alt={`Gallery ${idx + 1}`}
                        fill
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Service Details */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6"
            >
              {/* Category Badge */}
              <Link
                href={`/categories/${service.categories.slug}`}
                className="inline-block mb-4 text-xs font-medium text-accent bg-accent/10 px-3 py-1 rounded-full hover:bg-accent hover:text-white transition lowercase"
              >
                {service.categories.name}
              </Link>

              {/* Title */}
              <h1 className="hero-title text-4xl mb-4 lowercase">
                {service.title}<span className="text-accent">.</span>
              </h1>

              {/* Meta Info */}
              <div className="flex flex-wrap items-center gap-4 mb-6 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span className="lowercase">{service.location}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span className="lowercase">
                    listed {new Date(service.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="prose max-w-none">
                <h3 className="text-lg font-semibold mb-2 lowercase">about this service</h3>
                <p className="text-gray-700 whitespace-pre-line lowercase">
                  {service.description || 'No description provided.'}
                </p>
              </div>
            </motion.div>

            {/* Reviews Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6"
            >
              <h2 className="hero-title text-2xl mb-6 lowercase">
                reviews<span className="text-accent">.</span>
              </h2>

              {reviews.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-600 lowercase">no reviews yet. be the first to book!</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {reviews.map((review) => (
                    <div key={review.id} className="border-b border-gray-100 last:border-0 pb-6 last:pb-0">
                      {/* Reviewer Info */}
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 bg-accent rounded-full flex items-center justify-center text-white font-bold">
                          {review.profiles.username[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold lowercase">@{review.profiles.username}</p>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-bold">{review.overall_plugz_score.toFixed(1)}</span>
                            </div>
                            <span className="text-xs text-gray-500">
                              {new Date(review.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Rating Breakdown */}
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="text-xs">
                          <span className="text-gray-600">Quality:</span>
                          <span className="font-semibold ml-1">{review.quality_rating}/10</span>
                        </div>
                        <div className="text-xs">
                          <span className="text-gray-600">Speed:</span>
                          <span className="font-semibold ml-1">{review.speed_rating}/10</span>
                        </div>
                        <div className="text-xs">
                          <span className="text-gray-600">Professional:</span>
                          <span className="font-semibold ml-1">{review.professionalism_rating}/10</span>
                        </div>
                        <div className="text-xs">
                          <span className="text-gray-600">Value:</span>
                          <span className="font-semibold ml-1">{review.value_rating}/10</span>
                        </div>
                      </div>

                      {/* Review Text */}
                      <p className="text-gray-700 text-sm mb-3 lowercase">{review.review_text}</p>

                      {/* Review Photos */}
                      {review.photos && review.photos.length > 0 && (
                        <div className="flex gap-2">
                          {review.photos.map((photo, idx) => (
                            <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden">
                              <Image src={photo} alt="Review" fill className="object-cover" />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Recommendation */}
                      {review.would_recommend && (
                        <div className="flex items-center gap-1 text-green-600 text-xs mt-2">
                          <CheckCircle className="w-3 h-3" />
                          <span className="lowercase">would recommend</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* Right Column - Provider Card & Booking */}
          <div className="lg:col-span-1 space-y-6">
            {/* Booking Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-6 sticky top-24"
            >
              {/* Price */}
              <div className="mb-6">
                <p className="text-sm text-gray-600 mb-1 lowercase">starting from</p>
                <p className="text-4xl font-bold text-accent">
                  ₦{service.rate.toLocaleString()}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 mb-6">
                <button
                  onClick={handleBookNow}
                  className="w-full bg-accent text-white py-4 rounded-xl font-bold hover:bg-accent/90 transition text-lg lowercase"
                >
                  book now
                </button>

                <button
                  onClick={handleMessage}
                  className="w-full border-2 border-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:border-accent hover:text-accent transition flex items-center justify-center gap-2 lowercase"
                >
                  <MessageCircle className="w-5 h-5" />
                  message provider
                </button>

                <div className="flex gap-3">
                  <button
                    onClick={handleSave}
                    className={`flex-1 border-2 ${
                      isSaved ? 'border-accent bg-accent/10 text-accent' : 'border-gray-200 text-gray-700'
                    } py-3 rounded-xl font-semibold hover:border-accent hover:text-accent transition flex items-center justify-center gap-2 lowercase`}
                  >
                    <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                    {isSaved ? 'saved' : 'save'}
                  </button>
                  <button className="flex-1 border-2 border-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:border-accent hover:text-accent transition flex items-center justify-center gap-2 lowercase">
                    <Share2 className="w-5 h-5" />
                    share
                  </button>
                </div>
              </div>

              {/* Provider Info */}
              <div className="border-t border-gray-100 pt-6">
                <Link href={`/profile/${service.profiles.username}`} className="block group">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center text-white font-bold text-lg">
                      {service.profiles.username[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 group-hover:text-accent transition lowercase truncate">
                        {service.profiles.full_name || service.profiles.username}
                      </p>
                      <p className="text-sm text-gray-600 lowercase truncate">
                        @{service.profiles.username}
                      </p>
                    </div>
                  </div>

                  {/* Provider Title */}
                  {service.profiles.provider_title && (
                    <p className="text-sm text-gray-700 mb-3 lowercase">
                      {service.profiles.provider_title}
                    </p>
                  )}

                  {/* Provider Stats */}
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {/* Plugz Rating */}
                    <div className="bg-yellow-50 p-3 rounded-xl">
                      <div className="flex items-center gap-1 mb-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-bold text-lg">
                          {service.profiles.average_plugz_rating.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 lowercase">
                        {service.profiles.total_ratings} reviews
                      </p>
                    </div>

                    {/* Total Bookings */}
                    <div className="bg-blue-50 p-3 rounded-xl">
                      <div className="flex items-center gap-1 mb-1">
                        <CheckCircle className="w-4 h-4 text-blue-600" />
                        <span className="font-bold text-lg">
                          {service.profiles.total_bookings}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 lowercase">bookings</p>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap gap-2">
                    {service.profiles.is_verified && (
                      <div className="flex items-center gap-1 bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-medium">
                        <CheckCircle className="w-3 h-3" />
                        <span className="lowercase">verified</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1 bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-medium">
                      <Clock className="w-3 h-3" />
                      <span className="lowercase">
                        {service.profiles.response_time}m response
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}