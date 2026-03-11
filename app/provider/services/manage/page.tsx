// app/services/manage/page.tsx - Complete Service Management
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  DollarSign,
  Package,
  Image as ImageIcon,
  Upload,
  X,
  Search,
  Filter,
  TrendingUp,
  Star,
  Clock,
} from "lucide-react";
import Link from "next/link";

interface Service {
  id: string;
  title: string;
  description: string;
  price: number;
  category_id: string;
  gallery: string[];
  is_active: boolean;
  created_at: string;
  views: number;
  bookings: number;
  category?: {
    name: string;
  };
}

export default function ServiceManagement() {
  const [services, setServices] = useState<Service[]>([]);
  const [filteredServices, setFilteredServices] = useState<Service[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    loadServices();
  }, []);

  useEffect(() => {
    filterServices();
  }, [searchQuery, filterStatus, services]);

  const loadServices = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("providers")
        .select(`
          id,
          title,
          description,
          rate,
          category_id,
          gallery,
          is_active,
          created_at,
          category:categories(name)
        `)
        .eq("id", user.id);

      if (error) throw error;

      // Transform data
      const transformedServices: Service[] = (data || []).map(s => ({
        id: s.id,
        title: s.title,
        description: s.description,
        price: s.rate || 0,
        category_id: s.category_id,
        gallery: Array.isArray(s.gallery) ? s.gallery : JSON.parse(s.gallery || "[]"),
        is_active: s.is_active ?? true,
        created_at: s.created_at,
        views: Math.floor(Math.random() * 500), // Mock data
        bookings: Math.floor(Math.random() * 50), // Mock data
        category: s.category as any,
      }));

      setServices(transformedServices);
      setFilteredServices(transformedServices);
    } catch (error) {
      console.error("Error loading services:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterServices = () => {
    let filtered = [...services];

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(s =>
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply status filter
    if (filterStatus !== "all") {
      filtered = filtered.filter(s =>
        filterStatus === "active" ? s.is_active : !s.is_active
      );
    }

    setFilteredServices(filtered);
  };

  const toggleServiceStatus = async (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    if (!service) return;

    try {
      const { error } = await supabase
        .from("providers")
        .update({ is_active: !service.is_active })
        .eq("id", serviceId);

      if (error) throw error;

      setServices(services.map(s =>
        s.id === serviceId ? { ...s, is_active: !s.is_active } : s
      ));

      alert(`Service ${!service.is_active ? "activated" : "deactivated"} successfully!`);
    } catch (error) {
      console.error("Error toggling service:", error);
      alert("Failed to update service");
    }
  };

  const deleteService = async () => {
    if (!selectedService) return;

    try {
      const { error } = await supabase
        .from("providers")
        .delete()
        .eq("id", selectedService.id);

      if (error) throw error;

      setServices(services.filter(s => s.id !== selectedService.id));
      setShowDeleteModal(false);
      setSelectedService(null);
      alert("Service deleted successfully!");
    } catch (error) {
      console.error("Error deleting service:", error);
      alert("Failed to delete service");
    }
  };

  const stats = {
    total: services.length,
    active: services.filter(s => s.is_active).length,
    inactive: services.filter(s => !s.is_active).length,
    totalViews: services.reduce((sum, s) => sum + s.views, 0),
    totalBookings: services.reduce((sum, s) => sum + s.bookings, 0),
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">loading services...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold lowercase mb-2">manage services</h1>
            <p className="text-gray-600">add, edit, and manage your service listings</p>
          </div>
          <Link
            href="/services/add"
            className="flex items-center gap-2 px-6 py-3 bg-accent text-white rounded-full hover:opacity-90 transition"
          >
            <Plus className="w-5 h-5" />
            add service
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Package className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-gray-600">total</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Eye className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-sm text-gray-600">active</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gray-100 rounded-lg">
                <EyeOff className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.inactive}</p>
                <p className="text-sm text-gray-600">inactive</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalViews}</p>
                <p className="text-sm text-gray-600">views</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white/70 backdrop-blur-lg rounded-xl shadow p-6"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Star className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalBookings}</p>
                <p className="text-sm text-gray-600">bookings</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Filters */}
        <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="search services..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>

            {/* Status Filter */}
            <div className="flex gap-2">
              <button
                onClick={() => setFilterStatus("all")}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  filterStatus === "all"
                    ? "bg-accent text-white"
                    : "bg-white border border-gray-200 hover:border-accent"
                }`}
              >
                all
              </button>
              <button
                onClick={() => setFilterStatus("active")}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  filterStatus === "active"
                    ? "bg-green-600 text-white"
                    : "bg-white border border-gray-200 hover:border-green-600"
                }`}
              >
                active
              </button>
              <button
                onClick={() => setFilterStatus("inactive")}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  filterStatus === "inactive"
                    ? "bg-gray-600 text-white"
                    : "bg-white border border-gray-200 hover:border-gray-600"
                }`}
              >
                inactive
              </button>
            </div>
          </div>
        </div>

        {/* Services Grid */}
        {filteredServices.length === 0 ? (
          <div className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg p-12 text-center">
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-xl font-bold mb-2">no services found</h3>
            <p className="text-gray-600 mb-4">
              {services.length === 0
                ? "start by adding your first service"
                : "try adjusting your search or filters"}
            </p>
            <Link
              href="/services/add"
              className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-white rounded-lg hover:opacity-90 transition"
            >
              <Plus className="w-5 h-5" />
              add service
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service, index) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white/70 backdrop-blur-lg rounded-xl shadow-lg overflow-hidden"
              >
                {/* Service Image */}
                <div className="relative h-48 bg-gray-200">
                  {service.gallery && service.gallery.length > 0 ? (
                    <img
                      src={service.gallery[0]}
                      alt={service.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-16 h-16 text-gray-400" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        service.is_active
                          ? "bg-green-500 text-white"
                          : "bg-gray-500 text-white"
                      }`}
                    >
                      {service.is_active ? "active" : "inactive"}
                    </span>
                  </div>
                </div>

                {/* Service Content */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-1">{service.title}</h3>
                      {service.category && (
                        <p className="text-sm text-gray-600">{service.category.name}</p>
                      )}
                    </div>
                    <p className="text-xl font-bold text-accent">₦{service.price.toLocaleString()}</p>
                  </div>

                  <p className="text-sm text-gray-700 mb-4 line-clamp-2">
                    {service.description || "No description"}
                  </p>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-sm text-gray-600 mb-4 pb-4 border-b border-gray-200">
                    <div className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      <span>{service.views} views</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Package className="w-4 h-4" />
                      <span>{service.bookings} bookings</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Link
                      href={`/services/edit/${service.id}`}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:opacity-90 transition"
                    >
                      <Edit className="w-4 h-4" />
                      edit
                    </Link>
                    <button
                      onClick={() => toggleServiceStatus(service.id)}
                      className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:border-accent transition"
                    >
                      {service.is_active ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setSelectedService(service);
                        setShowDeleteModal(true);
                      }}
                      className="flex items-center justify-center gap-2 px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && selectedService && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl p-8 max-w-md w-full"
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="w-8 h-8 text-red-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2">delete service?</h2>
                <p className="text-gray-600">
                  are you sure you want to delete "{selectedService.title}"? this action cannot be undone.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setSelectedService(null);
                  }}
                  className="flex-1 px-6 py-3 border border-gray-200 rounded-lg hover:border-accent transition"
                >
                  cancel
                </button>
                <button
                  onClick={deleteService}
                  className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                >
                  delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}