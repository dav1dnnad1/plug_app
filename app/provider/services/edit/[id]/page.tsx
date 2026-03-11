"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Upload, X, Loader2 } from "lucide-react";
import Link from "next/link";

export default function EditServicePage({ params }: { params: { id: string } }) {
  const [service, setService] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    category_id: "",
    description: "",
    price: "",
    price_unit: "per session",
    service_location: "",
    delivery_type: "on-site",
    available_days: [] as string[],
  });
  const [images, setImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const supabase = createClient();
  const router = useRouter();
  const serviceId = params.id;

  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const deliveryTypes = [
    { value: "on-site", label: "On-site (I come to client)" },
    { value: "remote", label: "Remote/Online" },
    { value: "shop", label: "At my location" },
    { value: "flexible", label: "Flexible" }
  ];

  useEffect(() => {
    loadData();
  }, [serviceId]);

  const loadData = async () => {
    try {
      // Load categories
      const { data: categoriesData } = await supabase
        .from("categories")
        .select("*")
        .order("name");
      setCategories(categoriesData || []);

      // Load service
      const { data: serviceData, error } = await supabase
        .from("services")
        .select("*")
        .eq("id", serviceId)
        .single();

      if (error) throw error;

      setService(serviceData);
      setFormData({
        title: serviceData.title || "",
        category_id: serviceData.category_id || "",
        description: serviceData.description || "",
        price: serviceData.price?.toString() || "",
        price_unit: serviceData.price_unit || "per session",
        service_location: serviceData.service_location || "",
        delivery_type: serviceData.delivery_type || "on-site",
        available_days: serviceData.available_days || [],
      });
      setImages(serviceData.images || []);
    } catch (error) {
      console.error("Error loading service:", error);
      alert("Failed to load service");
      router.push("/provider/services");
    } finally {
      setLoading(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + images.length + newImages.length > 6) {
      alert("Maximum 6 images allowed");
      return;
    }

    setNewImages(prev => [...prev, ...files]);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeExistingImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const removeNewImage = (index: number) => {
    setNewImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const toggleDay = (day: string) => {
    setFormData(prev => ({
      ...prev,
      available_days: prev.available_days.includes(day)
        ? prev.available_days.filter(d => d !== day)
        : [...prev.available_days, day]
    }));
  };

  const uploadNewImages = async () => {
    if (newImages.length === 0) return [];

    const uploadedUrls: string[] = [];

    for (const image of newImages) {
      const fileExt = image.name.split('.').pop();
      const fileName = `${serviceId}/${Math.random()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('service-images')
        .upload(fileName, image);

      if (error) {
        console.error("Upload error:", error);
        continue;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('service-images')
        .getPublicUrl(fileName);

      uploadedUrls.push(publicUrl);
    }

    return uploadedUrls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Upload new images
      const newImageUrls = await uploadNewImages();
      const allImages = [...images, ...newImageUrls];

      // Update service
      const { error } = await supabase
        .from("services")
        .update({
          title: formData.title,
          category_id: formData.category_id,
          description: formData.description,
          price: parseFloat(formData.price),
          price_unit: formData.price_unit,
          service_location: formData.service_location,
          delivery_type: formData.delivery_type,
          available_days: formData.available_days,
          images: allImages,
          updated_at: new Date().toISOString(),
        })
        .eq("id", serviceId);

      if (error) throw error;

      alert("Service updated successfully!");
      router.push("/provider/services");
    } catch (error: any) {
      console.error("Error updating service:", error);
      alert(error.message || "Failed to update service");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 pt-24">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading service...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-28 pb-12">
      <div className="max-w-4xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-8 border border-gray-200"
        >
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Link
              href="/provider/services"
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="text-3xl font-bold hero-title lowercase">
                edit service<span className="text-accent">.</span>
              </h1>
              <p className="text-gray-600 lowercase">update your service details</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                service title *
              </label>
              <input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                required
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                category *
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                required
              >
                <option value="">select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white min-h-[140px]"
                required
              />
            </div>

            {/* Price & Unit */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  price (₦) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  price unit
                </label>
                <select
                  value={formData.price_unit}
                  onChange={(e) => setFormData({ ...formData, price_unit: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                >
                  <option value="per session">per session</option>
                  <option value="per hour">per hour</option>
                  <option value="per day">per day</option>
                  <option value="per project">per project</option>
                </select>
              </div>
            </div>

            {/* Location & Delivery */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  service location *
                </label>
                <input
                  value={formData.service_location}
                  onChange={(e) => setFormData({ ...formData, service_location: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  delivery type
                </label>
                <select
                  value={formData.delivery_type}
                  onChange={(e) => setFormData({ ...formData, delivery_type: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                >
                  {deliveryTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Available Days */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3 lowercase">
                available days
              </label>
              <div className="flex flex-wrap gap-2">
                {daysOfWeek.map(day => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      formData.available_days.includes(day)
                        ? "bg-accent text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>

            {/* Images */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3 lowercase">
                service images
              </label>
              
              {/* Existing Images */}
              {images.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-gray-500 mb-2 lowercase">current images</p>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                    {images.map((url, index) => (
                      <div key={index} className="relative aspect-square rounded-xl overflow-hidden border-2 border-gray-200">
                        <img src={url} alt={`Image ${index + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeExistingImage(index)}
                          className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* New Images */}
              <div className="grid grid-cols-3 md:grid-cols-6 gap-4 mb-4">
                {imagePreviews.map((preview, index) => (
                  <div key={index} className="relative aspect-square rounded-xl overflow-hidden border-2 border-gray-200">
                    <img src={preview} alt={`New ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                
                {(images.length + newImages.length < 6) && (
                  <label className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-accent transition">
                    <Upload size={24} className="text-gray-400 mb-1" />
                    <span className="text-xs text-gray-500 lowercase">add</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <Link
                href="/provider/services"
                className="flex-1 px-6 py-3 border border-gray-200 rounded-xl hover:border-accent transition text-center font-medium lowercase"
              >
                cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-6 py-3 bg-accent text-white rounded-xl hover:bg-accent/90 transition font-semibold disabled:opacity-50 flex items-center justify-center gap-2 lowercase"
              >
                {saving ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    saving...
                  </>
                ) : (
                  "save changes"
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}