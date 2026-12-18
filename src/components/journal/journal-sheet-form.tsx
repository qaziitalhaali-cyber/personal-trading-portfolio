"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CandlestickChart,
  ArrowUpDown,
  Clock,
  LogIn,
  ShieldAlert,
  Target,
  LogOut,
  Coins,
  AlertTriangle,
  Trophy,
  Scale,
  DollarSign,
  Cpu,
  Lightbulb,
  CornerUpRight,
  XCircle,
  GraduationCap,
  Smile,
  Meh,
  Frown,
  Camera,
  Calculator,
  Save,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  createTradesBatchAction,
  updateTradeAction,
} from "@/lib/actions/trades";
import {
  extractSheetMeta,
  extractUserCustomFields,
  SHEET_FIELD_KEYS,
  type TradeFormInput,
} from "@/lib/schemas/trade";
import { MARKET_TYPES, TRADING_SESSIONS } from "@/lib/constants";
import { InlineSheetCell } from "./inline-sheet-cell";
import { ScreenshotPicker, type SelectedScreenshotItem } from "./screenshot-picker";
import { CustomFieldsEditor } from "./custom-fields-editor";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CustomFieldsMap } from "@/types/common";
import type { Strategy, Technique, Trade, TradeDirection, TradeResult } from "@/types/database";

interface JournalSheetFormProps {
  initialTrade?: Trade | null;
  strategies: Pick<Strategy, "id" | "title">[];
  techniques: Pick<Technique, "id" | "title">[];
}

interface TradeColumnDraft {
  symbol: string;
  direction: TradeDirection;
  time: string;
  exitDate: string;
  entryPrice: string;
  stopLoss: string;
  takeProfit: string;
  exitPrice: string;
  lotSize: string;
  riskAmount: string;
  riskPercent: string;
  reward: string;
  rMultiple: string;
  result: TradeResult;
  pnlAmount: string;
  pnlPercent: string;
  fees: string;
  strategyId: string;
  techniqueId: string;
  entryReason: string;
  exitReason: string;
  mistake: string;
  lessonLearned: string;
  emotions: string;
  psychologyRating: number | null;
  whatWentWell: string;
  whatToImprove: string;
  tagsText: string;
  notes: string;
  includeInPublicStats: boolean;
  screenshots: SelectedScreenshotItem[];
  extraCustomFields: CustomFieldsMap;
}

function getWeekdayName(dateStr: string): string {
  if (!dateStr) return "";
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(parsed);
}

function createEmptyColumn(defaultTime = "09:30"): TradeColumnDraft {
  return {
    symbol: "",
    direction: "long",
    time: defaultTime,
    exitDate: "",
    entryPrice: "",
    stopLoss: "",
    takeProfit: "",
    exitPrice: "",
    lotSize: "",
    riskAmount: "",
    riskPercent: "",
    reward: "",
    rMultiple: "",
    result: "open",
    pnlAmount: "",
    pnlPercent: "",
    fees: "",
    strategyId: "",
    techniqueId: "",
    entryReason: "",
    exitReason: "",
    mistake: "",
    lessonLearned: "",
    emotions: "",
    psychologyRating: null,
    whatWentWell: "",
    whatToImprove: "",
    tagsText: "",
    notes: "",
    includeInPublicStats: true,
    screenshots: [],
    extraCustomFields: {},
  };
}

