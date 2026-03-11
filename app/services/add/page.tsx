"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Upload, X, Plus, Loader2, Image as ImageIcon, AlertCircle } from "lucide-react";
import { uploadServiceImages } from "@/lib/supabase/storage";

interface Category {
  id: string;
  name: string;
  slug: string;
}

export default function AddServicePage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category_id: "",
    price: "",
    price_unit: "fixed",
    service_location: "",
    delivery_type: "in-person",
    available_days: [] as string[],
  });

  const priceUnits = ["fixed", "per hour", "per day", "per session"];
  const deliveryTypes = ["in-person", "online", "both"];
  const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  useEffect(() => {
    checkAuth();
    loadCategories();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login?redirect=/services/add");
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

  const loadCategories = async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug")
      .order("name");

    if (!error && data) {
      setCategories(data);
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

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      
      if (images.length + newFiles.length > 5) {
        setError("Maximum 5 images allowed");
        return;
      }

      const validFiles = newFiles.filter((file) => {
        if (!file.type.startsWith("image/")) {
          setError("Only image files are allowed");
          return false;
        }
        if (file.size > 5 * 1024 * 1024) {
          setError("Image size must be less than 5MB");
          return false;
        }
        return true;
      });

      setImages((prev) => [...prev, ...validFiles]);

      validFiles.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreviews((prev) => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      if (!formData.title || !formData.description || !formData.price || !formData.category_id) {
        throw new Error("Please fill in all required fields");
      }

      if (images.length === 0) {
        throw new Error("Please add at least one image");
      }

      const uploadResults = await uploadServiceImages(images);
      const uploadedUrls = uploadResults.filter((r) => !r.error).map((r) => r.url);

      if (uploadedUrls.length === 0) {
        throw new Error("Failed to upload images");
      }

      const { error: insertError } = await supabase.from("services").insert({
        provider_id: user.id,
        title: formData.title,
        description: formData.description,
        category_id: formData.category_id,
        price: parseFloat(formData.price),
        price_unit: formData.price_unit,
        service_location: formData.service_location,
        delivery_type: formData.delivery_type,
        available_days: formData.available_days,
        images: uploadedUrls,
        is_active: true,
      });

      if (insertError) throw insertError;

      router.push("/services/manage");
    } catch (error: any) {
      console.error("Error creating service:", error);
      setError(error.message || "Failed to create service");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-24 pb-12">
      <div className="max-w-4xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold lowercase mb-2">
            add new <span className="text-accent">service</span>
          </h1>
          <p className="text-gray-600 lowercase">showcase what you offer to potential customers</p>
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
            {/* Service Images */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">service images *</label>
              <p className="text-xs text-gray-500 mb-3 lowercase">
                add up to 5 high-quality images of your work
              </p>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                {imagePreviews.map((preview, index) => (
                  <div key={index} className="relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200">
                    <img src={preview} alt={`Preview ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}

                {images.length < 5 && (
                  <label className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-accent transition">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                    <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                    <span className="text-xs text-gray-500 lowercase">add image</span>
                  </label>
                )}
              </div>
            </div>

            {/* Service Title */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">service title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="e.g., Premium Haircut & Styling"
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
                placeholder="Describe what this service includes..."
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
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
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
                  placeholder="5000"
                  min="0"
                  step="100"
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:border-accent"
                  required
                />
              </div>
            </div>

            {/* Price Unit & Delivery Type */}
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
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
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
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Service Location */}
            <div>
              <label className="block text-sm font-medium mb-2 lowercase">service location</label>
              <input
                type="text"
                name="service_location"
                value={formData.service_location}
                onChange={handleInputChange}
                placeholder="e.g., Yaba, Lagos"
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

            {/* Submit Button */}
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
                disabled={loading}
                className="flex-1 px-6 py-3 bg-accent text-white rounded-lg hover:bg-accent/90 transition disabled:opacity-50 lowercase flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    creating...
                  </>
                ) : (
                  <>
                    <Plus size={20} />
                    create service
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