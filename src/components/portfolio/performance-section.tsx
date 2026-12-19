import type { LucideIcon } from "lucide-react";
import { Activity, Award, BarChart3, Percent, Scale, Wallet } from "lucide-react";
import { Reveal } from "./fx/reveal";
import { TiltCard } from "./fx/tilt-card";
import { CountUp } from "./fx/count-up";
import { SectionHeader } from "./section-header";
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
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
      <SectionHeader title={section.title} subtitle={section.subtitle} icon={BarChart3} />

      {cards.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground sm:p-10">
          Performance metrics will appear automatically once trades are logged in your journal.
        </div>
      ) : (
        <div
          className={`grid grid-cols-2 gap-3 sm:gap-4 ${cards.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
            }`}
        >
          {cards.map((card, i) => {
            const Icon = card.icon;
            return (
              <Reveal key={card.label} delay={Math.min(i, 5) * 0.07} className="h-full">
                <TiltCard className="surface h-full p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <p className="min-w-0 text-[11px] font-medium uppercase leading-tight tracking-wider text-muted-foreground sm:text-xs">
                      {card.label}
                    </p>
                  </div>
                  <p className="mt-4 font-mono text-2xl font-bold tracking-tight sm:text-3xl">
                    <CountUp value={card.value} />
                  </p>
                  {card.sub && (
                    <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                      {card.sub}
                    </p>
                  )}
                </TiltCard>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
