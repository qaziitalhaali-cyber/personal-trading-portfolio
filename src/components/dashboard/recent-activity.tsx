import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatPercent } from "@/lib/utils";
import type { Trade } from "@/types/database";

interface RecentActivityProps {
  recentTrades: Trade[];
}

export function RecentActivity({ recentTrades }: RecentActivityProps) {
  const latestFive = recentTrades.slice(0, 5);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Recent Trades</CardTitle>
          <CardDescription>5 newest trades logged in your journal</CardDescription>
        </div>
        <Link
          href="/dashboard/journal"
          prefetch={false}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          All Trades <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {latestFive.length === 0 ? (
          <div className="rounded-sm border border-dashed p-6 text-center text-sm text-muted-foreground">
            No trades logged yet.{" "}
            <Link href="/dashboard/journal/new" className="text-primary underline">
              Log your first trade
            </Link>
            .
          </div>
        ) : (
          <div className="space-y-2">
            {latestFive.map((trade) => (
              <Link
                key={trade.id}
                href={`/dashboard/journal/${trade.id}`}
                prefetch={false}
                className="flex items-center justify-between rounded-sm border p-3 transition-colors hover:bg-accent/60"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-primary/20 bg-primary/10 text-primary">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold">{trade.symbol}</span>
                      <Badge
                        variant={trade.direction === "long" ? "success" : "destructive"}
                        className="text-[10px] uppercase"
                      >
                        {trade.direction}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{formatDate(trade.trade_date)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge
                    variant={
                      trade.result === "win"
                        ? "success"
                        : trade.result === "loss"
                          ? "destructive"
                          : "secondary"
                    }
                    className="uppercase"
                  >
                    {trade.result}
                  </Badge>
                  {trade.pnl_percent !== null && (
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {formatPercent(Number(trade.pnl_percent), true)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
