import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { STORAGE_QUOTA_BYTES, SUPABASE_STORAGE_BUCKET } from "@/lib/constants";
import { sanitizeFileName } from "@/lib/utils";
import type { StorageUsageSummary } from "@/types/common";
import type { MediaFolder } from "@/types/database";

/**
 * Generates a unique storage path and short-lived Supabase signed upload URL.
 */
export async function createSupabaseSignedUploadUrl(
  supabase: SupabaseClient,
  params: {
    userId: string;
    folder: MediaFolder;
    fileName: string;
  }
) {
  const safeName = sanitizeFileName(params.fileName);
  const storagePath = `${params.userId}/${params.folder}/${crypto.randomUUID()}-${safeName}`;

  const { data, error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    throw new Error(
      error?.message ||
        `Failed to create signed upload URL. Ensure the '${SUPABASE_STORAGE_BUCKET}' bucket exists (run 003_supabase_storage_bucket.sql).`
    );
  }

  return {
    signedUrl: data.signedUrl,
    token: data.token,
    path: data.path,
  };
}

/**
 * Generates a short-lived signed read URL for an object in Supabase Storage.
 */
export async function createSupabaseSignedViewUrl(
  supabase: SupabaseClient,
  storagePath: string,
  expiresInSeconds = 900
): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}

/**
 * Generates short-lived signed read URLs for multiple objects in a SINGLE Supabase Storage API call.
 */
export async function createSupabaseSignedViewUrls(
  supabase: SupabaseClient,
  storagePaths: string[],
  expiresInSeconds = 900
): Promise<Map<string, string>> {
  const uniquePaths = Array.from(new Set(storagePaths.filter(Boolean)));
  const urlMap = new Map<string, string>();
  if (uniquePaths.length === 0) return urlMap;

  const { data, error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .createSignedUrls(uniquePaths, expiresInSeconds);

  if (error || !data) {
    return urlMap;
  }

  for (const entry of data) {
    if (entry.path && entry.signedUrl) {
      urlMap.set(entry.path, entry.signedUrl);
    }
  }

  return urlMap;
}

/**
 * Verifies an uploaded object exists in Supabase Storage and reads its metadata size.
 */
export async function inspectSupabaseStorageObject(
  supabase: SupabaseClient,
  storagePath: string
): Promise<{ exists: boolean; sizeBytes: number; mimeType?: string }> {
  const parts = storagePath.split("/");
  const fileName = parts.pop();
  const dirPath = parts.join("/");

  if (!fileName) {
    return { exists: false, sizeBytes: 0 };
  }

  const { data, error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .list(dirPath, { search: fileName, limit: 10 });

  if (error || !data) {
    return { exists: false, sizeBytes: 0 };
  }

  const match = data.find((item) => item.name === fileName);
  if (!match) {
    return { exists: false, sizeBytes: 0 };
  }

  const meta = (match.metadata ?? {}) as { size?: number; mimetype?: string };
  return {
    exists: true,
    sizeBytes: Number(meta.size ?? 0),
    mimeType: meta.mimetype,
  };
}

/**
 * Deletes an object from Supabase Storage.
 */
export async function deleteSupabaseStorageObject(
  supabase: SupabaseClient,
  storagePath: string
): Promise<void> {
  const { error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .remove([storagePath]);

  if (error) {
    throw new Error(`Failed to remove object from Supabase Storage: ${error.message}`);
  }
}

/**
 * Computes real-time storage usage from media_files metadata against the 1 GB Supabase free-tier quota.
 */
export async function getStorageUsageFromDb(
  supabase: SupabaseClient,
  userId: string
): Promise<StorageUsageSummary> {
  const { data, error } = await supabase
    .from("media_files")
    .select("size_bytes")
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to compute storage usage: ${error.message}`);
  }

  const rows = data ?? [];
  const usedBytes = rows.reduce((sum, row) => sum + Number(row.size_bytes ?? 0), 0);
  const usedPercent = Math.min(
    100,
    Number(((usedBytes / STORAGE_QUOTA_BYTES) * 100).toFixed(2))
  );

  return {
    usedBytes,
    quotaBytes: STORAGE_QUOTA_BYTES,
    usedPercent,
    remainingBytes: Math.max(0, STORAGE_QUOTA_BYTES - usedBytes),
    fileCount: rows.length,
  };
}

async function listFolderRecursive(
  supabase: SupabaseClient,
  prefix: string,
  acc: Map<string, number>
) {
  const { data, error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .list(prefix, { limit: 1000 });

  if (error || !data) return;

  for (const item of data) {
    if (!item.name || item.name === ".emptyFolderPlaceholder") continue;
    const fullPath = `${prefix}/${item.name}`;
    // Folders returned by Supabase Storage list() have id === null
    if (item.id === null) {
      await listFolderRecursive(supabase, fullPath, acc);
    } else {
      const meta = (item.metadata ?? {}) as { size?: number };
      acc.set(fullPath, Number(meta.size ?? 0));
    }
  }
}

/**
 * Reconciles live Supabase Storage objects under {userId}/ against public.media_files rows.
 */
export async function syncStorageWithSupabase(supabase: SupabaseClient, userId: string) {
  const liveObjects = new Map<string, number>();
  await listFolderRecursive(supabase, userId, liveObjects);

  const { data: dbFiles, error } = await supabase
    .from("media_files")
    .select("id, r2_key, size_bytes")
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to read media_files: ${error.message}`);
  }

  const staleIds: string[] = [];
  const dbKeySet = new Set<string>();

  for (const row of dbFiles ?? []) {
    dbKeySet.add(row.r2_key);
    const liveSize = liveObjects.get(row.r2_key);
    if (liveSize === undefined) {
      staleIds.push(row.id);
    } else if (liveSize > 0 && liveSize !== Number(row.size_bytes)) {
      await supabase
        .from("media_files")
        .update({ size_bytes: liveSize })
        .eq("id", row.id)
        .eq("user_id", userId);
    }
  }

  if (staleIds.length > 0) {
    await supabase.from("media_files").delete().in("id", staleIds).eq("user_id", userId);
  }

  const orphanKeys = Array.from(liveObjects.keys()).filter((k) => !dbKeySet.has(k));
  const liveTotalBytes = Array.from(liveObjects.values()).reduce((a, b) => a + b, 0);

  return {
    liveObjectCount: liveObjects.size,
    liveTotalBytes,
    removedStaleDbRows: staleIds.length,
    orphanKeys,
  };
}
