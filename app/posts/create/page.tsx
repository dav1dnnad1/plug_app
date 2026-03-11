"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Upload, X, Image as ImageIcon, Video, Loader2, Plus } from "lucide-react";

export default function CreatePost() {
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<string[]>([]);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [userId, setUserId] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [hasBusinessProfile, setHasBusinessProfile] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      // Check if user has business profile
      const { data: business } = await supabase
        .from("provider_businesses")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!business) {
        setHasBusinessProfile(false);
        return;
      }

      setHasBusinessProfile(true);
      setBusinessId(business.id);
    } catch (error) {
      console.error("Auth check error:", error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const file = files[0];
    const isVideo = file.type.startsWith('video/');
    setMediaType(isVideo ? 'video' : 'image');
    setMediaFiles([file]);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setMediaPreviews([reader.result as string]);
    };
    reader.readAsDataURL(file);
  };

  const removeMedia = () => {
    setMediaFiles([]);
    setMediaPreviews([]);
  };

  const uploadMedia = async () => {
    if (mediaFiles.length === 0) return null;

    setUploading(true);
    const file = mediaFiles[0];
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    try {
      const { data, error } = await supabase.storage
        .from('feed-media')
        .upload(fileName, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('feed-media')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error("Upload error:", error);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId || !businessId) {
      alert("Please complete your business profile first");
      return;
    }

    if (mediaFiles.length === 0) {
      alert("Please upload an image or video");
      return;
    }

    if (!caption.trim()) {
      alert("Please add a caption");
      return;
    }

    setLoading(true);

    try {
      // Upload media
      const mediaUrl = await uploadMedia();
      if (!mediaUrl) {
        throw new Error("Media upload failed");
      }

      // Create post
      const { error } = await supabase
        .from("feed_posts")
        .insert({
          provider_id: userId,
          business_id: businessId,
          caption: caption,
          media_urls: [mediaUrl],
          media_type: mediaType,
          likes_count: 0,
          comments_count: 0,
        });

      if (error) throw error;

      alert("Post created successfully!");
      router.push("/feed");
    } catch (error: any) {
      console.error("Post creation error:", error);
      alert(error.message || "Failed to create post");
    } finally {
      setLoading(false);
    }
  };

  if (!hasBusinessProfile) {
    return (
      <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
        <div className="max-w-2xl mx-auto">
          <div className="glass-card p-12 text-center">
            <h2 className="text-2xl font-bold mb-4 lowercase">complete your setup</h2>
            <p className="text-gray-600 mb-6 lowercase">
              you need to register your business before creating posts
            </p>
            <button
              onClick={() => router.push("/provider/onboarding")}
              className="px-6 py-3 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold lowercase"
            >
              register business
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-28 px-4 pb-12 bg-gray-50">
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8"
        >
          <h1 className="text-4xl font-bold hero-title lowercase mb-2">
            create post<span className="text-accent">.</span>
          </h1>
          <p className="text-gray-600 mb-8 lowercase">
            share your work and attract customers
          </p>

          <div className="space-y-6">
            {/* Media Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3 lowercase">
                photo or video *
              </label>

              {mediaPreviews.length === 0 ? (
                <label className="w-full aspect-square border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-accent transition bg-gray-50">
                  <Upload size={48} className="text-gray-400 mb-3" />
                  <p className="text-gray-600 font-medium lowercase">upload media</p>
                  <p className="text-sm text-gray-500 lowercase mt-1">
                    image or video up to 50mb
                  </p>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-black">
                  {mediaType === 'image' ? (
                    <img
                      src={mediaPreviews[0]}
                      alt="Preview"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <video
                      src={mediaPreviews[0]}
                      controls
                      className="w-full h-full object-contain"
                    />
                  )}
                  <button
                    onClick={removeMedia}
                    className="absolute top-3 right-3 w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition"
                  >
                    <X size={20} />
                  </button>
                </div>
              )}
            </div>

            {/* Caption */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 lowercase">
                caption *
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a caption for your post... Use hashtags to reach more people!"
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent bg-white"
              />
              <p className="text-xs text-gray-500 mt-1 lowercase">
                tip: use hashtags like #haircut #beauty #lagos
              </p>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={loading || uploading}
              className="w-full px-6 py-4 bg-accent text-white rounded-xl hover:opacity-90 transition font-semibold disabled:opacity-50 flex items-center justify-center gap-2 lowercase"
            >
              {loading || uploading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  {uploading ? "uploading media..." : "creating post..."}
                </>
              ) : (
                <>
                  <Plus size={20} />
                  create post
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </main>
  );
}