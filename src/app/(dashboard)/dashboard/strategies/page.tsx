import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { StrategyList } from "@/components/strategies/strategy-list";
import type { Strategy } from "@/types/database";

export const dynamic = "force-dynamic";

const ALLOWED_PAGE_SIZES = [10, 15, 25, 50, 100];

export default async function StrategiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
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

  let query = supabase
    .from("strategies")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.q && params.q.trim()) {
    const term = params.q.trim().replace(/,/g, "");
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const { data, count } = await query;
  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <StrategyList
      strategies={(data ?? []) as Strategy[]}
      page={page}
      pageSize={pageSize}
      totalCount={totalCount}
      totalPages={totalPages}
    />
  );
}
