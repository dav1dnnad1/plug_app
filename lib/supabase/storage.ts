// lib/supabase/storage.ts
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export interface UploadResult {
  url: string;
  path: string;
  error?: string;
}

/**
 * Upload a single file to Supabase Storage
 */
export async function uploadFile(
  file: File,
  bucket: string,
  folder: string = ""
): Promise<UploadResult> {
  try {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = folder ? `${folder}/${fileName}` : fileName;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(filePath);

    return {
      url: publicUrl,
      path: filePath,
    };
  } catch (error: any) {
    console.error("Upload error:", error);
    return {
      url: "",
      path: "",
      error: error.message || "Upload failed",
    };
  }
}

/**
 * Upload multiple files to Supabase Storage
 */
export async function uploadMultipleFiles(
  files: File[],
  bucket: string,
  folder: string = ""
): Promise<UploadResult[]> {
  const uploadPromises = files.map((file) => uploadFile(file, bucket, folder));
  return Promise.all(uploadPromises);
}

/**
 * Delete a file from Supabase Storage
 */
export async function deleteFile(
  bucket: string,
  filePath: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.storage.from(bucket).remove([filePath]);

    if (error) {
      throw error;
    }

    return { success: true };
  } catch (error: any) {
    console.error("Delete error:", error);
    return {
      success: false,
      error: error.message || "Delete failed",
    };
  }
}

/**
 * Compress image before upload
 */
export async function compressImage(
  file: File,
  maxWidth: number = 1200,
  quality: number = 0.8
): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              reject(new Error("Compression failed"));
            }
          },
          file.type,
          quality
        );
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
}

/**
 * Upload service images (with compression)
 */
export async function uploadServiceImages(
  files: File[]
): Promise<UploadResult[]> {
  const compressedFiles = await Promise.all(
    files.map((file) => compressImage(file, 1200, 0.85))
  );
  return uploadMultipleFiles(compressedFiles, "service-images", "services");
}

/**
 * Upload feed media
 */
export async function uploadFeedMedia(file: File): Promise<UploadResult> {
  if (file.type.startsWith("image/")) {
    const compressed = await compressImage(file, 1080, 0.9);
    return uploadFile(compressed, "feed-media", "posts");
  }
  return uploadFile(file, "feed-media", "posts");
}

/**
 * Upload business images
 */
export async function uploadBusinessImage(
  file: File,
  type: "logo" | "cover"
): Promise<UploadResult> {
  const compressed = await compressImage(file, type === "logo" ? 500 : 1920, 0.9);
  return uploadFile(compressed, "business-images", type);
}

/**
 * Upload avatar
 */
export async function uploadAvatar(file: File): Promise<UploadResult> {
  const compressed = await compressImage(file, 400, 0.9);
  return uploadFile(compressed, "avatars", "profiles");
}