import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { getStorageUsageFromDb } from "@/lib/storage/supabase-storage";
import { resolveMediaUrls } from "@/lib/actions/media";
import { StorageUsageCard } from "@/components/dashboard/storage-usage-card";
import { MediaGallery } from "@/components/media/media-gallery";
import type { MediaFile } from "@/types/database";

export const dynamic = "force-dynamic";

const ALLOWED_PAGE_SIZES = [12, 24, 48, 96];

export default async function MediaManagerPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    folder?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const requestedSize = Number(params.pageSize);
  const pageSize = ALLOWED_PAGE_SIZES.includes(requestedSize) ? requestedSize : 12;
  const page = Math.max(1, Number(params.page) || 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { supabase, user } = await requireAuthenticatedUser();

  let query = supabase
    .from("media_files")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.folder && params.folder !== "all") {
    query = query.eq("folder", params.folder);
  }
  if (params.q && params.q.trim()) {
    const term = params.q.trim().replace(/,/g, "");
    query = query.ilike("file_name", `%${term}%`);
  }

  const [usage, mediaRes] = await Promise.all([
    getStorageUsageFromDb(supabase, user.id),
    query,
  ]);

  const filesWithUrls = await resolveMediaUrls((mediaRes.data ?? []) as MediaFile[]);
  const totalCount = mediaRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-5rem)] min-h-[480px]">
      <div className="shrink-0">
        <StorageUsageCard usage={usage} />
      </div>

      <MediaGallery
        initialFiles={filesWithUrls}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        totalPages={totalPages}
      />
    </div>
  );
}