function tradeToColumn(trade: Trade): TradeColumnDraft {
  const meta = extractSheetMeta(trade.custom_fields);
  const d = new Date(trade.trade_date);
  const pad = (n: number) => String(n).padStart(2, "0");
  const timeStr = Number.isNaN(d.getTime())
    ? "09:30"
    : `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  return {
    symbol: trade.symbol ?? "",
    direction: trade.direction ?? "long",
    time: timeStr,
    exitDate: trade.exit_date ? trade.exit_date.slice(0, 16) : "",
    entryPrice: trade.entry_price != null ? String(trade.entry_price) : "",
    stopLoss: trade.stop_loss != null ? String(trade.stop_loss) : "",
    takeProfit: trade.take_profit != null ? String(trade.take_profit) : "",
    exitPrice: trade.exit_price != null ? String(trade.exit_price) : "",
    lotSize: trade.position_size != null ? String(trade.position_size) : "",
    riskAmount: trade.risk_amount != null ? String(trade.risk_amount) : "",
    riskPercent: trade.risk_percent != null ? String(trade.risk_percent) : "",
    reward: meta.reward,
    rMultiple: trade.r_multiple != null ? String(trade.r_multiple) : "",
    result: trade.result ?? "open",
    pnlAmount: trade.pnl_amount != null ? String(trade.pnl_amount) : "",
    pnlPercent: trade.pnl_percent != null ? String(trade.pnl_percent) : "",
    fees: trade.fees != null ? String(trade.fees) : "",
    strategyId: trade.strategy_id ?? "",
    techniqueId: trade.technique_id ?? "",
    entryReason: meta.entryReason,
    exitReason: meta.exitReason,
    mistake: meta.mistake,
    lessonLearned: meta.lessonLearned,
    emotions: trade.emotions ?? "",
    psychologyRating: trade.psychology_rating ?? null,
    whatWentWell: trade.what_went_well ?? "",
    whatToImprove: trade.what_to_improve ?? "",
    tagsText: (trade.tags ?? []).map((t) => t.name).join(", "),
    notes: trade.notes ?? "",
    includeInPublicStats: trade.include_in_public_stats ?? true,
    screenshots:
      trade.screenshots?.map((s, idx) => ({
        media_file_id: s.media_file_id,
        label: s.label ?? "",
        sort_order: s.sort_order ?? idx,
        previewUrl: s.media_file?.url,
        fileName: s.media_file?.file_name,
      })) ?? [],
    extraCustomFields: extractUserCustomFields(trade.custom_fields),
  };
}

export function JournalSheetForm({
  initialTrade,
  strategies,
  techniques,
}: JournalSheetFormProps) {
  const router = useRouter();
  const isEditMode = Boolean(initialTrade);
  const initialMeta = React.useMemo(
    () => extractSheetMeta(initialTrade?.custom_fields),
    [initialTrade]
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const initialDateStr = initialTrade
    ? new Date(initialTrade.trade_date).toISOString().slice(0, 10)
    : todayIso;

  // Top sheet header fields (Image 1)
  const [sheetDate, setSheetDate] = React.useState(initialDateStr);
  const [dayLabel, setDayLabel] = React.useState(
    initialMeta.day || getWeekdayName(initialDateStr)
  );
  const [market, setMarket] = React.useState(initialTrade?.market_type ?? "forex");
  const [session, setSession] = React.useState(initialTrade?.session ?? "");
  const [accountSize, setAccountSize] = React.useState(initialMeta.accountSize);
  const [riskPerTrade, setRiskPerTrade] = React.useState(initialMeta.riskPerTrade);

  // 1 column in Edit Mode, 3 columns (TRADE 1 | TRADE 2 | TRADE 3) in New Mode
  const [columns, setColumns] = React.useState<TradeColumnDraft[]>(() =>
    initialTrade
      ? [tradeToColumn(initialTrade)]
      : [createEmptyColumn("09:30"), createEmptyColumn("11:00"), createEmptyColumn("14:00")]
  );

  // Bottom Psychology Check (Image 1)
  const [rulesFollowed, setRulesFollowed] = React.useState(initialMeta.rulesFollowed);
  const [noRevengeTrading, setNoRevengeTrading] = React.useState(initialMeta.noRevengeTrading);
  const [riskMgmtFollowed, setRiskMgmtFollowed] = React.useState(
    initialMeta.riskManagementFollowed
  );
  const [patienceMaintained, setPatienceMaintained] = React.useState(
    initialMeta.patienceMaintained
  );
  const [tradesAccordingToPlan, setTradesAccordingToPlan] = React.useState(
    initialMeta.tradesAccordingToPlan
  );

  // Bottom Right Boxes (Image 1)
  const [todaysBasicsLearning, setTodaysBasicsLearning] = React.useState(
    initialMeta.todaysBasicsLearning
  );
  const [planForTomorrow, setPlanForTomorrow] = React.useState(initialMeta.planForTomorrow);

  // UI state
  const [showExtraFields, setShowExtraFields] = React.useState(true);
  const [screenshotModalCol, setScreenshotModalCol] = React.useState<number | null>(null);
  const [customFieldsModalCol, setCustomFieldsModalCol] = React.useState<number | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  function updateCol<K extends keyof TradeColumnDraft>(
    colIdx: number,
    key: K,
    value: TradeColumnDraft[K]
  ) {
    setColumns((prev) =>
      prev.map((col, i) => (i === colIdx ? { ...col, [key]: value } : col))
    );
  }

  function handleDateChange(nextDate: string) {
    setSheetDate(nextDate);
    const derived = getWeekdayName(nextDate);
    if (derived) setDayLabel(derived);
  }

  function autoCalcColumn(colIdx: number) {
    const col = columns[colIdx];
    const entry = Number(col.entryPrice);
    const exit = Number(col.exitPrice);
    const sl = Number(col.stopLoss);
    if (!entry || !exit || !sl) {
      toast.info(`Trade ${colIdx + 1}: Enter Entry, Exit, and Stop Loss to auto-calculate R.`);
      return;
    }
    const riskDist = Math.abs(entry - sl);
    if (riskDist === 0) return;
    const rewardDist = col.direction === "long" ? exit - entry : entry - exit;
    const r = Number((rewardDist / riskDist).toFixed(2));

    const patch: Partial<TradeColumnDraft> = {
      rMultiple: String(r),
      result: r > 0 ? "win" : r < 0 ? "loss" : "be",
    };

    const rPct = Number(col.riskPercent);
    if (rPct > 0) patch.pnlPercent = String(Number((r * rPct).toFixed(2)));
    const rAmt = Number(col.riskAmount);
    if (rAmt > 0) patch.pnlAmount = String(Number((r * rAmt).toFixed(2)));

    setColumns((prev) => prev.map((c, i) => (i === colIdx ? { ...c, ...patch } : c)));
    toast.success(`Trade ${colIdx + 1}: Calculated ${r >= 0 ? "+" : ""}${r}R`);
  }

  // Live auto-calculated Daily Summary (bottom left box from Image 1)
  const dailySummary = React.useMemo(() => {
    const active = columns.filter((c) => c.symbol.trim() !== "");
    const wins = active.filter((c) => c.result === "win").length;
    const losses = active.filter((c) => c.result === "loss").length;
    const decided = wins + losses;
    const winRate = decided > 0 ? `${((wins / decided) * 100).toFixed(1)}%` : "—";

    const pnlVals = active
      .map((c) => ({
        symbol: c.symbol.toUpperCase(),
        amt: c.pnlAmount !== "" ? Number(c.pnlAmount) : null,
        pct: c.pnlPercent !== "" ? Number(c.pnlPercent) : null,
      }))
      .filter((x) => x.amt !== null || x.pct !== null);

    const totalAmt = pnlVals.reduce((sum, x) => sum + (x.amt ?? 0), 0);
    const totalPct = pnlVals.reduce((sum, x) => sum + (x.pct ?? 0), 0);
    const hasAmt = pnlVals.some((x) => x.amt !== null);
    const hasPct = pnlVals.some((x) => x.pct !== null);

    let totalPnlLabel = "—";
    if (hasAmt && hasPct) {
      totalPnlLabel = `${totalAmt >= 0 ? "+" : ""}$${totalAmt.toFixed(2)} (${totalPct >= 0 ? "+" : ""}${totalPct.toFixed(2)}%)`;
    } else if (hasAmt) {
      totalPnlLabel = `${totalAmt >= 0 ? "+" : ""}$${totalAmt.toFixed(2)}`;
    } else if (hasPct) {
      totalPnlLabel = `${totalPct >= 0 ? "+" : ""}${totalPct.toFixed(2)}%`;
    }

    const sortedByScore = [...pnlVals].sort(
      (a, b) => (b.amt ?? b.pct ?? 0) - (a.amt ?? a.pct ?? 0)
    );
    const best = sortedByScore[0];
    const worst = sortedByScore[sortedByScore.length - 1];

    const fmtPick = (p?: (typeof pnlVals)[number]) => {
      if (!p) return "—";
      if (p.amt !== null) return `${p.symbol} (${p.amt >= 0 ? "+" : ""}$${p.amt.toFixed(2)})`;
      if (p.pct !== null) return `${p.symbol} (${p.pct >= 0 ? "+" : ""}${p.pct.toFixed(2)}%)`;
      return "—";
    };

    return {
      totalTrades: String(active.length),
      winningTrades: String(wins),
      losingTrades: String(losses),
      winRate,
      totalPnl: totalPnlLabel,
      bestTrade: fmtPick(best),
      worstTrade: sortedByScore.length > 1 ? fmtPick(worst) : fmtPick(best),
    };
  }, [columns]);

  function buildPayload(col: TradeColumnDraft): TradeFormInput {
    const timePart = col.time && /^\d{2}:\d{2}/.test(col.time) ? col.time : "09:30";
    const combinedIso = new Date(`${sheetDate}T${timePart}:00`).toISOString();

    const customFields: CustomFieldsMap = {
      ...col.extraCustomFields,
      [SHEET_FIELD_KEYS.day]: dayLabel,
      [SHEET_FIELD_KEYS.accountSize]: accountSize,
      [SHEET_FIELD_KEYS.riskPerTrade]: riskPerTrade,
      [SHEET_FIELD_KEYS.reward]: col.reward,
      [SHEET_FIELD_KEYS.entryReason]: col.entryReason,
      [SHEET_FIELD_KEYS.exitReason]: col.exitReason,
      [SHEET_FIELD_KEYS.mistake]: col.mistake,
      [SHEET_FIELD_KEYS.lessonLearned]: col.lessonLearned,
      [SHEET_FIELD_KEYS.todaysBasicsLearning]: todaysBasicsLearning,
      [SHEET_FIELD_KEYS.planForTomorrow]: planForTomorrow,
      [SHEET_FIELD_KEYS.rulesFollowed]: rulesFollowed,
      [SHEET_FIELD_KEYS.noRevengeTrading]: noRevengeTrading,
      [SHEET_FIELD_KEYS.riskManagementFollowed]: riskMgmtFollowed,
      [SHEET_FIELD_KEYS.patienceMaintained]: patienceMaintained,
      [SHEET_FIELD_KEYS.tradesAccordingToPlan]: tradesAccordingToPlan,
    };

    const numOrNull = (s: string) => (s.trim() === "" ? null : Number(s));

    return {
      trade_date: combinedIso,
      exit_date: col.exitDate ? new Date(col.exitDate).toISOString() : null,
      symbol: col.symbol.trim().toUpperCase(),
      market_type: market || "forex",
      direction: col.direction,
      entry_price: Number(col.entryPrice || 0),
      exit_price: numOrNull(col.exitPrice),
      stop_loss: numOrNull(col.stopLoss),
      take_profit: numOrNull(col.takeProfit),
      position_size: numOrNull(col.lotSize),
      risk_amount: numOrNull(col.riskAmount),
      risk_percent: numOrNull(col.riskPercent),
      result: col.result,
      pnl_amount: numOrNull(col.pnlAmount),
      pnl_percent: numOrNull(col.pnlPercent),
      r_multiple: numOrNull(col.rMultiple),
      fees: numOrNull(col.fees) ?? 0,
      strategy_id: col.strategyId || "",
      technique_id: col.techniqueId || "",
      session: session || "",
      emotions: col.emotions,
      psychology_rating: col.psychologyRating,
      what_went_well: col.whatWentWell,
      what_to_improve: col.whatToImprove,
      notes: col.notes,
      include_in_public_stats: col.includeInPublicStats,
      tag_names: col.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      screenshots: col.screenshots.map((s, idx) => ({
        media_file_id: s.media_file_id,
        label: s.label,
        sort_order: idx,
      })),
      custom_fields: customFields,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const filledColumns = columns.filter((c) => c.symbol.trim() !== "");

    if (filledColumns.length === 0) {
      toast.error("Please click next to Pair / Symbol in Trade 1 and enter a symbol.");
      return;
    }

    for (let i = 0; i < filledColumns.length; i++) {
      if (filledColumns[i].entryPrice.trim() === "" || Number.isNaN(Number(filledColumns[i].entryPrice))) {
        toast.error(`Trade ${i + 1} (${filledColumns[i].symbol}): Please enter a valid Entry Price.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isEditMode && initialTrade) {
        const res = await updateTradeAction(initialTrade.id, buildPayload(filledColumns[0]));
        if (!res.success) {
          toast.error(res.error);
          return;
        }
        toast.success(res.message || "Journal updated.");
        router.push(`/dashboard/journal/${initialTrade.id}`);
        router.refresh();
        return;
      }

      const payloads = filledColumns.map(buildPayload);
      const res = await createTradesBatchAction(payloads);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message || "Journal saved.");
      const targetId = res.data.ids[0];
      router.push(targetId ? `/dashboard/journal/${targetId}` : "/dashboard/journal");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  const strategyOptions = [
    { value: "", label: "— Select Strategy —" },
    ...strategies.map((s) => ({ value: s.id, label: s.title })),
  ];

  const techniqueOptions = [
    { value: "", label: "— Select Technique —" },
    ...techniques.map((t) => ({ value: t.id, label: t.title })),
  ];

  const marketOptions = MARKET_TYPES.map((m) => ({ value: m.value, label: m.label }));
  const sessionOptions = [
    { value: "", label: "— Select Session —" },
    ...TRADING_SESSIONS.map((s) => ({ value: s, label: s })),
  ];

  const colCount = columns.length;
  const gridColsClass =
    colCount === 1
      ? "grid-cols-[200px_1fr]"
      : "grid-cols-[195px_repeat(3,minmax(170px,1fr))]";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Main Paper Sheet matching Image 1 */}
      <div className="mx-auto rounded border-2 border-foreground/20 bg-card text-card-foreground p-5 space-y-6">
        {/* Sheet Title Header */}
        <div className="space-y-2 text-center">
          <div className="flex items-center justify-center gap-4">
            <div className="h-[1.5px] flex-1 bg-foreground/60 max-w-[160px]" />
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-foreground" />
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
                Personal Desk
              </span>
            </div>
            <div className="h-[1.5px] flex-1 bg-foreground/60 max-w-[160px]" />
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="hidden sm:inline-block h-[1.5px] w-20 bg-foreground/60" />
            <span className="h-1.5 w-1.5 rounded-full bg-foreground" />
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[0.12em] uppercase">
              TRADING JOURNAL
            </h2>
            <span className="h-1.5 w-1.5 rounded-full bg-foreground" />
            <span className="hidden sm:inline-block h-[1.5px] w-20 bg-foreground/60" />
          </div>
        </div>

        {/* Top 3x2 Metadata Header Bar (Click on line next to heading) */}
        <div className="grid gap-x-8 gap-y-2.5 sm:grid-cols-3 text-sm">
          <div className="flex items-center gap-2">
            <span className="shrink-0 font-semibold">Date:</span>
            <InlineSheetCell
              label="Date"
              type="date"
              variant="line"
              value={sheetDate}
              onChange={handleDateChange}
              allowLongModal={false}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="shrink-0 font-semibold">Market:</span>
            <InlineSheetCell
              label="Market"
              type="select"
              options={marketOptions}
              variant="line"
              value={market}
              onChange={setMarket}
              allowLongModal={false}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="shrink-0 font-semibold">Account Size:</span>
            <InlineSheetCell
              label="Account Size"
              variant="line"
              value={accountSize}
              onChange={setAccountSize}
              placeholder="$10,000"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="shrink-0 font-semibold">Day:</span>
            <InlineSheetCell
              label="Day"
              variant="line"
              value={dayLabel}
              onChange={setDayLabel}
              placeholder="Monday"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="shrink-0 font-semibold">Session:</span>
            <InlineSheetCell
              label="Session"
              type="select"
              options={sessionOptions}
              variant="line"
              value={session}
              onChange={setSession}
              allowLongModal={false}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="shrink-0 font-semibold">Risk Per Trade:</span>
            <InlineSheetCell
              label="Risk Per Trade"
              variant="line"
              value={riskPerTrade}
              onChange={setRiskPerTrade}
              placeholder="1% / $100"
            />
          </div>
        </div>

        {/* Main Table Grid: DETAILS | TRADE 1 | TRADE 2 | TRADE 3 */}
        <div className="overflow-x-auto rounded-sm border border-border">
          <div className="min-w-[700px]">
            {/* Dark Header Row */}
            <div
              className={`grid ${gridColsClass} bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider`}
            >
              <div className="px-3 py-2.5 text-center border-r border-background/25">
                DETAILS
              </div>
              {columns.map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-3 py-2 border-r last:border-r-0 border-background/25"
                >
                  <span className="mx-auto">
                    {isEditMode ? "TRADE DETAILS" : `TRADE ${idx + 1}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => autoCalcColumn(idx)}
                    title="Auto-calculate R-Multiple & P&L from Entry/Exit/SL"
                    className="rounded p-1 opacity-75 hover:opacity-100 hover:bg-background/15 cursor-pointer"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Row 1: Pair / Symbol */}
            <SheetRow icon={CandlestickChart} label="Pair / Symbol" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Pair / Symbol`}
                  value={col.symbol}
                  onChange={(v) => updateCol(idx, "symbol", v.toUpperCase())}
                  placeholder={idx === 0 ? "EURUSD, XAUUSD..." : ""}
                  textClassName="font-mono font-semibold uppercase"
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 2: Buy / Sell */}
            <SheetRow icon={ArrowUpDown} label="Buy / Sell" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Buy / Sell`}
                  type="select"
                  options={[
                    { value: "long", label: "Buy (Long)" },
                    { value: "short", label: "Sell (Short)" },
                  ]}
                  value={col.direction}
                  onChange={(v) => updateCol(idx, "direction", v as TradeDirection)}
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 3: Time */}
            <SheetRow icon={Clock} label="Time" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Time`}
                  type="time"
                  value={col.time}
                  onChange={(v) => updateCol(idx, "time", v)}
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 4: Entry Price */}
            <SheetRow icon={LogIn} label="Entry Price" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Entry Price`}
                  type="number"
                  value={col.entryPrice}
                  onChange={(v) => updateCol(idx, "entryPrice", v)}
                  placeholder="0.00"
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 5: Stop Loss */}
            <SheetRow icon={ShieldAlert} label="Stop Loss" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Stop Loss`}
                  type="number"
                  value={col.stopLoss}
                  onChange={(v) => updateCol(idx, "stopLoss", v)}
                  placeholder="0.00"
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 6: Take Profit */}
            <SheetRow icon={Target} label="Take Profit" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Take Profit`}
                  type="number"
                  value={col.takeProfit}
                  onChange={(v) => updateCol(idx, "takeProfit", v)}
                  placeholder="0.00"
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 7: Exit Price */}
            <SheetRow icon={LogOut} label="Exit Price" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Exit Price`}
                  type="number"
                  value={col.exitPrice}
                  onChange={(v) => updateCol(idx, "exitPrice", v)}
                  placeholder="0.00"
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 8: Lot Size */}
            <SheetRow icon={Coins} label="Lot Size" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Lot Size`}
                  type="number"
                  value={col.lotSize}
                  onChange={(v) => updateCol(idx, "lotSize", v)}
                  placeholder="1.00"
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 9: Risk ($ / %) */}
            <SheetRow icon={AlertTriangle} label="Risk ($ / %)" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <div key={idx} className="grid grid-cols-2 divide-x divide-foreground/15">
                  <InlineSheetCell
                    label={`Trade ${idx + 1} — Risk $`}
                    type="number"
                    value={col.riskAmount}
                    onChange={(v) => updateCol(idx, "riskAmount", v)}
                    placeholder="$"
                    allowLongModal={false}
                  />
                  <InlineSheetCell
                    label={`Trade ${idx + 1} — Risk %`}
                    type="number"
                    value={col.riskPercent}
                    onChange={(v) => updateCol(idx, "riskPercent", v)}
                    placeholder="%"
                    allowLongModal={false}
                  />
                </div>
              ))}
            </SheetRow>

            {/* Row 10: Reward ($ / %) */}
            <SheetRow icon={Trophy} label="Reward ($ / %)" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Reward ($ / %)`}
                  value={col.reward}
                  onChange={(v) => updateCol(idx, "reward", v)}
                  placeholder="$300 / 3%"
                />
              ))}
            </SheetRow>

            {/* Row 11: R : R Ratio */}
            <SheetRow icon={Scale} label="R : R Ratio" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — R : R Ratio`}
                  type="number"
                  value={col.rMultiple}
                  onChange={(v) => updateCol(idx, "rMultiple", v)}
                  placeholder="2.5"
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 12: P / L ($ / % / Result) */}
            <SheetRow icon={DollarSign} label="P / L" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <div key={idx} className="grid grid-cols-3 divide-x divide-foreground/15">
                  <InlineSheetCell
                    label={`Trade ${idx + 1} — Result`}
                    type="select"
                    options={[
                      { value: "open", label: "Open" },
                      { value: "win", label: "Win" },
                      { value: "loss", label: "Loss" },
                      { value: "be", label: "BE" },
                    ]}
                    value={col.result}
                    onChange={(v) => updateCol(idx, "result", v as TradeResult)}
                    allowLongModal={false}
                    className="px-1.5"
                  />
                  <InlineSheetCell
                    label={`Trade ${idx + 1} — P/L $`}
                    type="number"
                    value={col.pnlAmount}
                    onChange={(v) => updateCol(idx, "pnlAmount", v)}
                    placeholder="$"
                    allowLongModal={false}
                    className="px-1.5"
                  />
                  <InlineSheetCell
                    label={`Trade ${idx + 1} — P/L %`}
                    type="number"
                    value={col.pnlPercent}
                    onChange={(v) => updateCol(idx, "pnlPercent", v)}
                    placeholder="%"
                    allowLongModal={false}
                    className="px-1.5"
                  />
                </div>
              ))}
            </SheetRow>

            {/* Row 13: Strategy Used */}
            <SheetRow icon={Cpu} label="Strategy Used" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Strategy Used`}
                  type="select"
                  options={strategyOptions}
                  value={col.strategyId}
                  onChange={(v) => updateCol(idx, "strategyId", v)}
                  allowLongModal={false}
                />
              ))}
            </SheetRow>

            {/* Row 14: Entry Reason */}
            <SheetRow icon={Lightbulb} label="Entry Reason" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Entry Reason`}
                  value={col.entryReason}
                  onChange={(v) => updateCol(idx, "entryReason", v)}
                  placeholder="Click to write..."
                />
              ))}
            </SheetRow>

            {/* Row 15: Exit Reason */}
            <SheetRow icon={CornerUpRight} label="Exit Reason" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Exit Reason`}
                  value={col.exitReason}
                  onChange={(v) => updateCol(idx, "exitReason", v)}
                  placeholder="Click to write..."
                />
              ))}
            </SheetRow>

            {/* Row 16: Mistake */}
            <SheetRow icon={XCircle} label="Mistake" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Mistake`}
                  value={col.mistake}
                  onChange={(v) => updateCol(idx, "mistake", v)}
                  placeholder="Click to write..."
                />
              ))}
            </SheetRow>

            {/* Row 17: Lesson Learned */}
            <SheetRow icon={GraduationCap} label="Lesson Learned" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <InlineSheetCell
                  key={idx}
                  label={`Trade ${idx + 1} — Lesson Learned`}
                  value={col.lessonLearned}
                  onChange={(v) => updateCol(idx, "lessonLearned", v)}
                  placeholder="Click to write..."
                />
              ))}
            </SheetRow>

            {/* Row 18: Emotion (with mood faces + text note) */}
            <SheetRow
              icon={Smile}
              label="Emotion"
              subContent={
                <div className="flex items-center gap-1 text-muted-foreground mt-0.5">
                  <Smile className="h-3.5 w-3.5" />
                  <Meh className="h-3.5 w-3.5" />
                  <Frown className="h-3.5 w-3.5" />
                </div>
              }
              gridClass={gridColsClass}
            >
              {columns.map((col, idx) => (
                <div key={idx} className="flex items-center gap-1 pr-1">
                  <div className="flex-1 min-w-0">
                    <InlineSheetCell
                      label={`Trade ${idx + 1} — Emotion`}
                      value={col.emotions}
                      onChange={(v) => updateCol(idx, "emotions", v)}
                      placeholder="Calm, FOMO..."
                    />
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0 pr-1" title="Mood Rating (1-5)">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() =>
                          updateCol(
                            idx,
                            "psychologyRating",
                            col.psychologyRating === rating ? null : rating
                          )
                        }
                        className={`h-5 w-5 rounded text-[10px] font-bold transition cursor-pointer ${col.psychologyRating && col.psychologyRating >= rating
                          ? "bg-foreground text-background"
                          : "text-muted-foreground/50 hover:text-foreground"
                          }`}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </SheetRow>

            {/* Row 19: Screenshot (Yes / No) */}
            <SheetRow icon={Camera} label="Screenshot (Yes / No)" gridClass={gridColsClass}>
              {columns.map((col, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setScreenshotModalCol(idx)}
                  className="flex h-full min-h-[34px] w-full items-center justify-between px-2.5 py-1 text-left text-sm hover:bg-foreground/[0.04] cursor-pointer"
                >
                  <span
                    className={
                      col.screenshots.length > 0
                        ? "font-semibold text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground"
                    }
                  >
                    {col.screenshots.length > 0
                      ? `Yes (${col.screenshots.length})`
                      : "No — Click to attach"}
                  </span>
                  <Camera className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              ))}
            </SheetRow>

            {/* Additional Existing Fields Toggle Band */}
            <div className="border-t border-foreground/30 bg-muted/40">
              <button
                type="button"
                onClick={() => setShowExtraFields((v) => !v)}
                className="flex w-full items-center justify-between px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5" />
                  Additional Journal Fields (Technique, Fees, Review, Tags, Notes &amp; Custom Fields)
                </span>
                {showExtraFields ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </div>

            {showExtraFields && (
              <>
                <SheetRow label="Technique / Setup" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <InlineSheetCell
                      key={idx}
                      label={`Trade ${idx + 1} — Technique / Setup`}
                      type="select"
                      options={techniqueOptions}
                      value={col.techniqueId}
                      onChange={(v) => updateCol(idx, "techniqueId", v)}
                      allowLongModal={false}
                    />
                  ))}
                </SheetRow>

                <SheetRow label="Exit Date & Time" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <InlineSheetCell
                      key={idx}
                      label={`Trade ${idx + 1} — Exit Date`}
                      type="text"
                      value={col.exitDate}
                      onChange={(v) => updateCol(idx, "exitDate", v)}
                      placeholder="YYYY-MM-DD HH:MM"
                      allowLongModal={false}
                    />
                  ))}
                </SheetRow>

                <SheetRow label="Fees ($)" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <InlineSheetCell
                      key={idx}
                      label={`Trade ${idx + 1} — Fees`}
                      type="number"
                      value={col.fees}
                      onChange={(v) => updateCol(idx, "fees", v)}
                      placeholder="0.00"
                      allowLongModal={false}
                    />
                  ))}
                </SheetRow>

                <SheetRow label="What Went Well" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <InlineSheetCell
                      key={idx}
                      label={`Trade ${idx + 1} — What Went Well`}
                      value={col.whatWentWell}
                      onChange={(v) => updateCol(idx, "whatWentWell", v)}
                      placeholder="Click to write..."
                    />
                  ))}
                </SheetRow>

                <SheetRow label="What To Improve" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <InlineSheetCell
                      key={idx}
                      label={`Trade ${idx + 1} — What To Improve`}
                      value={col.whatToImprove}
                      onChange={(v) => updateCol(idx, "whatToImprove", v)}
                      placeholder="Click to write..."
                    />
                  ))}
                </SheetRow>

                <SheetRow label="Tags (comma sep.)" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <InlineSheetCell
                      key={idx}
                      label={`Trade ${idx + 1} — Tags`}
                      value={col.tagsText}
                      onChange={(v) => updateCol(idx, "tagsText", v)}
                      placeholder="A+ Setup, NY Open"
                    />
                  ))}
                </SheetRow>

                <SheetRow label="Detailed Notes" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <InlineSheetCell
                      key={idx}
                      label={`Trade ${idx + 1} — Detailed Notes`}
                      value={col.notes}
                      onChange={(v) => updateCol(idx, "notes", v)}
                      placeholder="Click to write full notes..."
                    />
                  ))}
                </SheetRow>

                <SheetRow label="Public Stats" gridClass={gridColsClass}>
                  {columns.map((col, idx) => (
                    <div key={idx} className="flex items-center gap-2 px-2.5 py-1.5">
                      <Switch
                        checked={col.includeInPublicStats}
                        onCheckedChange={(v) => updateCol(idx, "includeInPublicStats", v)}
                      />
                      <span className="text-xs text-muted-foreground">
                        {col.includeInPublicStats ? "Included" : "Hidden"}
                      </span>
                    </div>
                  ))}
                </SheetRow>

                <SheetRow label="Custom Fields" gridClass={gridColsClass}>
                  {columns.map((col, idx) => {
                    const count = Object.keys(col.extraCustomFields).length;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCustomFieldsModalCol(idx)}
                        className="flex h-full min-h-[34px] w-full items-center justify-between px-2.5 py-1 text-left text-xs text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground cursor-pointer"
                      >
                        <span>
                          {count > 0 ? `${count} custom field(s)...` : "Click to add custom fields"}
                        </span>
                      </button>
                    );
                  })}
                </SheetRow>
              </>
            )}
          </div>
        </div>

        {/* Bottom 3-Column Section (Image 1: DAILY SUMMARY | PSYCHOLOGY CHECK | LEARNING & PLAN) */}
        <div className="grid gap-4 md:grid-cols-3">
          {/* Left Box: DAILY SUMMARY */}
          <div className="rounded border border-border p-4 space-y-3">
            <div className="rounded-sm bg-primary px-3 py-1.5 text-center text-xs font-bold uppercase tracking-wider text-primary-foreground">
              DAILY SUMMARY
            </div>
            <div className="space-y-2 text-xs">
              {[
                { label: "Total Trades :", value: dailySummary.totalTrades },
                { label: "Winning Trades :", value: dailySummary.winningTrades },
                { label: "Losing Trades :", value: dailySummary.losingTrades },
                { label: "Win Rate :", value: dailySummary.winRate },
                { label: "Total Profit / Loss :", value: dailySummary.totalPnl },
                { label: "Best Trade :", value: dailySummary.bestTrade },
                { label: "Worst Trade :", value: dailySummary.worstTrade },
              ].map((row) => (
                <div key={row.label} className="flex items-end justify-between gap-2">
                  <span className="shrink-0 font-medium">{row.label}</span>
                  <span className="flex-1 truncate border-b border-foreground/40 pb-0.5 text-right font-mono font-semibold">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Center Box: PSYCHOLOGY CHECK */}
          <div className="rounded border border-border p-4 space-y-3">
            <div className="rounded-sm bg-primary px-3 py-1.5 text-center text-xs font-bold uppercase tracking-wider text-primary-foreground">
              PSYCHOLOGY CHECK
            </div>
            <div className="space-y-3 pt-1 text-sm">
              {[
                { label: "Rules Followed", checked: rulesFollowed, set: setRulesFollowed },
                { label: "No Revenge Trading", checked: noRevengeTrading, set: setNoRevengeTrading },
                {
                  label: "Risk Management Followed",
                  checked: riskMgmtFollowed,
                  set: setRiskMgmtFollowed,
                },
                {
                  label: "Patience Maintained",
                  checked: patienceMaintained,
                  set: setPatienceMaintained,
                },
                {
                  label: "Trades According To Plan",
                  checked: tradesAccordingToPlan,
                  set: setTradesAccordingToPlan,
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center gap-2.5 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.set(e.target.checked)}
                    className="h-4 w-4 rounded border-foreground/50 accent-foreground cursor-pointer"
                  />
                  <span className="text-sm">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Right Column: TODAY'S BASICS LEARNING + PLAN FOR TOMORROW */}
          <div className="flex flex-col gap-4">
            <div className="flex-1 rounded border border-border overflow-hidden flex flex-col">
              <div className="bg-primary px-3 py-1.5 text-center text-xs font-bold uppercase tracking-wider text-primary-foreground">
                TODAY&apos;S BASICS LEARNING
              </div>
              <InlineSheetCell
                label="Today's Basics Learning"
                variant="box"
                value={todaysBasicsLearning}
                onChange={setTodaysBasicsLearning}
                placeholder="Click to record today's key trading lesson..."
                modalThreshold={45}
                ellipsisThreshold={40}
                className="flex-1"
              />
            </div>

            <div className="flex-1 rounded border border-border overflow-hidden flex flex-col">
              <div className="bg-primary px-3 py-1.5 text-center text-xs font-bold uppercase tracking-wider text-primary-foreground">
                PLAN FOR TOMORROW
              </div>
              <InlineSheetCell
                label="Plan For Tomorrow"
                variant="box"
                value={planForTomorrow}
                onChange={setPlanForTomorrow}
                placeholder="Click to write tomorrow's game plan..."
                modalThreshold={45}
                ellipsisThreshold={40}
                className="flex-1"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mx-auto flex max-w-5xl items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          <Save className="h-4 w-4" />
          {submitting
            ? "Saving Journal..."
            : isEditMode
              ? "Update Trade Journal"
              : "Save Trading Journal"}
        </Button>
      </div>

      {/* Screenshot Upload Modal per Trade Column */}
      <Dialog
        open={screenshotModalCol !== null}
        onOpenChange={(open) => !open && setScreenshotModalCol(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {screenshotModalCol !== null
                ? `Trade ${screenshotModalCol + 1} — Chart Screenshots (Supabase Storage)`
                : "Chart Screenshots"}
            </DialogTitle>
          </DialogHeader>
          {screenshotModalCol !== null && (
            <ScreenshotPicker
              value={columns[screenshotModalCol].screenshots}
              onChange={(items) => updateCol(screenshotModalCol, "screenshots", items)}
            />
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setScreenshotModalCol(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Custom Fields Modal per Trade Column */}
      <Dialog
        open={customFieldsModalCol !== null}
        onOpenChange={(open) => !open && setCustomFieldsModalCol(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {customFieldsModalCol !== null
                ? `Trade ${customFieldsModalCol + 1} — Custom Fields`
                : "Custom Fields"}
            </DialogTitle>
          </DialogHeader>
          {customFieldsModalCol !== null && (
            <CustomFieldsEditor
              value={columns[customFieldsModalCol].extraCustomFields}
              onChange={(next) => updateCol(customFieldsModalCol, "extraCustomFields", next)}
            />
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setCustomFieldsModalCol(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}

function SheetRow({
  icon: Icon,
  label,
  subContent,
  gridClass,
  children,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  subContent?: React.ReactNode;
  gridClass: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`grid ${gridClass} border-t border-foreground/20 divide-x divide-foreground/20 items-stretch`}
    >
      <div className="flex flex-col justify-center bg-muted/25 px-3 py-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold">
          {Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-foreground/80" />}
          <span>{label}</span>
        </div>
        {subContent}
      </div>
      {children}
    </div>
  );
}
