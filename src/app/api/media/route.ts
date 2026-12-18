import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { createSupabaseSignedViewUrls } from "@/lib/storage/supabase-storage";
import type { MediaFile } from "@/types/database";

export const dynamic = "force-dynamic";

/**
 * Global Media Library endpoint used by MediaPickerDialog across Strategies,
 * Techniques, Notes, Learning Phases, and Trading Journal.
 * Always reads from the same media_files table displayed in /dashboard/media.
 */
export async function GET(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { searchParams } = new URL(request.url);

    const q = searchParams.get("q")?.trim() ?? "";
    const folder = searchParams.get("folder") ?? "all";
    const imagesOnly = searchParams.get("imagesOnly") !== "false";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const pageSize = Math.min(48, Math.max(4, Number(searchParams.get("pageSize")) || 12));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from("media_files")
      .select("*", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (imagesOnly) {
      query = query.or(
        "mime_type.ilike.image/%,file_name.ilike.%.png,file_name.ilike.%.jpg,file_name.ilike.%.jpeg,file_name.ilike.%.webp,file_name.ilike.%.gif"
      );
    }
    if (folder && folder !== "all") {
      query = query.eq("folder", folder);
    }
    if (q) {
      const safeTerm = q.replace(/,/g, "");
      query = query.ilike("file_name", `%${safeTerm}%`);
    }

    const { data, count, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = (data ?? []) as MediaFile[];
    const signedMap = await createSupabaseSignedViewUrls(
      supabase,
      rows.map((r) => r.r2_key),
      900
    );

    const items = rows.map((row) => ({
      ...row,
      url: signedMap.get(row.r2_key),
    }));

    const totalCount = count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    return NextResponse.json({
      items,
      totalCount,
      page,
      pageSize,
      totalPages,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load media library.";
    const status = message.startsWith("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
