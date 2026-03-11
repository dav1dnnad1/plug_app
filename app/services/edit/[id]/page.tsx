"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import { X, Loader2, Save, AlertCircle, ImageIcon } from "lucide-react";
import { uploadServiceImages, deleteFile } from "@/lib/supabase/storage";

interface Category {
  id: string;
  name: string;
}

export default function EditServicePage() {
  const router = useRouter();
  const params = useParams();
  const supabase = createClient();
  const serviceId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newImagePreviews, setNewImagePreviews] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category_id: "",
    price: "",
    price_unit: "fixed",
    service_location: "",
    delivery_type: "in-person",
    available_days: [] as string[],
    is_active: true,
  });

  const priceUnits = ["fixed", "per hour", "per day", "per session"];
  const deliveryTypes = ["in-person", "online", "both"];
  const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  useEffect(() => {
    loadCategories();
    loadService();
  }, [serviceId]);

  const loadCategories = async () => {
    const { data } = await supabase
      .from("categories")
      .select("id, name")
      .order("name");

    if (data) setCategories(data);
  };

  const loadService = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("id", serviceId)
        .eq("provider_id", user.id)
        .single();

      if (error) throw error;

      if (!data) {
        router.push("/services/manage");
        return;
      }

      setFormData({
        title: data.title,
        description: data.description || "",
        category_id: data.category_id || "",
        price: data.price.toString(),
        price_unit: data.price_unit || "fixed",
        service_location: data.service_location || "",
        delivery_type: data.delivery_type || "in-person",
        available_days: data.available_days || [],
        is_active: data.is_active,
      });

      setExistingImages(data.images || []);
    } catch (error) {
      console.error("Error loading service:", error);
      setError("Failed to load service");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDayToggle = (day: string) => {
    setFormData((prev) => ({
      ...prev,
      available_days: prev.available_days.includes(day)
        ? prev.available_days.filter((d) => d !== day)
        : [...prev.available_days, day],
    }));
  };

  const removeExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleNewImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      
      if (existingImages.length + newImages.length + files.length > 5) {
        setError("Maximum 5 images allowed");
        return;
      }

      setNewImages((prev) => [...prev, ...files]);

      files.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setNewImagePreviews((prev) => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeNewImage = (index: number) => {
    setNewImages((prev) => prev.filter((_, i) => i !== index));
    setNewImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      // Validate
      if (existingImages.length + newImages.length === 0) {
        throw new Error("Please add at least one image");
      }

      // Upload new images
      let uploadedUrls: string[] = [];
      if (newImages.length > 0) {
        const results = await uploadServiceImages(newImages);
        uploadedUrls = results.filter((r) => !r.error).map((r) => r.url);
      }

      // Combine existing and new images
      const allImages = [...existingImages, ...uploadedUrls];

      // Update service
      const { error: updateError } = await supabase
        .from("services")
        .update({
          title: formData.title,
          description: formData.description,
          category_id: formData.category_id,
          price: parseFloat(formData.price),
          price_unit: formData.price_unit,
          service_location: formData.service_location,
          delivery_type: formData.delivery_type,
          available_days: formData.available_days,
          images: allImages,
          is_active: formData.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq("id", serviceId);

      if (updateError) throw updateError;

      router.push("/services/manage");
    } catch (error: any) {
      console.error("Error updating service:", error);
      setError(error.message || "Failed to update service");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 lowercase">loading service...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-24 pb-12">
      <div className="max-w-4xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold lowercase mb-2">
            edit <span className="text-accent">service</span>
          </h1>
          <p className="text-gray-600 lowercase">update your service details</p>
        </motion.div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{error}</p>
          </motion.div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-lg p-8 space-y-6">
            {/* Images */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">service images</label>
              
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                {/* Existing Images */}
                {existingImages.map((url, index) => (
                  <div key={`existing-${index}`} className="relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200">
                    <img src={url} alt={`Service ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}

                {/* New Images */}
                {newImagePreviews.map((preview, index) => (
                  <div key={`new-${index}`} className="relative aspect-square rounded-lg overflow-hidden border-2 border-accent">
                    <img src={preview} alt={`New ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition"
                    >
                      <X size={16} />
                    </button>
                    <div className="absolute top-2 left-2 px-2 py-1 bg-accent text-white text-xs rounded-full lowercase">
                      new
                    </div>
                  </div>
                ))}

                {/* Add More Button */}
                {existingImages.length + newImages.length < 5 && (
                  <label className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-accent transition">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleNewImageSelect}
                      className="hidden"
                    />
                    <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-xs text-gray-500 lowercase">add image</span>
                  </label>
                )}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">service title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">description *</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                required
              />
            </div>

            {/* Category & Price */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2 lowercase">category *</label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                  required
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 lowercase">price (₦) *</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  min="0"
                  step="100"
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                  required
                />
              </div>
            </div>

            {/* Price Unit & Delivery */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2 lowercase">price unit</label>
                <select
                  name="price_unit"
                  value={formData.price_unit}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                >
                  {priceUnits.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2 lowercase">delivery type</label>
                <select
                  name="delivery_type"
                  value={formData.delivery_type}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                >
                  {deliveryTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">service location</label>
              <input
                type="text"
                name="service_location"
                value={formData.service_location}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
              />
            </div>

            {/* Available Days */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">available days</label>
              <div className="flex flex-wrap gap-2">
                {weekDays.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDayToggle(day)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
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

            {/* Active Status */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-5 h-5 text-accent focus:ring-accent rounded"
              />
              <label htmlFor="is_active" className="text-sm font-medium lowercase">
                service is active (visible to customers)
              </label>
            </div>

            {/* Buttons */}
            <div className="flex gap-4 pt-6 border-t">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-3 border border-gray-200 rounded-lg hover:border-accent transition lowercase"
              >
                cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition disabled:opacity-50 lowercase flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    saving...
                  </>
                ) : (
                  <>
                    <Save size={20} />
                    save changes
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}