"use client";

import { useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { MediaFile, MediaFolder } from "@/types/database";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
  SUPABASE_STORAGE_BUCKET,
} from "@/lib/constants";

interface UploadOptions {
  folder: MediaFolder;
  isPublic?: boolean;
  altText?: string;
}

export function useMediaUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = useCallback(
    async (file: File, options: UploadOptions): Promise<MediaFile | null> => {
      setError(null);
      setProgress(0);

      if (
        !ALLOWED_UPLOAD_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
        )
      ) {
        const msg = "Unsupported file type. Allowed: PNG, JPEG, WEBP, GIF, PDF.";
        setError(msg);
        return null;
      }

      if (file.size > MAX_UPLOAD_SIZE_BYTES) {
        const msg = `File exceeds the ${MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)} MB limit.`;
        setError(msg);
        return null;
      }

      setIsUploading(true);
      try {
        // Step 1: Request signed upload URL & token (server validates auth + 1 GB quota)
        setProgress(15);
        const presignRes = await fetch("/api/media/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
            folder: options.folder,
          }),
        });

        const presignData = await presignRes.json();
        if (!presignRes.ok) {
          throw new Error(presignData.error || "Failed to generate upload URL.");
        }

        // Step 2: Upload directly from browser to Supabase Storage using signed upload token
        setProgress(45);
        const supabase = createClient();
        const { error: uploadError } = await supabase.storage
          .from(SUPABASE_STORAGE_BUCKET)
          .uploadToSignedUrl(presignData.path, presignData.token, file, {
            contentType: file.type,
          });

        if (uploadError) {
          throw new Error(
            uploadError.message || "Direct upload to Supabase Storage failed."
          );
        }

        // Step 3: Confirm uploaded object & persist metadata in media_files
        setProgress(80);
        const confirmRes = await fetch("/api/media/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            storagePath: presignData.path,
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
            folder: options.folder,
            isPublic: options.isPublic ?? false,
            altText: options.altText ?? "",
          }),
        });

        const confirmData = await confirmRes.json();
        if (!confirmRes.ok) {
          throw new Error(confirmData.error || "Failed to save uploaded media metadata.");
        }

        setProgress(100);
        return confirmData.media as MediaFile;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Upload failed.";
        setError(message);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  return { uploadFile, isUploading, progress, error, resetError: () => setError(null) };
}
