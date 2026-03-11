"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Star,
  Package,
  MessageSquare,
  Clock,
  Eye,
  AlertCircle,
  ArrowRight,
  CheckCircle,
  XCircle,
  Loader2,
  Plus
} from "lucide-react";

interface DashboardStats {
  totalRevenue: number;
  pendingRevenue: number;
  completedBookings: number;
  pendingBookings: number;
  activeServices: number;
  totalServices: number;
  averageRating: number;
  totalReviews: number;
  unreadMessages: number;
  totalViews: number;
}

interface RecentBooking {
  id: string;
  customer_name: string;
  service_title: string;
  booking_date: string;
  booking_time: string;
  total_amount: number;
  status: string;
  created_at: string;
}

interface TopService {
  id: string;
  title: string;
  price: number;
  bookings_count: number;
  revenue: number;
  images: string[];
}

export default function ProviderDashboard() {
  const supabase = createClient();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentBookings, setRecentBookings] = useState<RecentBooking[]>([]);
  const [topServices, setTopServices] = useState<TopService[]>([]);
  const [hasBusinessProfile, setHasBusinessProfile] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      // Check if business profile exists
      const { data: businessData } = await supabase
        .from("provider_businesses")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!businessData) {
        setHasBusinessProfile(false);
        setLoading(false);
        return;
      }

      setHasBusinessProfile(true);

      // Load all data in parallel
      await Promise.all([
        loadStats(user.id),
        loadRecentBookings(user.id),
        loadTopServices(user.id)
      ]);

    } catch (error) {
      console.error("Dashboard load error:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async (providerId: string) => {
    try {
      // Get all bookings
      const { data: bookings } = await supabase
        .from("bookings")
        .select("*")
        .eq("provider_id", providerId);

      // Get all services
      const { data: services } = await supabase
        .from("services")
        .select("*")
        .eq("provider_id", providerId);

      // Get all reviews
      const { data: reviews } = await supabase
        .from("reviews")
        .select("rating")
        .eq("provider_id", providerId);

      // Get unread messages
      const { data: conversations } = await supabase
        .from("conversations")
        .select("id")
        .or(`user1_id.eq.${providerId},user2_id.eq.${providerId}`);

      const conversationIds = conversations?.map(c => c.id) || [];
      
      let unreadCount = 0;
      if (conversationIds.length > 0) {
        const { count } = await supabase
          .from("messages")
          .select("*", { count: 'exact', head: true })
          .in("conversation_id", conversationIds)
          .neq("sender_id", providerId)
          .eq("read", false);
        
        unreadCount = count || 0;
      }

      // Calculate stats
      const totalRevenue = bookings
        ?.filter(b => b.status === 'completed')
        .reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0) || 0;

      const pendingRevenue = bookings
        ?.filter(b => b.status === 'confirmed' || b.status === 'in_progress')
        .reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0) || 0;

      const completedBookings = bookings?.filter(b => b.status === 'completed').length || 0;
      const pendingBookings = bookings?.filter(b => b.status === 'pending').length || 0;
      
      const activeServices = services?.filter(s => s.is_active).length || 0;
      const totalServices = services?.length || 0;
      
      const totalViews = services?.reduce((sum, s) => sum + (s.views_count || 0), 0) || 0;
      
      const averageRating = reviews && reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

      setStats({
        totalRevenue,
        pendingRevenue,
        completedBookings,
        pendingBookings,
        activeServices,
        totalServices,
        averageRating,
        totalReviews: reviews?.length || 0,
        unreadMessages: unreadCount,
        totalViews
      });

    } catch (error) {
      console.error("Stats load error:", error);
    }
  };

  const loadRecentBookings = async (providerId: string) => {
    try {
      const { data } = await supabase
        .from("bookings")
        .select(`
          id,
          customer_name,
          booking_date,
          booking_time,
          total_amount,
          status,
          created_at,
          services (
            title
          )
        `)
        .eq("provider_id", providerId)
        .order("created_at", { ascending: false })
        .limit(5);

      const formatted = data?.map(b => ({
        ...b,
        service_title: b.services?.title || "Unknown Service"
      })) || [];

      setRecentBookings(formatted);
    } catch (error) {
      console.error("Recent bookings load error:", error);
    }
  };

  const loadTopServices = async (providerId: string) => {
    try {
      // Get services with booking counts
      const { data: services } = await supabase
        .from("services")
        .select("*")
        .eq("provider_id", providerId)
        .eq("is_active", true);

      if (!services) return;

      // Get bookings for each service
      const servicesWithStats = await Promise.all(
        services.map(async (service) => {
          const { data: bookings } = await supabase
            .from("bookings")
            .select("total_amount, status")
            .eq("service_id", service.id);

          const bookingsCount = bookings?.length || 0;
          const revenue = bookings
            ?.filter(b => b.status === 'completed')
            .reduce((sum, b) => sum + parseFloat(b.total_amount || 0), 0) || 0;

          return {
            id: service.id,
            title: service.title,
            price: service.price,
            images: service.images || [],
            bookings_count: bookingsCount,
            revenue
          };
        })
      );

      // Sort by bookings count
      const sorted = servicesWithStats
        .sort((a, b) => b.bookings_count - a.bookings_count)
        .slice(0, 3);

      setTopServices(sorted);
    } catch (error) {
      console.error("Top services load error:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-purple-100 text-purple-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
        <div className="max-w-7xl mx-auto flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <Loader2 size={40} className="animate-spin text-accent mx-auto mb-4" />
            <p className="text-gray-600 lowercase">loading dashboard...</p>
          </div>
        </div>
      </main>
    );
  }

  if (!hasBusinessProfile) {
    return (
      <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-12 text-center"
          >
            <AlertCircle size={64} className="text-yellow-500 mx-auto mb-4" />
            <h2 className="text-3xl font-bold hero-title lowercase mb-4">
              complete your setup<span className="text-accent">.</span>
            </h2>
            <p className="text-gray-600 mb-8 lowercase">
              you need to register your business before accessing the dashboard
            </p>
            <Link
              href="/provider/onboarding"
              className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold lowercase"
            >
              register business
              <ArrowRight size={20} />
            </Link>
          </motion.div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold hero-title lowercase mb-2">
            dashboard<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 lowercase">
            manage your business and track your performance
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Revenue */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold mb-1">
              ₦{stats?.totalRevenue.toLocaleString() || 0}
            </h3>
            <p className="text-sm text-gray-600 lowercase">total earnings</p>
            <p className="text-xs text-gray-500 mt-2 lowercase">
              +₦{stats?.pendingRevenue.toLocaleString() || 0} pending
            </p>
          </motion.div>

          {/* Bookings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              {stats && stats.pendingBookings > 0 && (
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full font-semibold">
                  {stats.pendingBookings} new
                </span>
              )}
            </div>
            <h3 className="text-2xl font-bold mb-1">
              {stats?.completedBookings || 0}
            </h3>
            <p className="text-sm text-gray-600 lowercase">completed bookings</p>
            <Link
              href="/bookings"
              className="text-xs text-accent hover:underline mt-2 inline-block lowercase"
            >
              view all bookings →
            </Link>
          </motion.div>

          {/* Services */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Package className="w-6 h-6 text-purple-600" />
              </div>
              <Eye className="w-5 h-5 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold mb-1">
              {stats?.activeServices || 0}/{stats?.totalServices || 0}
            </h3>
            <p className="text-sm text-gray-600 lowercase">active services</p>
            <p className="text-xs text-gray-500 mt-2 lowercase">
              {stats?.totalViews.toLocaleString() || 0} total views
            </p>
          </motion.div>

          {/* Rating */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Star className="w-6 h-6 text-yellow-600 fill-yellow-600" />
              </div>
              {stats && stats.unreadMessages > 0 && (
                <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full font-semibold">
                  {stats.unreadMessages}
                </span>
              )}
            </div>
            <h3 className="text-2xl font-bold mb-1">
              {stats?.averageRating.toFixed(1) || "0.0"}
            </h3>
            <p className="text-sm text-gray-600 lowercase">average rating</p>
            <p className="text-xs text-gray-500 mt-2 lowercase">
              {stats?.totalReviews || 0} reviews
            </p>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Link
            href="/services/add"
            className="glass-card p-4 hover:shadow-lg transition group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-accent/10 rounded-lg group-hover:bg-accent/20 transition">
                <Plus className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h4 className="font-semibold lowercase">add service</h4>
                <p className="text-xs text-gray-600 lowercase">create new offering</p>
              </div>
            </div>
          </Link>

          <Link
            href="/posts/create"
            className="glass-card p-4 hover:shadow-lg transition group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-accent/10 rounded-lg group-hover:bg-accent/20 transition">
                <Plus className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h4 className="font-semibold lowercase">create post</h4>
                <p className="text-xs text-gray-600 lowercase">share your work</p>
              </div>
            </div>
          </Link>

          <Link
            href="/messages"
            className="glass-card p-4 hover:shadow-lg transition group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-accent/10 rounded-lg group-hover:bg-accent/20 transition">
                <MessageSquare className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h4 className="font-semibold lowercase">messages</h4>
                <p className="text-xs text-gray-600 lowercase">
                  {stats?.unreadMessages || 0} unread
                </p>
              </div>
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Bookings */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold hero-title lowercase">
                recent bookings<span className="text-accent">.</span>
              </h2>
              <Link
                href="/bookings"
                className="text-sm text-accent hover:underline lowercase"
              >
                view all
              </Link>
            </div>

            <div className="space-y-3">
              {recentBookings.length === 0 ? (
                <div className="glass-card p-8 text-center">
                  <Calendar size={48} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 lowercase">no bookings yet</p>
                  <p className="text-sm text-gray-500 lowercase">
                    bookings will appear here when customers book your services
                  </p>
                </div>
              ) : (
                recentBookings.map((booking, index) => (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="glass-card p-4 hover:shadow-lg transition"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-semibold">{booking.customer_name}</h4>
                        <p className="text-sm text-gray-600 lowercase">
                          {booking.service_title}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 text-xs rounded-full font-medium lowercase ${getStatusColor(
                          booking.status
                        )}`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3 text-gray-600">
                        <span className="flex items-center gap-1">
                          <Calendar size={14} />
                          {new Date(booking.booking_date).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {booking.booking_time}
                        </span>
                      </div>
                      <span className="font-semibold text-accent">
                        ₦{parseFloat(booking.total_amount).toLocaleString()}
                      </span>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {/* Top Services */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold hero-title lowercase">
                top services<span className="text-accent">.</span>
              </h2>
              <Link
                href="/services/manage"
                className="text-sm text-accent hover:underline lowercase"
              >
                manage all
              </Link>
            </div>

            <div className="space-y-3">
              {topServices.length === 0 ? (
                <div className="glass-card p-8 text-center">
                  <Package size={48} className="text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 lowercase">no services yet</p>
                  <Link
                    href="/services/add"
                    className="inline-block mt-3 px-4 py-2 bg-accent text-white rounded-lg hover:opacity-90 transition text-sm lowercase"
                  >
                    add your first service
                  </Link>
                </div>
              ) : (
                topServices.map((service, index) => (
                  <motion.div
                    key={service.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="glass-card p-4 hover:shadow-lg transition"
                  >
                    <div className="flex gap-4">
                      {service.images.length > 0 ? (
                        <img
                          src={service.images[0]}
                          alt={service.title}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center">
                          <Package className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <h4 className="font-semibold mb-1">{service.title}</h4>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span>₦{service.price.toLocaleString()}</span>
                          <span>•</span>
                          <span>{service.bookings_count} bookings</span>
                        </div>
                        <p className="text-sm text-accent font-semibold mt-1">
                          ₦{service.revenue.toLocaleString()} earned
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}