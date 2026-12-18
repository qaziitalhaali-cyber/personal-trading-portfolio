import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { TechniqueList } from "@/components/techniques/technique-list";
import type { Strategy, Technique } from "@/types/database";

export const dynamic = "force-dynamic";

const ALLOWED_PAGE_SIZES = [10, 15, 25, 50, 100];

export default async function TechniquesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const requestedSize = Number(params.pageSize);
  const pageSize = ALLOWED_PAGE_SIZES.includes(requestedSize) ? requestedSize : 10;
  const page = Math.max(1, Number(params.page) || 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { supabase, user } = await requireAuthenticatedUser();

  let techQuery = supabase
    .from("techniques")
    .select("*, strategy:strategies(id, title)", { count: "exact" })
    .eq("user_id", user.id)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.category && params.category !== "all") {
    techQuery = techQuery.eq("category", params.category);
  }
  if (params.q && params.q.trim()) {
    const term = params.q.trim().replace(/,/g, "");
    techQuery = techQuery.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const [techRes, stratRes] = await Promise.all([
    techQuery,
    supabase.from("strategies").select("id, title").eq("user_id", user.id).order("title"),
  ]);

  const totalCount = techRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <TechniqueList
      techniques={(techRes.data ?? []) as Technique[]}
      strategies={(stratRes.data ?? []) as Pick<Strategy, "id" | "title">[]}
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
      totalPages={totalPages}
    />
  );
}
