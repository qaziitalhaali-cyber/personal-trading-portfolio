"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Menu,
  Pencil,
  Star,
} from "lucide-react";
import { ExportPdfButton } from "./export-pdf-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  extractSheetMeta,
  extractUserCustomFields,
} from "@/lib/schemas/trade";
import {
  formatCurrency,
  formatPercent,
  formatRMultiple,
} from "@/lib/utils";
import type { Trade } from "@/types/database";

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

function getOrdinal(day: number): string {
  if (day > 3 && day < 21) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

interface TradeDetailViewProps {
  trade: Trade;
  sameDayTrades?: Trade[];
}

export function TradeDetailView({ trade, sameDayTrades = [] }: TradeDetailViewProps) {
  const [activeShotIdx, setActiveShotIdx] = React.useState(0);

  const tradeDate = new Date(trade.trade_date);
  const validDate = !Number.isNaN(tradeDate.getTime());
  const monthIdx = validDate ? tradeDate.getMonth() : 0;
  const dayNum = validDate ? tradeDate.getDate() : 1;
  const weekdayIdx = validDate ? tradeDate.getDay() : 0;
  const formattedDayHeading = validDate
    ? `${new Intl.DateTimeFormat("en-US", { month: "long" }).format(tradeDate)} ${getOrdinal(dayNum)}, ${tradeDate.getFullYear()}`
    : trade.trade_date;

  const meta = extractSheetMeta(trade.custom_fields);
  const userCustomFields = Object.entries(extractUserCustomFields(trade.custom_fields));

  const screenshots = trade.screenshots ?? [];
  const activeShot = screenshots[activeShotIdx];

  // Combine current trade + same-day trades for the Image 2 ledger table
  const ledgerTrades = React.useMemo(() => {
    const map = new Map<string, Trade>();
    for (const t of sameDayTrades) {
      map.set(t.id, t);
    }
    map.set(trade.id, trade);
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.trade_date).getTime() - new Date(b.trade_date).getTime()
    );
  }, [sameDayTrades, trade]);

  const totalPnlAmt = ledgerTrades.reduce((sum, t) => sum + Number(t.pnl_amount ?? 0), 0);
  const totalPnlPct = ledgerTrades.reduce((sum, t) => sum + Number(t.pnl_percent ?? 0), 0);
  const hasAnyAmt = ledgerTrades.some((t) => t.pnl_amount !== null && t.pnl_amount !== undefined);
  const hasAnyPct = ledgerTrades.some((t) => t.pnl_percent !== null && t.pnl_percent !== undefined);

  // Build ordered ruled lines for the Top-Left panel (matching Image 2's ruled notebook lines)
  const detailLines: { label: string; value: string }[] = [
    {
      label: "Market / Session",
      value: [trade.market_type?.toUpperCase(), trade.session, meta.day]
        .filter(Boolean)
        .join(" • "),
    },
    {
      label: "Account & Risk",
      value: [
        meta.accountSize ? `Account: ${meta.accountSize}` : "",
        meta.riskPerTrade ? `Risk/Trade: ${meta.riskPerTrade}` : "",
        meta.reward ? `Reward: ${meta.reward}` : "",
        trade.fees ? `Fees: ${formatCurrency(trade.fees)}` : "",
      ]
        .filter(Boolean)
        .join(" • "),
    },
    {
      label: "Strategy & Setup",
      value: [trade.strategy?.title, trade.technique?.title].filter(Boolean).join(" • "),
    },
    { label: "Entry Reason", value: meta.entryReason },
    { label: "Exit Reason", value: meta.exitReason },
    { label: "Mistake", value: meta.mistake },
    { label: "Lesson Learned", value: meta.lessonLearned },
    { label: "What Went Well", value: trade.what_went_well ?? "" },
    { label: "What To Improve", value: trade.what_to_improve ?? "" },
    { label: "Today's Basics Learning", value: meta.todaysBasicsLearning },
    { label: "Plan For Tomorrow", value: meta.planForTomorrow },
    { label: "Detailed Notes", value: trade.notes ?? "" },
    ...userCustomFields.map(([k, v]) => ({ label: k, value: String(v ?? "") })),
  ].filter((item) => item.value.trim() !== "");

  const psychChecks = [
    { label: "Rules Followed", checked: meta.rulesFollowed },
    { label: "No Revenge Trading", checked: meta.noRevengeTrading },
    { label: "Risk Mgmt", checked: meta.riskManagementFollowed },
    { label: "Patience", checked: meta.patienceMaintained },
    { label: "According To Plan", checked: meta.tradesAccordingToPlan },
  ];
  const anyPsychChecked = psychChecks.some((c) => c.checked);

  // Pad ledger to at least 6 visual rows for that authentic Planner B table feel
  const fillerRowCount = Math.max(0, 6 - ledgerTrades.length);

  return (
    <div className="space-y-4">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard/journal">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <Badge variant="outline" className="font-mono">
            {trade.symbol}
          </Badge>
          <Badge
            variant={
              trade.result === "win"
                ? "success"
                : trade.result === "loss"
                  ? "destructive"
                  : "secondary"
            }
            className="uppercase text-[10px]"
          >
            {trade.result}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <ExportPdfButton
            trades={[trade]}
            reportTitle={`Trade Tear-Sheet — ${trade.symbol}`}
            label="Export PDF"
          />
          <Button asChild size="sm">
            <Link href={`/dashboard/journal/${trade.id}/edit`}>
              <Pencil className="h-4 w-4" /> Edit Trade
            </Link>
          </Button>
        </div>
      </div>

      <div className="mx-auto rounded border border-amber-900/20 dark:border-amber-200/15 bg-[#fdfcf9] dark:bg-card text-foreground shadow-sm overflow-hidden">
        <div className="border-b border-amber-900/15 dark:border-border px-4 pt-4 pb-3 space-y-2">
          <div className="flex items-center justify-between gap-2 overflow-x-auto">
            <div className="flex items-center gap-1 sm:gap-2">
              {MONTHS.map((m, idx) => (
                <span
                  key={m}
                  className={`rounded px-2 py-0.5 text-[10px] sm:text-xs font-semibold tracking-wider transition ${idx === monthIdx
                    ? "border border-amber-900/30 dark:border-amber-200/30 bg-amber-900/10 dark:bg-amber-200/15 text-foreground"
                    : "text-muted-foreground/70"
                    }`}
                >
                  {m}
                </span>
              ))}
            </div>
            <Link
              href="/dashboard/journal"
              title="Journal Index"
              className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <Menu className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex items-center justify-between gap-0.5 overflow-x-auto pt-0.5">
            {DAYS.map((d) => (
              <span
                key={d}
                className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-mono ${d === dayNum
                  ? "bg-amber-900/80 dark:bg-amber-200/85 text-white dark:text-zinc-950 font-bold"
                  : "text-muted-foreground/75"
                  }`}
              >
                {d}
              </span>
            ))}
          </div>
        </div>

        {/* Main Planner Body */}
        <div className="p-5 space-y-8">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] items-start">
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-amber-900/20 dark:border-border pb-2">
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                  {formattedDayHeading}
                </h1>
                <div className="flex items-center gap-2 text-xs tracking-widest">
                  {WEEKDAYS.map((wd, idx) => (
                    <span
                      key={idx}
                      className={
                        idx === weekdayIdx
                          ? "inline-flex h-6 w-6 items-center justify-center rounded-full border border-amber-900/40 dark:border-amber-200/40 font-bold text-foreground"
                          : "text-muted-foreground/65"
                      }
                    >
                      {wd}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-0">
                <p className="border-b border-amber-900/20 dark:border-border pb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Trade Review &amp; Key Details
                </p>

                {detailLines.length === 0 ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-8 border-b border-amber-900/12 dark:border-border/70 flex items-center text-xs text-muted-foreground/50"
                    >
                      {i === 0 ? "No additional notes logged for this trade." : ""}
                    </div>
                  ))
                ) : (
                  detailLines.map((line, i) => (
                    <div
                      key={`${line.label}-${i}`}
                      className="border-b border-amber-900/15 dark:border-border/70 py-2 text-sm flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3"
                    >
                      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-amber-900/75 dark:text-amber-200/80 sm:w-40">
                        {line.label}
                      </span>
                      <span className="flex-1 whitespace-pre-wrap leading-relaxed text-foreground/90">
                        {line.value}
                      </span>
                    </div>
                  ))
                )}

                {/* Psychology Checkmarks Row */}
                {anyPsychChecked && (
                  <div className="border-b border-amber-900/15 dark:border-border/70 py-2.5 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-900/75 dark:text-amber-200/80 sm:w-40 shrink-0">
                      Psychology Check
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {psychChecks.map((item) => (
                        <span
                          key={item.label}
                          className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] ${item.checked
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-border text-muted-foreground/60 line-through"
                            }`}
                        >
                          {item.checked && <Check className="h-3 w-3" />}
                          {item.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tags Row */}
                {trade.tags && trade.tags.length > 0 && (
                  <div className="border-b border-amber-900/15 dark:border-border/70 py-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-900/75 dark:text-amber-200/80 sm:w-40 shrink-0">
                      Tags
                    </span>
                    {trade.tags.map((tag) => (
                      <Badge key={tag.id} variant="secondary" className="text-[11px]">
                        #{tag.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* TOP RIGHT: MARKET CONDITIONS / Image Space (Empty when no screenshot) + MOOD Stars */}
            <div className="space-y-3">
              <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                MARKET CONDITIONS
              </p>

              {/* Top-Right Image Frame — intentionally clean & empty when no screenshot is uploaded */}
              <div className="relative min-h-[240px] w-full rounded border border-amber-900/25 dark:border-amber-200/20 bg-white/60 dark:bg-background/40 overflow-hidden flex items-center justify-center">
                {activeShot?.media_file?.url ? (
                  <div className="relative h-full w-full group">
                    <a
                      href={activeShot.media_file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full"
                    >
                      <img
                        src={activeShot.media_file.url}
                        alt={activeShot.label || "Trade chart screenshot"}
                        className="max-h-[290px] w-full object-contain bg-black/5"
                      />
                    </a>
                    <div className="flex items-center justify-between border-t border-amber-900/15 dark:border-border bg-background/85 px-3 py-1.5 text-xs">
                      <span className="truncate font-medium">
                        {activeShot.label || activeShot.media_file.file_name}
                      </span>
                      <a
                        href={activeShot.media_file.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline shrink-0"
                      >
                        Full size <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  /* Intentionally left clean & empty to match Image 2's top-right image space */
                  <div className="h-[240px] w-full" aria-label="Empty chart image frame" />
                )}
              </div>

              {screenshots.length > 1 && (
                <div className="flex items-center justify-center gap-1.5">
                  {screenshots.map((shot, idx) => (
                    <button
                      key={shot.id}
                      type="button"
                      onClick={() => setActiveShotIdx(idx)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] border transition cursor-pointer ${idx === activeShotIdx
                        ? "border-amber-900/50 bg-amber-900/15 font-semibold"
                        : "border-border text-muted-foreground hover:text-foreground"
                        }`}
                    >
                      {shot.label || `Chart ${idx + 1}`}
                    </button>
                  ))}
                </div>
              )}

              {/* MOOD 5-Star Rating Bar directly beneath the top-right box (Image 2) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-1">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    MOOD
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = (trade.psychology_rating ?? 0) >= star;
                      return (
                        <Star
                          key={star}
                          className={`h-5 w-5 ${filled
                            ? "fill-amber-500 text-amber-500"
                            : "text-amber-900/30 dark:text-amber-200/30"
                            }`}
                        />
                      );
                    })}
                  </div>
                </div>
                {trade.emotions && (
                  <span className="text-xs italic text-muted-foreground">
                    {trade.emotions}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM: Ruled Financial Ledger Table + TOTAL Footer (Image 2) */}
          <div className="space-y-2">
            <div className="overflow-x-auto rounded border border-amber-900/20 dark:border-border">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-amber-900/8 dark:bg-muted/50 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="border-b border-r border-amber-900/15 dark:border-border px-3 py-2.5 text-left">
                      NAME / SYMBOL
                    </th>
                    <th className="border-b border-r border-amber-900/15 dark:border-border px-3 py-2.5 text-center">
                      BUY / SELL
                    </th>
                    <th className="border-b border-r border-amber-900/15 dark:border-border px-3 py-2.5 text-right">
                      ENTRY / EXIT
                    </th>
                    <th className="border-b border-r border-amber-900/15 dark:border-border px-3 py-2.5 text-right">
                      QUANTITY
                    </th>
                    <th className="border-b border-r border-amber-900/15 dark:border-border px-3 py-2.5 text-right">
                      SL / TP &amp; RISK
                    </th>
                    <th className="border-b border-r border-amber-900/15 dark:border-border px-3 py-2.5 text-right">
                      NET GAIN / LOSS
                    </th>
                    <th className="border-b border-r border-amber-900/15 dark:border-border px-3 py-2.5 text-right">
                      R : R RATIO
                    </th>
                    <th className="border-b border-amber-900/15 dark:border-border px-3 py-2.5 text-right">
                      %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerTrades.map((row) => {
                    const isCurrent = row.id === trade.id;
                    return (
                      <tr
                        key={row.id}
                        className={
                          isCurrent
                            ? "bg-amber-500/8 dark:bg-primary/10 font-medium"
                            : "hover:bg-muted/30"
                        }
                      >
                        <td className="border-b border-r border-amber-900/12 dark:border-border/70 px-3 py-2.5 font-mono">
                          <Link
                            href={`/dashboard/journal/${row.id}`}
                            className="hover:text-primary hover:underline font-semibold"
                          >
                            {row.symbol}
                          </Link>
                        </td>
                        <td className="border-b border-r border-amber-900/12 dark:border-border/70 px-3 py-2.5 text-center uppercase">
                          <span
                            className={
                              row.direction === "long"
                                ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                                : "text-destructive font-semibold"
                            }
                          >
                            {row.direction === "long" ? "BUY" : "SELL"}
                          </span>
                        </td>
                        <td className="border-b border-r border-amber-900/12 dark:border-border/70 px-3 py-2.5 text-right font-mono">
                          {row.entry_price}
                          {row.exit_price !== null ? ` → ${row.exit_price}` : ""}
                        </td>
                        <td className="border-b border-r border-amber-900/12 dark:border-border/70 px-3 py-2.5 text-right font-mono">
                          {row.position_size ?? "—"}
                        </td>
                        <td className="border-b border-r border-amber-900/12 dark:border-border/70 px-3 py-2.5 text-right font-mono text-[11px] text-muted-foreground">
                          {[
                            row.stop_loss !== null ? `SL ${row.stop_loss}` : "",
                            row.take_profit !== null ? `TP ${row.take_profit}` : "",
                            row.risk_percent !== null ? `${row.risk_percent}%` : "",
                          ]
                            .filter(Boolean)
                            .join(" / ") || "—"}
                        </td>
                        <td
                          className={`border-b border-r border-amber-900/12 dark:border-border/70 px-3 py-2.5 text-right font-mono font-semibold ${(row.pnl_amount ?? 0) > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : (row.pnl_amount ?? 0) < 0
                              ? "text-destructive"
                              : ""
                            }`}
                        >
                          {formatCurrency(row.pnl_amount)}
                        </td>
                        <td className="border-b border-r border-amber-900/12 dark:border-border/70 px-3 py-2.5 text-right font-mono">
                          {formatRMultiple(row.r_multiple)}
                        </td>
                        <td
                          className={`border-b border-amber-900/12 dark:border-border/70 px-3 py-2.5 text-right font-mono font-semibold ${(row.pnl_percent ?? 0) > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : (row.pnl_percent ?? 0) < 0
                              ? "text-destructive"
                              : ""
                            }`}
                        >
                          {formatPercent(row.pnl_percent, true)}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Ruled empty notebook lines matching Image 2's clean ledger proportion */}
                  {Array.from({ length: fillerRowCount }).map((_, idx) => (
                    <tr key={`empty-${idx}`}>
                      {Array.from({ length: 8 }).map((__, colIdx) => (
                        <td
                          key={colIdx}
                          className={`h-8 border-b border-amber-900/10 dark:border-border/50 ${colIdx < 7 ? "border-r" : ""
                            }`}
                        />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom TOTAL Summary Row matching Image 2 */}
            <div className="flex flex-wrap items-center justify-end gap-4 pt-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold uppercase tracking-wider text-muted-foreground">
                  TOTAL
                </span>
                <span className="min-w-[110px] rounded border border-amber-900/25 dark:border-border bg-white/70 dark:bg-muted/30 px-3 py-1.5 text-right font-mono font-semibold">
                  {hasAnyAmt ? formatCurrency(totalPnlAmt) : "—"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold uppercase tracking-wider text-muted-foreground">
                  TOTAL
                </span>
                <span className="min-w-[85px] rounded border border-amber-900/25 dark:border-border bg-white/70 dark:bg-muted/30 px-3 py-1.5 text-right font-mono font-semibold">
                  {hasAnyPct ? formatPercent(totalPnlPct, true) : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
