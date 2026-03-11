"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
  MapPin, Phone, Mail, Clock, Star, MessageCircle, 
  Heart, Share2, ExternalLink, TrendingUp, Award,
  Calendar, ChevronRight
} from "lucide-react";
import Link from "next/link";

interface Business {
  id: string;
  business_name: string;
  business_description: string;
  business_category: string;
  business_address: string;
  business_city: string;
  business_state: string;
  business_phone: string;
  business_email: string;
  business_hours: string;
  business_logo: string;
  business_cover: string;
  user_id: string;
  average_rating: number;
  total_reviews: number;
  total_bookings: number;
}

interface Post {
  id: string;
  media_url: string;
  media_type: string;
  caption: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
}

interface Service {
  id: string;
  title: string;
  description: string;
  price: number;
  price_unit: string;
  images: string[];
  category_id: string;
  is_active: boolean;
  bookings_count: number;
  views_count: number;
}

interface Review {
  id: string;
  overall_plugz_score: number;
  review_text: string;
  created_at: string;
  reviewer: {
    full_name: string;
    avatar_url: string;
  };
  would_recommend: boolean;
}

export default function BusinessPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  
  const [business, setBusiness] = useState<Business | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeTab, setActiveTab] = useState<"services" | "posts" | "reviews">("services");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBusinessData();
  }, [params.username]);

  async function loadBusinessData() {
    try {
      // Get user by username
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", params.username)
        .single();

      if (!profileData) {
        router.push("/404");
        return;
      }

      // Load business profile
      const { data: businessData } = await supabase
        .from("provider_businesses")
        .select("*")
        .eq("user_id", profileData.id)
        .single();

      setBusiness(businessData);

      // Load posts
      const { data: postsData } = await supabase
        .from("feed_posts")
        .select("*")
        .eq("provider_id", profileData.id)
        .order("created_at", { ascending: false });

      setPosts(postsData || []);

      // Load services
      const { data: servicesData } = await supabase
        .from("services")
        .select("*")
        .eq("provider_id", profileData.id)
        .eq("is_active", true)
        .order("bookings_count", { ascending: false });

      setServices(servicesData || []);

      // Load reviews
      const { data: reviewsData } = await supabase
        .from("reviews")
        .select(`
          id,
          overall_plugz_score,
          review_text,
          created_at,
          would_recommend,
          reviewer:reviewer_id (
            full_name,
            avatar_url
          )
        `)
        .eq("provider_id", profileData.id)
        .order("created_at", { ascending: false })
        .limit(10);

      setReviews(reviewsData || []);
    } catch (error) {
      console.error("Error loading business:", error);
    } finally {
      setLoading(false);
    }
  }

  async function startConversation() {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      router.push("/login");
      return;
    }

    // Check if conversation exists
    const { data: existingConv } = await supabase
      .from("conversations")
      .select("id")
      .eq("user_id", user.id)
      .eq("provider_id", business?.user_id)
      .single();

    if (existingConv) {
      router.push(`/messages/${existingConv.id}`);
    } else {
      // Create new conversation
      const { data: newConv } = await supabase
        .from("conversations")
        .insert({
          user_id: user.id,
          provider_id: business?.user_id,
        })
        .select()
        .single();

      if (newConv) {
        router.push(`/messages/${newConv.id}`);
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-24">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading business...</p>
        </div>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-24">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2 lowercase">business not found</h1>
          <Link href="/feed" className="text-accent hover:underline">
            back to feed
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      {/* Cover Image */}
      <div className="relative h-72 bg-gradient-to-br from-accent/20 to-purple-100">
        {business.business_cover ? (
          <img src={business.business_cover} alt="Cover" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-8xl opacity-30">🏪</div>
          </div>
        )}
      </div>

      {/* Business Info Section */}
      <div className="max-w-6xl mx-auto px-4 -mt-24">
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Logo */}
            <div className="w-36 h-36 rounded-2xl bg-white border-4 border-white shadow-lg overflow-hidden flex-shrink-0">
              {business.business_logo ? (
                <img src={business.business_logo} alt={business.business_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-accent to-purple-500 text-white text-5xl font-bold">
                  {business.business_name[0]}
                </div>
              )}
            </div>

            {/* Business Details */}
            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-4xl font-bold lowercase mb-2">{business.business_name}</h1>
                  <span className="inline-block px-4 py-1.5 bg-accent/10 text-accent rounded-full text-sm font-medium lowercase">
                    {business.business_category}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={`tel:${business.business_phone}`}
                    className="px-5 py-2.5 bg-white border-2 border-accent text-accent rounded-xl hover:bg-accent hover:text-white transition flex items-center gap-2 lowercase font-medium"
                  >
                    <Phone size={18} />
                    call
                  </a>
                  <button
                    onClick={startConversation}
                    className="px-5 py-2.5 bg-accent text-white rounded-xl hover:bg-accent/90 transition flex items-center gap-2 lowercase font-medium"
                  >
                    <MessageCircle size={18} />
                    message
                  </button>
                </div>
              </div>

              <p className="text-gray-700 mb-6 leading-relaxed">{business.business_description}</p>

              {/* Stats Row */}
              <div className="flex flex-wrap items-center gap-6 mb-6">
                <div className="flex items-center gap-2">
                  <Star className="w-6 h-6 text-yellow-500 fill-current" />
                  <div>
                    <span className="font-bold text-xl">{business.average_rating?.toFixed(1) || "New"}</span>
                    {business.total_reviews > 0 && (
                      <span className="text-gray-600 text-sm ml-1">({business.total_reviews} reviews)</span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-gray-600">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  <span className="font-semibold">{business.total_bookings || 0} bookings</span>
                </div>

                {business.average_rating >= 4.5 && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-full">
                    <Award className="w-4 h-4" />
                    <span className="text-sm font-medium lowercase">top rated</span>
                  </div>
                )}
              </div>

              {/* Contact Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                  <MapPin size={18} className="text-accent flex-shrink-0" />
                  <span>{business.business_address}, {business.business_city}, {business.business_state}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Mail size={18} className="text-accent flex-shrink-0" />
                  <a href={`mailto:${business.business_email}`} className="hover:text-accent">
                    {business.business_email}
                  </a>
                </div>
                {business.business_hours && (
                  <div className="flex items-center gap-2 text-gray-600 md:col-span-2">
                    <Clock size={18} className="text-accent flex-shrink-0" />
                    <span className="font-medium">{business.business_hours}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-t-2xl shadow-lg">
          <div className="flex gap-1 border-b border-gray-200 px-6">
            <button
              onClick={() => setActiveTab("services")}
              className={`px-6 py-4 font-semibold transition lowercase relative ${
                activeTab === "services"
                  ? "text-accent"
                  : "text-gray-600 hover:text-accent"
              }`}
            >
              services ({services.length})
              {activeTab === "services" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setActiveTab("posts")}
              className={`px-6 py-4 font-semibold transition lowercase relative ${
                activeTab === "posts"
                  ? "text-accent"
                  : "text-gray-600 hover:text-accent"
              }`}
            >
              posts ({posts.length})
              {activeTab === "posts" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
            <button
              onClick={() => setActiveTab("reviews")}
              className={`px-6 py-4 font-semibold transition lowercase relative ${
                activeTab === "reviews"
                  ? "text-accent"
                  : "text-gray-600 hover:text-accent"
              }`}
            >
              reviews ({reviews.length})
              {activeTab === "reviews" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {/* Services Tab */}
            {activeTab === "services" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {services.length === 0 ? (
                  <div className="col-span-full text-center py-16">
                    <div className="text-6xl mb-4">📦</div>
                    <p className="text-gray-600 lowercase mb-2">no services available yet</p>
                    <p className="text-sm text-gray-500">check back soon for updates!</p>
                  </div>
                ) : (
                  services.map((service, index) => (
                    <motion.div
                      key={service.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="group bg-white rounded-2xl border-2 border-gray-100 hover:border-accent hover:shadow-xl transition-all overflow-hidden"
                    >
                      {/* Service Image */}
                      <div className="relative aspect-video bg-gradient-to-br from-accent/10 to-purple-100 overflow-hidden">
                        {service.images?.[0] ? (
                          <img 
                            src={service.images[0]} 
                            alt={service.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-5xl">📸</div>
                        )}
                        
                        {/* Stats Badges */}
                        <div className="absolute top-3 left-3 flex gap-2">
                          {service.bookings_count > 0 && (
                            <span className="px-2.5 py-1 bg-white/90 backdrop-blur rounded-full text-xs font-semibold flex items-center gap-1">
                              <Calendar size={12} />
                              {service.bookings_count}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Service Info */}
                      <div className="p-5">
                        <h3 className="font-bold text-lg mb-2 lowercase line-clamp-1 group-hover:text-accent transition">
                          {service.title}
                        </h3>
                        <p className="text-sm text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                          {service.description}
                        </p>
                        
                        {/* Price & CTA */}
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <span className="text-2xl font-bold text-accent">₦{service.price.toLocaleString()}</span>
                            <span className="text-sm text-gray-500 ml-2 lowercase">/ {service.price_unit}</span>
                          </div>
                        </div>

                        <Link
                          href={`/booking/${service.id}`}
                          className="w-full px-4 py-3 bg-accent text-white rounded-xl hover:bg-accent/90 transition text-sm font-semibold lowercase flex items-center justify-center gap-2 group"
                        >
                          book now
                          <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            )}

            {/* Posts Tab */}
            {activeTab === "posts" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {posts.length === 0 ? (
                  <div className="col-span-full text-center py-16">
                    <div className="text-6xl mb-4">📸</div>
                    <p className="text-gray-600 lowercase mb-2">no posts yet</p>
                    <p className="text-sm text-gray-500">this business hasn't shared any work</p>
                  </div>
                ) : (
                  posts.map((post, index) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-white rounded-2xl shadow hover:shadow-xl transition overflow-hidden group cursor-pointer"
                    >
                      <div className="aspect-square bg-gray-900 overflow-hidden">
                        {post.media_type === "image" ? (
                          <img 
                            src={post.media_url} 
                            alt="Post" 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          />
                        ) : (
                          <video 
                            src={post.media_url} 
                            className="w-full h-full object-cover" 
                            controls
                          />
                        )}
                      </div>
                      <div className="p-4">
                        <div className="flex items-center gap-4 mb-2 text-gray-600">
                          <span className="flex items-center gap-1.5 text-sm">
                            <Heart size={16} />
                            {post.likes_count}
                          </span>
                          <span className="flex items-center gap-1.5 text-sm">
                            <MessageCircle size={16} />
                            {post.comments_count}
                          </span>
                        </div>
                        {post.caption && (
                          <p className="text-sm text-gray-700 line-clamp-2 mb-2">{post.caption}</p>
                        )}
                        <p className="text-xs text-gray-500">
                          {new Date(post.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            )}

            {/* Reviews Tab */}
            {activeTab === "reviews" && (
              <div className="space-y-6">
                {reviews.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="text-6xl mb-4">⭐</div>
                    <p className="text-gray-600 lowercase mb-2">no reviews yet</p>
                    <p className="text-sm text-gray-500">be the first to review this business!</p>
                  </div>
                ) : (
                  reviews.map((review, index) => (
                    <motion.div
                      key={review.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-white rounded-2xl border-2 border-gray-100 p-6 hover:border-accent/30 transition"
                    >
                      <div className="flex items-start gap-4">
                        {/* Reviewer Avatar */}
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent to-purple-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                          {review.reviewer?.avatar_url ? (
                            <img 
                              src={review.reviewer.avatar_url} 
                              alt={review.reviewer.full_name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            review.reviewer?.full_name?.[0] || "U"
                          )}
                        </div>

                        {/* Review Content */}
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-semibold">{review.reviewer?.full_name || "Anonymous"}</h4>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1 px-3 py-1 bg-accent/10 rounded-full">
                                <Star className="w-4 h-4 text-accent fill-current" />
                                <span className="font-bold text-accent">{review.overall_plugz_score}/10</span>
                              </div>
                            </div>
                          </div>

                          {review.review_text && (
                            <p className="text-gray-700 mb-3 leading-relaxed">{review.review_text}</p>
                          )}

                          <div className="flex items-center justify-between text-sm text-gray-500">
                            <span>
                              {new Date(review.created_at).toLocaleDateString('en-US', {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                            {review.would_recommend && (
                              <span className="flex items-center gap-1 text-green-600">
                                <Award size={14} />
                                recommends
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Spacing */}
      <div className="h-16"></div>
    </div>
  );
}