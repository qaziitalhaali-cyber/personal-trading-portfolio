import type { Trade } from "@/types/database";
import type { EquityCurvePoint } from "@/types/portfolio";

export interface JournalPerformanceSummary {
  totalTrades: number;
  closedTrades: number;
  wins: number;
  losses: number;
  breakeven: number;
  openTrades: number;
  winRate: number;
  profitFactor: number | null;
  totalPnlAmount: number;
  totalPnlPercent: number;
  avgRMultiple: number;
  expectancyR: number;
  maxDrawdownPercent: number;
}

export function calculateJournalPerformance(trades: Trade[]): JournalPerformanceSummary {
  const closed = trades.filter((t) => t.result !== "open");
  const wins = closed.filter((t) => t.result === "win");
  const losses = closed.filter((t) => t.result === "loss");
  const breakeven = closed.filter((t) => t.result === "be");
  const openTrades = trades.length - closed.length;

  const decidedCount = wins.length + losses.length;
  const winRate = decidedCount > 0 ? (wins.length / decidedCount) * 100 : 0;

  let grossProfit = 0;
  let grossLoss = 0;
  let totalPnlAmount = 0;
  let totalPnlPercent = 0;
  let rSum = 0;
  let rCount = 0;

  for (const t of closed) {
    const pct = Number(t.pnl_percent ?? 0);
    const amt = Number(t.pnl_amount ?? 0);
    totalPnlPercent += pct;
    totalPnlAmount += amt;

    if (pct > 0) grossProfit += pct;
    if (pct < 0) grossLoss += Math.abs(pct);

    if (t.r_multiple !== null && t.r_multiple !== undefined) {
      rSum += Number(t.r_multiple);
      rCount++;
    }
  }

  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : null;
  const avgRMultiple = rCount > 0 ? rSum / rCount : 0;

  // Max drawdown on cumulative % return
  const sorted = [...closed].sort(
    (a, b) => new Date(a.trade_date).getTime() - new Date(b.trade_date).getTime()
  );
  let cumulative = 0;
  let peak = 0;
  let maxDrawdownPercent = 0;

  for (const t of sorted) {
    cumulative += Number(t.pnl_percent ?? 0);
    if (cumulative > peak) peak = cumulative;
    const drawdown = peak - cumulative;
    if (drawdown > maxDrawdownPercent) maxDrawdownPercent = drawdown;
  }

  return {
    totalTrades: trades.length,
    closedTrades: closed.length,
    wins: wins.length,
    losses: losses.length,
    breakeven: breakeven.length,
    openTrades,
    winRate: Number(winRate.toFixed(2)),
    profitFactor:
      profitFactor === null
        ? null
        : Number.isFinite(profitFactor)
          ? Number(profitFactor.toFixed(2))
          : 99.99,
    totalPnlAmount: Number(totalPnlAmount.toFixed(2)),
    totalPnlPercent: Number(totalPnlPercent.toFixed(2)),
    avgRMultiple: Number(avgRMultiple.toFixed(2)),
    expectancyR: Number(avgRMultiple.toFixed(2)),
    maxDrawdownPercent: Number(maxDrawdownPercent.toFixed(2)),
  };
}

export function buildLocalEquityCurve(
  trades: Trade[],
  mode: "percent" | "r_multiple" | "currency" = "percent"
): EquityCurvePoint[] {
  const closed = trades
    .filter((t) => t.result !== "open")
    .sort((a, b) => new Date(a.trade_date).getTime() - new Date(b.trade_date).getTime());

  const byDate = new Map<string, { delta: number; count: number }>();

  for (const t of closed) {
    const day = t.trade_date.slice(0, 10);
    const prev = byDate.get(day) ?? { delta: 0, count: 0 };
    const value =
      mode === "r_multiple"
        ? Number(t.r_multiple ?? 0)
        : mode === "currency"
          ? Number(t.pnl_amount ?? 0)
          : Number(t.pnl_percent ?? 0);
    byDate.set(day, { delta: prev.delta + value, count: prev.count + 1 });
  }

  let running = 0;
  return Array.from(byDate.entries()).map(([point_date, { delta, count }]) => {
    running += delta;
    return {
      point_date,
      cumulative_value: Number(running.toFixed(2)),
      trade_count: count,
    };
  });
}
