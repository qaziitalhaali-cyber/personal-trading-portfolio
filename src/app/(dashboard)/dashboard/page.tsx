import Link from "next/link";
import {
  BookOpen,
  Compass,
  NotebookPen,
  KeyRound,
  Plus,
  TrendingUp,
} from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { getStorageUsageFromDb } from "@/lib/storage/supabase-storage";
import { calculateJournalPerformance } from "@/lib/analytics";
import { StorageUsageCard } from "@/components/dashboard/storage-usage-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Trade } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const { supabase, user } = await requireAuthenticatedUser();

  const [
    storageUsage,
    tradesRes,
    strategiesCountRes,
    notesCountRes,
    vaultCountRes,
  ] = await Promise.all([
    getStorageUsageFromDb(supabase, user.id),
    supabase
      .from("trades")
      .select("id, symbol, direction, result, trade_date, created_at, pnl_percent, pnl_amount, r_multiple")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("strategies")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("learning_notes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("passwords")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  const trades = (tradesRes.data ?? []) as Trade[];
  const stats = calculateJournalPerformance(trades);

  const statCards = [
    {
      label: "Total Trades",
      value: String(stats.totalTrades),
      sub: `${stats.wins}W / ${stats.losses}L / ${stats.breakeven}BE`,
      icon: BookOpen,
    },
    {
      label: "Win Rate",
      value: `${stats.winRate.toFixed(1)}%`,
      sub: `Avg R: ${stats.avgRMultiple >= 0 ? "+" : ""}${stats.avgRMultiple.toFixed(2)}R`,
      icon: TrendingUp,
    },
    {
      label: "Strategies",
      value: String(strategiesCountRes.count ?? 0),
      sub: "Playbooks documented",
      icon: Compass,
    },
    {
      label: "Learning Notes",
      value: String(notesCountRes.count ?? 0),
      sub: `${vaultCountRes.count ?? 0} vault credentials stored`,
      icon: NotebookPen,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard Overview</h1>
          <p className="text-sm text-muted-foreground">
            Monitor your journal performance, Supabase 1 GB storage quota, and latest trades.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <Link href="/dashboard/journal/new">
              <Plus className="h-4 w-4" /> Log New Trade
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/vault">
              <KeyRound className="h-4 w-4" /> Vault
            </Link>
          </Button>
        </div>
      </div>

      {/* Real-Time Supabase 1 GB Storage Meter */}
      <StorageUsageCard usage={storageUsage} />

      {/* Quick KPI Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">{item.value}</div>
                <p className="mt-1 text-xs text-muted-foreground">{item.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Trades Only (5 newest) */}
      <RecentActivity recentTrades={trades.slice(0, 5)} />
    </div>
  );
}
