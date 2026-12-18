import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { TradeFilters } from "@/components/journal/trade-filters";
import { TradeTable } from "@/components/journal/trade-table";
import { Button } from "@/components/ui/button";
import type { Strategy, Trade } from "@/types/database";

export const dynamic = "force-dynamic";

const ALLOWED_PAGE_SIZES = [10, 15, 25, 50, 100];

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    result?: string;
    direction?: string;
    strategy?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const params = await searchParams;
  const requestedSize = Number(params.pageSize);
  const pageSize = ALLOWED_PAGE_SIZES.includes(requestedSize) ? requestedSize : 15;
  const page = Math.max(1, Number(params.page) || 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { supabase, user } = await requireAuthenticatedUser();

  let query = supabase
    .from("trades")
    .select(
      "id, user_id, strategy_id, technique_id, trade_date, exit_date, symbol, market_type, direction, entry_price, exit_price, stop_loss, take_profit, position_size, risk_amount, risk_percent, result, pnl_amount, pnl_percent, r_multiple, fees, session, emotions, psychology_rating, what_went_well, what_to_improve, notes, include_in_public_stats, created_at, updated_at, strategy:strategies(id, title)",
      { count: "exact" }
    )
    .eq("user_id", user.id)
    .order("trade_date", { ascending: false })
    .range(from, to);

  if (params.result && params.result !== "all") {
    query = query.eq("result", params.result);
  }
  if (params.direction && params.direction !== "all") {
    query = query.eq("direction", params.direction);
  }
  if (params.strategy && params.strategy !== "all") {
    query = query.eq("strategy_id", params.strategy);
  }
  if (params.q && params.q.trim()) {
    const term = params.q.trim().replace(/,/g, "");
    query = query.or(`symbol.ilike.%${term}%,notes.ilike.%${term}%,emotions.ilike.%${term}%`);
  }

  const [tradesRes, strategiesRes] = await Promise.all([
    query,
    supabase
      .from("strategies")
      .select("id, title")
      .eq("user_id", user.id)
      .order("title", { ascending: true }),
  ]);

  const trades = (tradesRes.data ?? []) as unknown as Trade[];
  const totalCount = tradesRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-5rem)] min-h-[460px]">
      <div className="shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trading Journal</h1>
          <p className="text-sm text-muted-foreground">
            Log executions, filter &amp; search server-side, and export PDF tear-sheets.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/dashboard/journal/new">
            <Plus className="h-4 w-4" /> Log Trade
          </Link>
        </Button>
      </div>

      <div className="shrink-0">
        <TradeFilters strategies={(strategiesRes.data ?? []) as Pick<Strategy, "id" | "title">[]} />
      </div>

      <TradeTable
        trades={trades}
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        totalCount={totalCount}
      />
    </div>
  );
}
