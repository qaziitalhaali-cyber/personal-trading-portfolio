import type { LucideIcon } from "lucide-react";
import { Activity, Award, BarChart3, Percent, Scale, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatPercent, formatRMultiple } from "@/lib/utils";
import type { PortfolioSectionConfig, PublicTradingStats } from "@/types/portfolio";

interface PerformanceSectionProps {
  section: PortfolioSectionConfig;
  stats: PublicTradingStats;
}

interface MetricCardItem {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
}

export function PerformanceSection({ section, stats }: PerformanceSectionProps) {
  const cards: MetricCardItem[] = [];

  if (stats.total_trades !== null) {
    cards.push({
      label: "Total Logged Trades",
      value: String(stats.total_trades),
      sub:
        stats.wins !== null
          ? `${stats.wins} Wins • ${stats.losses ?? 0} Losses • ${stats.breakeven ?? 0} BE`
          : undefined,
      icon: BarChart3,
    });
  }
  if (stats.win_rate !== null) {
    cards.push({
      label: "Win Rate",
      value: `${stats.win_rate.toFixed(1)}%`,
      sub: "Excluding breakeven trades",
      icon: Percent,
    });
  }
  if (stats.profit_factor !== null) {
    cards.push({
      label: "Profit Factor",
      value: stats.profit_factor.toFixed(2),
      sub: "Gross profit / Gross loss",
      icon: Scale,
    });
  }
  if (stats.avg_r_multiple !== null) {
    cards.push({
      label: "Average R-Multiple",
      value: formatRMultiple(stats.avg_r_multiple),
      sub: "Expectancy per trade",
      icon: Award,
    });
  }
  if (stats.total_pnl_percent !== null) {
    cards.push({
      label: "Cumulative Return",
      value: formatPercent(stats.total_pnl_percent, true),
      sub: "Aggregated percentage return",
      icon: Activity,
    });
  }
  if (stats.total_pnl_amount !== null) {
    cards.push({
      label: "Net P&L",
      value: formatCurrency(stats.total_pnl_amount),
      sub: "Verified closed trades",
      icon: Wallet,
    });
  }

  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 space-y-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
        {section.subtitle && <p className="text-sm text-muted-foreground">{section.subtitle}</p>}
      </div>

      {cards.length === 0 ? (
        <div className="rounded border border-dashed p-10 text-center text-sm text-muted-foreground">
          Performance metrics will appear automatically once trades are logged in your journal.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.label} className="transition-colors hover:border-primary/45">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {card.label}
                  </CardTitle>
                  <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="font-mono text-3xl font-bold tracking-tight">{card.value}</p>
                  {card.sub && (
                    <p className="mt-1.5 text-xs text-muted-foreground">{card.sub}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
