"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Upload, X, Plus, Loader2, CheckCircle } from "lucide-react";

export default function AddPlug() {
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
  
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const router = useRouter();
  const supabase = createClient();

  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const deliveryTypes = [
    { value: "on-site", label: "On-site (I come to client)" },
    { value: "remote", label: "Remote/Online" },
    { value: "shop", label: "At my location" },
    { value: "flexible", label: "Flexible" }
  ];

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    const { data } = await supabase.from("categories").select("*").order("name");
    if (data) setCategories(data);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + images.length > 6) {
      alert("Maximum 6 images allowed");
      return;
    }

    setImages(prev => [...prev, ...files]);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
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

  const uploadImages = async (serviceId: string) => {
    if (images.length === 0) return [];

    const uploadedUrls: string[] = [];

    for (const image of images) {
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
    setLoading(true);
    setSuccess(false);

    try {
      console.log("🚀 Starting service creation...");

      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error("❌ User error:", userError);
        alert("Please login first.");
        router.push("/login");
        return;
      }

      console.log("✅ User authenticated:", user.id);

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) {
        console.error("❌ Profile error:", profileError);
      }

      console.log("✅ Profile found:", profile?.id);

      const servicePayload = {
        provider_id: user.id,
        title: formData.title,
        category_id: formData.category_id,
        description: formData.description,
        price: parseFloat(formData.price),
        price_unit: formData.price_unit,
        service_location: formData.service_location,
        delivery_type: formData.delivery_type,
        available_days: formData.available_days,
        is_active: true,
        views_count: 0,
        bookings_count: 0,
      };

      console.log("📦 Service payload:", servicePayload);

      const { data: service, error: serviceError } = await supabase
        .from("services")
        .insert(servicePayload)
        .select()
        .single();

      if (serviceError) {
        console.error("❌ Service creation error:", serviceError);
        throw new Error(`Failed to create service: ${serviceError.message}`);
      }

      console.log("✅ Service created:", service.id);

      if (images.length > 0) {
        setUploadingImages(true);
        console.log(`📸 Uploading ${images.length} images...`);
        
        const imageUrls = await uploadImages(service.id);
        console.log("✅ Images uploaded:", imageUrls.length);
        
        if (imageUrls.length > 0) {
          const { error: updateError } = await supabase
            .from("services")
            .update({ images: imageUrls })
            .eq("id", service.id);

          if (updateError) {
            console.error("⚠️ Image update error:", updateError);
          } else {
            console.log("✅ Service updated with images");
          }
        }
      }

      console.log("🎉 Service creation complete!");
      setSuccess(true);
      
      setTimeout(() => {
        router.push("/provider/services");
      }, 2000);

    } catch (error: any) {
      console.error("❌ Error:", error);
      alert(error.message || "Error creating service");
    } finally {
      setLoading(false);
      setUploadingImages(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50 flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-card p-12 text-center max-w-md"
        >
          <CheckCircle size={64} className="text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2 lowercase">service created!</h2>
          <p className="text-gray-600 lowercase">redirecting to your services...</p>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8"
        >
          <h1 className="text-4xl font-bold hero-title lowercase mb-2">
            become a plug<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 mb-8 lowercase">
            create your service listing and start earning
          </p>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                service title *
              </label>
              <input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Professional Photography Session"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
                required
              />
            </div>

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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your service in detail..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white min-h-[140px]"
                required
              />
            </div>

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
                  placeholder="10000"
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
                  <option value="per item">per item</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                  service location *
                </label>
                <input
                  value={formData.service_location}
                  onChange={(e) => setFormData({ ...formData, service_location: e.target.value })}
                  placeholder="e.g., Lagos, Ikeja"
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3 lowercase">
                service images (max 6)
              </label>
              
              <div className="grid grid-cols-3 md:grid-cols-6 gap-4 mb-4">
                {imagePreviews.map((preview, index) => (
                  <div key={index} className="relative aspect-square rounded-xl overflow-hidden border-2 border-gray-200">
                    <img src={preview} alt={`Preview ${index + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                
                {images.length < 6 && (
                  <label className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-accent transition">
                    <Upload size={24} className="text-gray-400 mb-1" />
                    <span className="text-xs text-gray-500 lowercase">add photo</span>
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
              <p className="text-xs text-gray-500 lowercase">
                add high-quality images of your work (jpg, png up to 5mb each)
              </p>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading || uploadingImages}
              className="w-full bg-accent text-white py-4 rounded-xl hover:bg-accent/90 transition font-semibold disabled:opacity-50 flex items-center justify-center gap-2 lowercase"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  {uploadingImages ? "uploading images..." : "creating service..."}
                </>
              ) : (
                "create service"
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </main>
  );
}