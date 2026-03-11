"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Search,
  Package,
  TrendingUp,
  DollarSign,
  Users,
  ImageIcon,
  Calendar,
  MapPin,
  Tag,
} from "lucide-react";

interface Service {
  id: string;
  title: string;
  description: string;
  price: number;
  price_unit: string;
  images: string[] | null;
  is_active: boolean;
  views_count: number;
  bookings_count: number;
  created_at: string;
  service_location: string | null;
  delivery_type: string | null;
  available_days: string[] | null;
  category: {
    name: string;
  } | null;
}

export default function ManageServicesPage() {
  const router = useRouter();
  const supabase = createClient();

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
    loadServices();
  }, [filter]);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login?redirect=/services/manage");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("account_type")
      .eq("id", user.id)
      .single();

    if (profile?.account_type !== "service_provider" && profile?.account_type !== "both") {
      router.push("/provider/onboarding");
    }
  };

  const loadServices = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from("services")
        .select(`
          *,
          category:categories(name)
        `)
        .eq("provider_id", user.id)
        .order("created_at", { ascending: false });

      if (filter === "active") {
        query = query.eq("is_active", true);
      } else if (filter === "inactive") {
        query = query.eq("is_active", false);
      }

      const { data, error } = await query;

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error("Error loading services:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleServiceStatus = async (serviceId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("services")
        .update({ is_active: !currentStatus })
        .eq("id", serviceId);

      if (error) throw error;
      loadServices();
    } catch (error) {
      console.error("Error toggling service status:", error);
      alert("Failed to update service status");
    }
  };

  const deleteService = async (serviceId: string) => {
    if (!confirm("Are you sure you want to delete this service? This action cannot be undone.")) {
      return;
    }

    setDeleteLoading(serviceId);
    try {
      const { error } = await supabase.from("services").delete().eq("id", serviceId);
      if (error) throw error;
      loadServices();
    } catch (error) {
      console.error("Error deleting service:", error);
      alert("Failed to delete service");
    } finally {
      setDeleteLoading(null);
    }
  };

  const getServiceImage = (service: Service): string => {
    if (service.images && Array.isArray(service.images) && service.images.length > 0) {
      return service.images[0];
    }
    return "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=400&h=300&fit=crop";
  };

  const filteredServices = services.filter((service) =>
    service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = {
    total: services.length,
    active: services.filter((s) => s.is_active).length,
    inactive: services.filter((s) => !s.is_active).length,
    totalViews: services.reduce((sum, s) => sum + (s.views_count || 0), 0),
    totalBookings: services.reduce((sum, s) => sum + (s.bookings_count || 0), 0),
    totalRevenue: services.reduce((sum, s) => sum + (s.price || 0) * (s.bookings_count || 0), 0),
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold lowercase mb-2">
                manage <span className="text-accent">services</span>
              </h1>
              <p className="text-gray-600 lowercase">view and manage all your services</p>
            </div>
            <Link
              href="/services/add"
              className="px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition flex items-center gap-2 lowercase"
            >
              <Plus size={20} />
              add service
            </Link>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Package className="w-5 h-5 text-accent" />
              <span className="text-sm text-gray-600 lowercase">total services</span>
            </div>
            <p className="text-3xl font-bold">{stats.total}</p>
            <p className="text-xs text-gray-500 lowercase mt-1">
              {stats.active} active, {stats.inactive} inactive
            </p>
          </div>

          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Eye className="w-5 h-5 text-blue-500" />
              <span className="text-sm text-gray-600 lowercase">total views</span>
            </div>
            <p className="text-3xl font-bold">{stats.totalViews}</p>
          </div>

          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-green-500" />
              <span className="text-sm text-gray-600 lowercase">total bookings</span>
            </div>
            <p className="text-3xl font-bold">{stats.totalBookings}</p>
          </div>

          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <DollarSign className="w-5 h-5 text-accent" />
              <span className="text-sm text-gray-600 lowercase">total revenue</span>
            </div>
            <p className="text-3xl font-bold">₦{stats.totalRevenue.toLocaleString()}</p>
          </div>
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
                placeholder="Search services..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent lowercase"
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => setFilter("all")}
                className={`px-4 py-3 rounded-lg font-medium transition lowercase ${
                  filter === "all"
                    ? "bg-accent text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                all ({stats.total})
              </button>
              <button
                onClick={() => setFilter("active")}
                className={`px-4 py-3 rounded-lg font-medium transition lowercase ${
                  filter === "active"
                    ? "bg-accent text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                active ({stats.active})
              </button>
              <button
                onClick={() => setFilter("inactive")}
                className={`px-4 py-3 rounded-lg font-medium transition lowercase ${
                  filter === "inactive"
                    ? "bg-accent text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                inactive ({stats.inactive})
              </button>
            </div>
          </div>
        </motion.div>

        {/* Services Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600 lowercase">loading services...</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 bg-white/70 backdrop-blur-lg rounded-xl shadow-lg"
          >
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-gray-600 mb-4 lowercase">
              {searchQuery ? "no services found matching your search" : "you haven't added any services yet"}
            </p>
            <Link
              href="/services/add"
              className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition lowercase"
            >
              <Plus size={20} />
              add your first service
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service, index) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition"
              >
                {/* Service Image */}
                <div className="relative aspect-video">
                  <img
                    src={getServiceImage(service)}
                    alt={service.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=400&h=300&fit=crop";
                    }}
                  />
                  {!service.is_active && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <span className="px-3 py-1 bg-red-500 text-white text-sm font-medium rounded-full lowercase">
                        inactive
                      </span>
                    </div>
                  )}
                  {service.images && service.images.length > 1 && (
                    <div className="absolute top-3 right-3 px-2 py-1 bg-black/70 text-white text-xs rounded-full flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" />
                      {service.images.length}
                    </div>
                  )}
                </div>

                {/* Service Info */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-bold text-lg flex-1 line-clamp-2">{service.title}</h3>
                    <span className="text-accent font-bold ml-2">₦{service.price.toLocaleString()}</span>
                  </div>

                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{service.description}</p>

                  {/* Service Details */}
                  <div className="space-y-2 mb-4">
                    {service.category && (
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Tag className="w-3 h-3" />
                        <span>{service.category.name}</span>
                      </div>
                    )}
                    
                    {service.service_location && (
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <MapPin className="w-3 h-3" />
                        <span>{service.service_location}</span>
                      </div>
                    )}

                    {service.delivery_type && (
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Calendar className="w-3 h-3" />
                        <span className="capitalize">{service.delivery_type}</span>
                      </div>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-xs text-gray-500 mb-4 pb-4 border-b border-gray-200">
                    <div className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>{service.views_count || 0}</span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>{service.bookings_count || 0} bookings</span>
                    </div>
                    {service.bookings_count > 0 && (
                      <>
                        <span>•</span>
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-3 h-3" />
                          <span>₦{((service.price || 0) * (service.bookings_count || 0)).toLocaleString()}</span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleServiceStatus(service.id, service.is_active)}
                      className={`flex-1 px-4 py-2 rounded-lg font-medium transition flex items-center justify-center gap-2 lowercase text-sm ${
                        service.is_active
                          ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                          : "bg-green-100 text-green-700 hover:bg-green-200"
                      }`}
                    >
                      {service.is_active ? (
                        <>
                          <EyeOff size={16} />
                          deactivate
                        </>
                      ) : (
                        <>
                          <Eye size={16} />
                          activate
                        </>
                      )}
                    </button>

                    <Link
                      href={`/services/edit/${service.id}`}
                      className="px-4 py-2 border border-gray-200 rounded-lg hover:border-accent transition flex items-center justify-center"
                      title="Edit"
                    >
                      <Edit size={16} />
                    </Link>

                    <button
                      onClick={() => deleteService(service.id)}
                      disabled={deleteLoading === service.id}
                      className="px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition flex items-center justify-center disabled:opacity-50"
                      title="Delete"
                    >
                      {deleteLoading === service.id ? (
                        <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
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