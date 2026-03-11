"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  User,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertCircle,
  MessageSquare,
  Upload,
  Eye,
  Filter,
  Search,
  Package,
} from "lucide-react";

interface Booking {
  id: string;
  user_id: string;
  provider_id: string;
  service_id: string;
  scheduled_for: string;
  amount: number;
  status: string;
  payment_status: string;
  notes: string;
  created_at: string;
  user: {
    id: string;
    full_name: string;
    avatar_url: string;
    phone: string;
    email: string;
  };
  service: {
    id: string;
    title: string;
    images: string[];
  };
}

export default function BookingsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "accepted" | "in_progress" | "completed" | "cancelled">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [userRole, setUserRole] = useState<"user" | "provider">("user");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
    loadBookings();
  }, [filter]);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }

    // Check if user is a provider
    const { data: profile } = await supabase
      .from("profiles")
      .select("account_type")
      .eq("id", user.id)
      .single();

    if (profile?.account_type === "service_provider" || profile?.account_type === "both") {
      setUserRole("provider");
    }
  };

  const loadBookings = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from("bookings")
        .select(`
          *,
          user:profiles!bookings_user_id_fkey(id, full_name, avatar_url, phone, email),
          service:services(id, title, images)
        `)
        .order("created_at", { ascending: false });

      // Filter by role
      if (userRole === "provider") {
        query = query.eq("provider_id", user.id);
      } else {
        query = query.eq("user_id", user.id);
      }

      // Filter by status
      if (filter !== "all") {
        query = query.eq("status", filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setBookings(data || []);
    } catch (error) {
      console.error("Error loading bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (bookingId: string, action: "accept" | "reject" | "start" | "complete") => {
    setActionLoading(bookingId);
    try {
      let newStatus = "";
      let updateData: any = { updated_at: new Date().toISOString() };

      switch (action) {
        case "accept":
          newStatus = "accepted";
          updateData.status = newStatus;
          updateData.confirmed_at = new Date().toISOString();
          break;
        case "reject":
          newStatus = "cancelled";
          updateData.status = newStatus;
          break;
        case "start":
          newStatus = "in_progress";
          updateData.status = newStatus;
          break;
        case "complete":
          newStatus = "completed";
          updateData.status = newStatus;
          updateData.completed_at = new Date().toISOString();
          // Set escrow release date (48 hours from now)
          const releaseDate = new Date();
          releaseDate.setHours(releaseDate.getHours() + 48);
          updateData.escrow_release_date = releaseDate.toISOString();
          break;
      }

      const { error } = await supabase
        .from("bookings")
        .update(updateData)
        .eq("id", bookingId);

      if (error) throw error;

      // Create notification for the other party
      const booking = bookings.find((b) => b.id === bookingId);
      if (booking) {
        const notificationUserId = userRole === "provider" ? booking.user_id : booking.provider_id;
        await createNotification(notificationUserId, action, booking);
      }

      // Reload bookings
      loadBookings();
    } catch (error) {
      console.error("Error updating booking:", error);
      alert("Failed to update booking");
    } finally {
      setActionLoading(null);
    }
  };

  const createNotification = async (userId: string, action: string, booking: Booking) => {
    const titles: Record<string, string> = {
      accept: "Booking Accepted!",
      reject: "Booking Cancelled",
      start: "Service In Progress",
      complete: "Service Completed",
    };

    const messages: Record<string, string> = {
      accept: `Your booking for "${booking.service.title}" has been accepted!`,
      reject: `Your booking for "${booking.service.title}" has been cancelled.`,
      start: `Your service "${booking.service.title}" is now in progress.`,
      complete: `Your service "${booking.service.title}" has been completed! Please leave a review.`,
    };

    await supabase.from("notifications").insert({
      user_id: userId,
      type: `booking_${action}ed`,
      title: titles[action],
      message: messages[action],
      link: `/bookings`,
      metadata: { booking_id: booking.id },
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: "bg-yellow-100 text-yellow-700",
      accepted: "bg-blue-100 text-blue-700",
      in_progress: "bg-purple-100 text-purple-700",
      completed: "bg-green-100 text-green-700",
      cancelled: "bg-red-100 text-red-700",
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium lowercase ${styles[status] || "bg-gray-100 text-gray-700"}`}>
        {status.replace("_", " ")}
      </span>
    );
  };

  const filteredBookings = bookings.filter((booking) =>
    booking.service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    booking.user.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === "pending").length,
    accepted: bookings.filter((b) => b.status === "accepted").length,
    in_progress: bookings.filter((b) => b.status === "in_progress").length,
    completed: bookings.filter((b) => b.status === "completed").length,
    total_revenue: bookings
      .filter((b) => b.status === "completed")
      .reduce((sum, b) => sum + b.amount, 0),
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold lowercase mb-2">
            {userRole === "provider" ? "booking requests" : "my bookings"}
          </h1>
          <p className="text-gray-600 lowercase">
            {userRole === "provider"
              ? "manage your customer bookings"
              : "track your service bookings"}
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8"
        >
          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-2">
              <Package className="w-5 h-5 text-gray-600" />
              <span className="text-sm text-gray-600 lowercase">total</span>
            </div>
            <p className="text-3xl font-bold">{stats.total}</p>
          </div>

          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-5 h-5 text-yellow-500" />
              <span className="text-sm text-gray-600 lowercase">pending</span>
            </div>
            <p className="text-3xl font-bold">{stats.pending}</p>
          </div>

          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-blue-500" />
              <span className="text-sm text-gray-600 lowercase">accepted</span>
            </div>
            <p className="text-3xl font-bold">{stats.accepted}</p>
          </div>

          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-purple-500" />
              <span className="text-sm text-gray-600 lowercase">in progress</span>
            </div>
            <p className="text-3xl font-bold">{stats.in_progress}</p>
          </div>

          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <span className="text-sm text-gray-600 lowercase">completed</span>
            </div>
            <p className="text-3xl font-bold">{stats.completed}</p>
          </div>

          {userRole === "provider" && (
            <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-5 h-5 text-accent" />
                <span className="text-sm text-gray-600 lowercase">revenue</span>
              </div>
              <p className="text-2xl font-bold">₦{stats.total_revenue.toLocaleString()}</p>
            </div>
          )}
        </motion.div>

        {/* Filters & Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6 mb-6"
        >
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bookings..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent lowercase"
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex gap-2 flex-wrap">
              {["all", "pending", "accepted", "in_progress", "completed", "cancelled"].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status as any)}
                  className={`px-4 py-3 rounded-lg font-medium transition lowercase ${
                    filter === status
                      ? "bg-accent text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {status.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Bookings List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 lowercase">loading bookings...</p>
          </div>
        ) : filteredBookings.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 bg-white/70 backdrop-blur-lg rounded-xl shadow-lg"
          >
            <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-600 mb-4 lowercase">
              {searchQuery
                ? "no bookings found matching your search"
                : filter === "all"
                ? "no bookings yet"
                : `no ${filter} bookings`}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking, index) => (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition"
              >
                <div className="p-6">
                  <div className="flex flex-col md:flex-row gap-6">
                    {/* Service Image */}
                    <div className="w-full md:w-32 h-32 rounded-lg overflow-hidden flex-shrink-0">
                      <img
                        src={booking.service.images?.[0] || "https://via.placeholder.com/300"}
                        alt={booking.service.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Booking Info */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-bold text-lg mb-1">{booking.service.title}</h3>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <User className="w-4 h-4" />
                            <span>{booking.user.full_name}</span>
                          </div>
                        </div>
                        {getStatusBadge(booking.status)}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="w-4 h-4" />
                          <span>
                            {booking.scheduled_for
                              ? new Date(booking.scheduled_for).toLocaleDateString()
                              : "Not scheduled"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Clock className="w-4 h-4" />
                          <span>
                            {booking.scheduled_for
                              ? new Date(booking.scheduled_for).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "Not set"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <DollarSign className="w-4 h-4" />
                          <span className="font-bold text-accent">₦{booking.amount.toLocaleString()}</span>
                        </div>
                      </div>

                      {booking.notes && (
                        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Note:</span> {booking.notes}
                          </p>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap gap-2">
                        {/* Provider Actions */}
                        {userRole === "provider" && (
                          <>
                            {booking.status === "pending" && (
                              <>
                                <button
                                  onClick={() => handleAction(booking.id, "accept")}
                                  disabled={actionLoading === booking.id}
                                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition flex items-center gap-2 lowercase disabled:opacity-50"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                  accept
                                </button>
                                <button
                                  onClick={() => handleAction(booking.id, "reject")}
                                  disabled={actionLoading === booking.id}
                                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition flex items-center gap-2 lowercase disabled:opacity-50"
                                >
                                  <XCircle className="w-4 h-4" />
                                  reject
                                </button>
                              </>
                            )}
                            {booking.status === "accepted" && (
                              <button
                                onClick={() => handleAction(booking.id, "start")}
                                disabled={actionLoading === booking.id}
                                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition flex items-center gap-2 lowercase disabled:opacity-50"
                              >
                                <Clock className="w-4 h-4" />
                                start service
                              </button>
                            )}
                            {booking.status === "in_progress" && (
                              <button
                                onClick={() => handleAction(booking.id, "complete")}
                                disabled={actionLoading === booking.id}
                                className="px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 transition flex items-center gap-2 lowercase disabled:opacity-50"
                              >
                                <CheckCircle className="w-4 h-4" />
                                mark completed
                              </button>
                            )}
                          </>
                        )}

                        {/* Common Actions */}
                        <Link
                          href={`/messages/${booking.user_id}`}
                          className="px-4 py-2 border border-gray-200 rounded-lg hover:border-accent transition flex items-center gap-2 lowercase"
                        >
                          <MessageSquare className="w-4 h-4" />
                          message
                        </Link>

                        {booking.status === "completed" && userRole === "user" && (
                          <Link
                            href={`/review/${booking.id}`}
                            className="px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent/90 transition flex items-center gap-2 lowercase"
                          >
                            leave review
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}