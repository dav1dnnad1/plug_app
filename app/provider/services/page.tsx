"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Edit, Trash2, Eye, Calendar, DollarSign } from "lucide-react";
import Link from "next/link";

interface Service {
  id: string;
  title: string;
  description: string;
  price: number;
  price_unit: string;
  is_active: boolean;
  views_count: number;
  bookings_count: number;
  images: string[];
  category: string;
  created_at: string;
}

export default function ManageServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    loadServices();
  }, []);

  const loadServices = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      router.push("/login");
      return;
    }

    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (data) {
      setServices(data as any);
    }

    setLoading(false);
  };

  const toggleServiceStatus = async (serviceId: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from("services")
      .update({ is_active: !currentStatus })
      .eq("id", serviceId);

    if (!error) {
      loadServices();
    }
  };

  const deleteService = async (serviceId: string) => {
    if (!confirm("Are you sure you want to delete this service?")) return;

    const { error } = await supabase
      .from("services")
      .delete()
      .eq("id", serviceId);

    if (!error) {
      loadServices();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 pt-24">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading services...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold hero-title lowercase mb-2">
              my services<span className="text-accent">.</span>
            </h1>
            <p className="text-gray-600 lowercase">
              manage your service listings
            </p>
          </div>
          <Link
            href="/add-plug"
            className="px-6 py-3 bg-accent text-white rounded-full hover:bg-accent/90 transition flex items-center gap-2 font-medium lowercase"
          >
            <Plus size={20} />
            add service
          </Link>
        </div>

        {/* Services Grid */}
        {services.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service, index) => (
              <motion.div
                key={service.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition"
              >
                {/* Service Image */}
                <div className="relative h-48 bg-gradient-to-br from-accent/10 to-indigo-100">
                  {service.images && service.images[0] ? (
                    <img
                      src={service.images[0]}
                      alt={service.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      No image
                    </div>
                  )}
                  
                  {/* Status Badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      service.is_active
                        ? "bg-green-500 text-white"
                        : "bg-gray-500 text-white"
                    }`}>
                      {service.is_active ? "active" : "inactive"}
                    </span>
                  </div>
                </div>

                {/* Service Info */}
                <div className="p-6">
                  <div className="mb-3">
                    <span className="text-xs text-gray-500 lowercase">
                      {service.category || "uncategorized"}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold mb-2 hero-title lowercase line-clamp-2">
                    {service.title}
                  </h3>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2 lowercase">
                    {service.description}
                  </p>

                  {/* Price */}
                  <div className="flex items-center gap-1 mb-4">
                    <DollarSign size={18} className="text-accent" />
                    <span className="font-bold text-xl">
                      ₦{service.price.toLocaleString()}
                    </span>
                    <span className="text-gray-500 text-sm lowercase">
                      {service.price_unit}
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <Eye size={16} />
                      <span>{service.views_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar size={16} />
                      <span>{service.bookings_count || 0} bookings</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Link
                      href={`/provider/services/edit/${service.id}`}
                      className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-center text-sm font-medium lowercase"
                    >
                      edit
                    </Link>
                    <button
                      onClick={() => toggleServiceStatus(service.id, service.is_active)}
                      className="flex-1 px-4 py-2 bg-accent/10 text-accent rounded-lg hover:bg-accent/20 transition text-sm font-medium lowercase"
                    >
                      {service.is_active ? "deactivate" : "activate"}
                    </button>
                    <button
                      onClick={() => deleteService(service.id)}
                      className="px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus size={40} className="text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2 lowercase">no services yet</h3>
            <p className="text-gray-600 mb-6 lowercase">
              create your first service listing to start earning
            </p>
            <Link
              href="/add-plug"
              className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-white rounded-full hover:bg-accent/90 transition font-medium lowercase"
            >
              <Plus size={20} />
              create first service
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}