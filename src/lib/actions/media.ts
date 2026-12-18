"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  createSupabaseSignedViewUrls,
  deleteSupabaseStorageObject,
} from "@/lib/storage/supabase-storage";
import type { ActionResult } from "@/types/common";
import type { MediaFile } from "@/types/database";

export async function resolveMediaUrls(files: MediaFile[]): Promise<MediaFile[]> {
  if (!files.length) return [];
  const { supabase } = await requireAuthenticatedUser();
  const signedMap = await createSupabaseSignedViewUrls(
    supabase,
    files.map((f) => f.r2_key),
    900
  );

  return files.map((file) => {
    const signedUrl = signedMap.get(file.r2_key);
    return signedUrl ? { ...file, url: signedUrl } : file;
  });
}

export async function deleteMediaAction(mediaId: string): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();

    const { data: file, error: fetchError } = await supabase
      .from("media_files")
      .select("id, r2_key")
      .eq("id", mediaId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !file) {
      return { success: false, error: "File not found." };
    }

    try {
      await deleteSupabaseStorageObject(supabase, file.r2_key);
    } catch (err) {
      console.warn("Supabase Storage deletion warning:", err);
    }

    const { error: deleteError } = await supabase
      .from("media_files")
      .delete()
      .eq("id", mediaId)
      .eq("user_id", user.id);

    if (deleteError) {
      return { success: false, error: deleteError.message };
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/media");
    revalidatePath("/");

    return {
      success: true,
      data: { id: mediaId },
      message: "File deleted from Supabase Storage and database.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete file.",
    };
  }
}

export async function toggleMediaPublicAction(
  mediaId: string,
  isPublic: boolean
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("media_files")
      .update({ is_public: isPublic })
      .eq("id", mediaId)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/media");
    revalidatePath("/");
    return { success: true, data: { id: mediaId } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update visibility.",
    };
  }
}

export async function resolveEmbeddedMediaUrlsAction(
  mediaIds: string[]
): Promise<Record<string, string>> {
  const uniqueIds = Array.from(new Set(mediaIds.filter(Boolean)));
  if (uniqueIds.length === 0) return {};

  const { supabase, user } = await requireAuthenticatedUser();
  const { data } = await supabase
    .from("media_files")
    .select("id, r2_key")
    .in("id", uniqueIds)
    .eq("user_id", user.id);

  const rows = data ?? [];
  const signedMap = await createSupabaseSignedViewUrls(
    supabase,
    rows.map((r) => r.r2_key),
    900
  );

  const urlMap: Record<string, string> = {};
  for (const row of rows) {
    const signed = signedMap.get(row.r2_key);
    if (signed) urlMap[row.id] = signed;
  }

  return urlMap;
}

export async function listExistingMediaAction(options?: {
  q?: string;
  folder?: string;
  imagesOnly?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<{
  items: MediaFile[];
  totalCount: number;
  page: number;
  totalPages: number;
}> {
  const { supabase, user } = await requireAuthenticatedUser();
  const pageSize = Math.min(48, Math.max(4, options?.pageSize ?? 12));
  const page = Math.max(1, options?.page ?? 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("media_files")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (options?.imagesOnly !== false) {
    query = query.like("mime_type", "image/%");
  }
  if (options?.folder && options.folder !== "all") {
    query = query.eq("folder", options.folder);
  }
  if (options?.q && options.q.trim()) {
    const term = options.q.trim().replace(/,/g, "");
    query = query.ilike("file_name", `%${term}%`);
  }

  const { data, count, error } = await query;
  if (error) {
    throw new Error(`Failed to list media library: ${error.message}`);
  }

  const items = await resolveMediaUrls((data ?? []) as MediaFile[]);
  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return { items, totalCount, page, totalPages };
}
