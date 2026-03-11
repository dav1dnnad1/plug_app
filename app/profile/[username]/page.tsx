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
  Calendar,
  CheckCircle,
  MessageCircle,
  Share2,
  Clock,
  TrendingUp,
  Award,
  Grid,
  List,
} from 'lucide-react';

interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  provider_title?: string;
  provider_bio?: string;
  location?: string;
  average_plugz_rating: number;
  total_ratings: number;
  total_bookings: number;
  response_time: number;
  is_verified: boolean;
  created_at: string;
  account_type: string;
}

interface Service {
  id: string;
  title: string;
  description?: string;
  rate: number;
  gallery: string[];
  location: string;
}

interface Review {
  id: string;
  overall_plugz_score: number;
  review_text: string;
  would_recommend: boolean;
  created_at: string;
  reviewer: {
    username: string;
  };
}

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const username = params.username as string;
  const supabase = createClient();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    loadProfile();
    loadServices();
    loadReviews();
    getCurrentUser();
  }, [username]);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      setCurrentUser(profile);
    }
  };

  const loadProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      // First get profile ID
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .single();

      if (!profileData) return;

      const { data, error } = await supabase
        .from('providers')
        .select('*')
        .eq('id', profileData.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setServices(data);
      }
    } catch (error) {
      console.error('Error loading services:', error);
    }
  };

  const loadReviews = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .single();

      if (!profileData) return;

      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          reviewer:profiles!reviewer_id (username)
        `)
        .eq('provider_id', profileData.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (!error && data) {
        setReviews(data);
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
    }
  };

  const handleMessage = () => {
    if (!currentUser) {
      router.push('/login');
      return;
    }
    router.push(`/messages?provider=${profile?.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-20">
        <div className="text-center max-w-md glass-card p-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 hero-title lowercase">
            user not found
          </h2>
          <p className="text-gray-600 mb-6 lowercase">
            this user doesn't exist
          </p>
          <Link href="/explore" className="btn-accent">
            explore services
          </Link>
        </div>
      </div>
    );
  }

  const isProvider = profile.account_type === 'service_provider' || profile.account_type === 'both';
  const isOwnProfile = currentUser?.username === username;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-16">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 mb-6"
        >
          <div className="flex flex-col md:flex-row gap-6">
            {/* Avatar */}
            <div className="w-32 h-32 bg-gradient-to-br from-accent to-indigo-600 rounded-full flex items-center justify-center text-white text-5xl font-bold flex-shrink-0">
              {profile.username[0].toUpperCase()}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="hero-title text-4xl mb-2 lowercase">
                    {profile.full_name || profile.username}
                    {profile.is_verified && (
                      <CheckCircle className="inline w-6 h-6 text-blue-600 ml-2" />
                    )}
                  </h1>
                  <p className="text-gray-600 text-lg lowercase">@{profile.username}</p>
                  {profile.provider_title && (
                    <p className="text-accent font-semibold mt-1 lowercase">
                      {profile.provider_title}
                    </p>
                  )}
                </div>

                {/* Actions */}
                {!isOwnProfile && (
                  <div className="flex gap-2">
                    <button
                      onClick={handleMessage}
                      className="px-4 py-2 bg-accent text-white rounded-xl hover:bg-accent/90 transition font-semibold flex items-center gap-2 lowercase"
                    >
                      <MessageCircle className="w-4 h-4" />
                      message
                    </button>
                    <button className="p-2 border-2 border-gray-200 rounded-xl hover:border-accent transition">
                      <Share2 className="w-5 h-5 text-gray-600" />
                    </button>
                  </div>
                )}

                {isOwnProfile && (
                  <Link
                    href="/profile/edit"
                    className="px-4 py-2 border-2 border-accent text-accent rounded-xl hover:bg-accent hover:text-white transition font-semibold lowercase"
                  >
                    edit profile
                  </Link>
                )}
              </div>

              {/* Bio */}
              {profile.provider_bio && (
                <p className="text-gray-700 mb-4 lowercase">{profile.provider_bio}</p>
              )}

              {/* Meta Info */}
              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                {profile.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span className="lowercase">{profile.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span className="lowercase">
                    joined {new Date(profile.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Stats */}
              {isProvider && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {/* Plugz Rating */}
                  <div className="bg-yellow-50 p-4 rounded-xl">
                    <div className="flex items-center gap-1 mb-1">
                      <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                      <span className="text-2xl font-bold text-gray-900">
                        {profile.average_plugz_rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 lowercase">
                      {profile.total_ratings} reviews
                    </p>
                  </div>

                  {/* Total Bookings */}
                  <div className="bg-blue-50 p-4 rounded-xl">
                    <div className="flex items-center gap-1 mb-1">
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                      <span className="text-2xl font-bold text-gray-900">
                        {profile.total_bookings}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 lowercase">bookings</p>
                  </div>

                  {/* Response Time */}
                  <div className="bg-green-50 p-4 rounded-xl">
                    <div className="flex items-center gap-1 mb-1">
                      <Clock className="w-5 h-5 text-green-600" />
                      <span className="text-2xl font-bold text-gray-900">
                        {profile.response_time}m
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 lowercase">avg response</p>
                  </div>

                  {/* Services */}
                  <div className="bg-purple-50 p-4 rounded-xl">
                    <div className="flex items-center gap-1 mb-1">
                      <TrendingUp className="w-5 h-5 text-purple-600" />
                      <span className="text-2xl font-bold text-gray-900">
                        {services.length}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 lowercase">services</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Services Section */}
        {isProvider && services.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="hero-title text-2xl lowercase">
                services<span className="text-accent">.</span>
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition ${
                    viewMode === 'grid' ? 'bg-accent text-white' : 'bg-white text-gray-600'
                  }`}
                >
                  <Grid className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition ${
                    viewMode === 'list' ? 'bg-accent text-white' : 'bg-white text-gray-600'
                  }`}
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
              {services.map((service, index) => (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link href={`/plug/${service.id}`} className="block group">
                    <div className="glass-card overflow-hidden">
                      {/* Image */}
                      <div className="relative aspect-video bg-gray-100">
                        {service.gallery && service.gallery.length > 0 ? (
                          <Image
                            src={service.gallery[0]}
                            alt={service.title}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-accent/10">
                            <span className="text-4xl text-accent font-bold">
                              {service.title[0]}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-5">
                        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-accent transition lowercase">
                          {service.title}
                        </h3>
                        {service.description && (
                          <p className="text-sm text-gray-600 mb-3 line-clamp-2 lowercase">
                            {service.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500 lowercase">starting from</span>
                          <span className="text-lg font-bold text-accent">
                            ₦{service.rate.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Reviews Section */}
        {reviews.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <h2 className="hero-title text-2xl mb-6 lowercase">
              reviews<span className="text-accent">.</span>
            </h2>

            <div className="space-y-6">
              {reviews.map((review) => (
                <div key={review.id} className="border-b border-gray-100 last:border-0 pb-6 last:pb-0">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-accent rounded-full flex items-center justify-center text-white font-bold">
                        {review.reviewer.username[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold lowercase">@{review.reviewer.username}</p>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-bold">{review.overall_plugz_score.toFixed(1)}</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-gray-700 text-sm lowercase">{review.review_text}</p>
                  {review.would_recommend && (
                    <div className="flex items-center gap-1 text-green-600 text-xs mt-2">
                      <CheckCircle className="w-3 h-3" />
                      <span className="lowercase">would recommend</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}