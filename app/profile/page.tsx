// app/profile/page.tsx - Complete User Profile Page
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  User,
  MapPin,
  Calendar,
  Mail,
  Phone,
  Star,
  Heart,
  MessageCircle,
  Settings,
  Award,
  TrendingUp,
  Clock,
  DollarSign,
  Package,
  Bookmark,
  Share2,
  Edit,
  LogOut,
  GraduationCap,
  Gift,
  Zap,
} from "lucide-react";
import Link from "next/link";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  username: string;
  avatar_url: string;
  phone_number: string;
  account_type: string;
  location: string;
  university_id: string;
  campus_name: string;
  user_bio: string;
  provider_bio: string;
  provider_title: string;
  average_plugz_rating: number;
  total_ratings: number;
  total_bookings: number;
  total_earnings: number;
  cashback_balance: number;
  plugz_credits: number;
  referral_code: string;
  is_verified: boolean;
  is_available: boolean;
  response_time: number;
  created_at: string;
}

interface Booking {
  id: string;
  status: string;
  amount: number;
  scheduled_for: string;
  provider: {
    full_name: string;
    avatar_url: string;
    provider_title: string;
  };
}

interface SavedPlug {
  id: string;
  full_name: string;
  avatar_url: string;
  provider_title: string;
  average_plugz_rating: number;
  location: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [savedPlugs, setSavedPlugs] = useState<SavedPlug[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "bookings" | "saved">("overview");
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push("/login");
        return;
      }

      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Load bookings
      const { data: bookingsData } = await supabase
        .from("bookings")
        .select(`
          id,
          status,
          amount,
          scheduled_for,
          provider:profiles!bookings_provider_id_fkey(
            full_name,
            avatar_url,
            provider_title
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5);

      setBookings(bookingsData || []);

      // Load saved plugs
      if (profileData?.saved_plugs && profileData.saved_plugs.length > 0) {
        const { data: savedData } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, provider_title, average_plugz_rating, location")
          .in("id", profileData.saved_plugs);

        setSavedPlugs(savedData || []);
      }

    } catch (error) {
      console.error("Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const copyReferralCode = () => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(`https://plug.com?ref=${profile.referral_code}`);
      alert("Referral link copied!");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-600 mb-4">profile not found</p>
          <Link href="/profile/edit" className="text-accent hover:underline">
            create profile
          </Link>
        </div>
      </div>
    );
  }

  const isProvider = profile.account_type === "service_provider" || profile.account_type === "both";

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="max-w-6xl mx-auto px-4">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-8 mb-6"
        >
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* Avatar */}
            <div className="relative">
              <img
                src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`}
                alt={profile.full_name}
                className="w-32 h-32 rounded-full border-4 border-white shadow-lg"
              />
              {profile.is_verified && (
                <div className="absolute bottom-0 right-0 bg-accent text-white rounded-full p-2">
                  <Award className="w-5 h-5" />
                </div>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h1 className="text-3xl font-bold lowercase">{profile.full_name}</h1>
                  <p className="text-gray-600">@{profile.username}</p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href="/profile/edit"
                    className="p-2 hover:bg-gray-100 rounded-lg transition"
                  >
                    <Edit className="w-5 h-5" />
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="p-2 hover:bg-gray-100 rounded-lg transition"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {isProvider && profile.provider_title && (
                <p className="text-lg text-accent mb-2">{profile.provider_title}</p>
              )}

              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                {profile.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {profile.location}
                  </div>
                )}
                {profile.campus_name && (
                  <div className="flex items-center gap-1">
                    <GraduationCap className="w-4 h-4" />
                    {profile.campus_name}
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  joined {new Date(profile.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                </div>
              </div>

              <p className="text-gray-700 mb-4">
                {isProvider && profile.provider_bio ? profile.provider_bio : profile.user_bio || "no bio yet"}
              </p>

              {/* Contact */}
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-1 text-gray-600">
                  <Mail className="w-4 h-4" />
                  {profile.email}
                </div>
                {profile.phone_number && (
                  <div className="flex items-center gap-1 text-gray-600">
                    <Phone className="w-4 h-4" />
                    {profile.phone_number}
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {/* Cashback Balance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">₦{profile.cashback_balance.toLocaleString()}</p>
                <p className="text-sm text-gray-600">cashback</p>
              </div>
            </div>
          </motion.div>

          {/* Plugz Credits */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Zap className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{profile.plugz_credits}</p>
                <p className="text-sm text-gray-600">plugz credits</p>
              </div>
            </div>
          </motion.div>

          {/* Total Bookings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{profile.total_bookings}</p>
                <p className="text-sm text-gray-600">bookings</p>
              </div>
            </div>
          </motion.div>

          {/* Provider Rating */}
          {isProvider && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-accent/10 rounded-lg">
                  <Star className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{profile.average_plugz_rating.toFixed(1)}</p>
                  <p className="text-sm text-gray-600">plugz rating</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Referral Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-r from-accent to-blue-600 text-white rounded-2xl shadow-lg p-6 mb-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Gift className="w-6 h-6" />
                <h3 className="text-xl font-bold">invite friends, earn cashback</h3>
              </div>
              <p className="text-white/90 mb-3">
                share your referral code and get ₦500 when friends book their first service
              </p>
              <div className="flex items-center gap-3">
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg font-mono text-lg">
                  {profile.referral_code}
                </div>
                <button
                  onClick={copyReferralCode}
                  className="bg-white text-accent px-4 py-2 rounded-lg font-semibold hover:bg-white/90 transition"
                >
                  copy link
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-6 py-2 rounded-full font-medium transition ${
              activeTab === "overview"
                ? "bg-accent text-white"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            overview
          </button>
          <button
            onClick={() => setActiveTab("bookings")}
            className={`px-6 py-2 rounded-full font-medium transition ${
              activeTab === "bookings"
                ? "bg-accent text-white"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            bookings
          </button>
          <button
            onClick={() => setActiveTab("saved")}
            className={`px-6 py-2 rounded-full font-medium transition ${
              activeTab === "saved"
                ? "bg-accent text-white"
                : "bg-white text-gray-600 hover:bg-gray-100"
            }`}
          >
            saved plugs
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            {/* Quick Actions */}
            <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-4 lowercase">quick actions</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Link
                  href="/explore"
                  className="p-4 border border-gray-200 rounded-xl hover:border-accent transition text-center"
                >
                  <Package className="w-8 h-8 mx-auto mb-2 text-accent" />
                  <p className="font-medium">explore services</p>
                </Link>
                <Link
                  href="/messages"
                  className="p-4 border border-gray-200 rounded-xl hover:border-accent transition text-center"
                >
                  <MessageCircle className="w-8 h-8 mx-auto mb-2 text-accent" />
                  <p className="font-medium">messages</p>
                </Link>
                {isProvider && (
                  <Link
                    href="/dashboard"
                    className="p-4 border border-gray-200 rounded-xl hover:border-accent transition text-center"
                  >
                    <TrendingUp className="w-8 h-8 mx-auto mb-2 text-accent" />
                    <p className="font-medium">dashboard</p>
                  </Link>
                )}
                <Link
                  href="/profile/edit"
                  className="p-4 border border-gray-200 rounded-xl hover:border-accent transition text-center"
                >
                  <Settings className="w-8 h-8 mx-auto mb-2 text-accent" />
                  <p className="font-medium">settings</p>
                </Link>
              </div>
            </div>

            {/* Recent Activity */}
            {bookings.length > 0 && (
              <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-6">
                <h3 className="text-xl font-bold mb-4 lowercase">recent bookings</h3>
                <div className="space-y-3">
                  {bookings.slice(0, 3).map((booking) => (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={booking.provider.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${booking.provider.full_name}`}
                          alt={booking.provider.full_name}
                          className="w-12 h-12 rounded-full"
                        />
                        <div>
                          <p className="font-semibold">{booking.provider.full_name}</p>
                          <p className="text-sm text-gray-600">{booking.provider.provider_title}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">₦{booking.amount.toLocaleString()}</p>
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${
                            booking.status === "completed"
                              ? "bg-green-100 text-green-700"
                              : booking.status === "confirmed"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "bookings" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-6"
          >
            <h3 className="text-xl font-bold mb-4 lowercase">all bookings</h3>
            {bookings.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600 mb-4">no bookings yet</p>
                <Link href="/explore" className="text-accent hover:underline">
                  explore services
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-accent transition"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={booking.provider.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${booking.provider.full_name}`}
                        alt={booking.provider.full_name}
                        className="w-16 h-16 rounded-full"
                      />
                      <div>
                        <p className="font-semibold text-lg">{booking.provider.full_name}</p>
                        <p className="text-gray-600">{booking.provider.provider_title}</p>
                        {booking.scheduled_for && (
                          <p className="text-sm text-gray-500 mt-1">
                            {new Date(booking.scheduled_for).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-xl">₦{booking.amount.toLocaleString()}</p>
                      <span
                        className={`text-xs px-3 py-1 rounded-full ${
                          booking.status === "completed"
                            ? "bg-green-100 text-green-700"
                            : booking.status === "confirmed"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "saved" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-6"
          >
            <h3 className="text-xl font-bold mb-4 lowercase">saved plugs</h3>
            {savedPlugs.length === 0 ? (
              <div className="text-center py-12">
                <Heart className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-600 mb-4">no saved plugs yet</p>
                <Link href="/explore" className="text-accent hover:underline">
                  discover amazing plugs
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedPlugs.map((plug) => (
                  <Link
                    key={plug.id}
                    href={`/profile/${plug.id}`}
                    className="p-4 border border-gray-200 rounded-xl hover:border-accent transition"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <img
                        src={plug.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${plug.full_name}`}
                        alt={plug.full_name}
                        className="w-12 h-12 rounded-full"
                      />
                      <div>
                        <p className="font-semibold">{plug.full_name}</p>
                        <p className="text-sm text-gray-600">{plug.provider_title}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-1 text-yellow-500">
                        <Star className="w-4 h-4 fill-current" />
                        <span className="font-semibold">{plug.average_plugz_rating.toFixed(1)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-600">
                        <MapPin className="w-4 h-4" />
                        {plug.location}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}