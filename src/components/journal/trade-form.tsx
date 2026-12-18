"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calculator, Save, X } from "lucide-react";
import { toast } from "sonner";
import { tradeSchema, type TradeFormInput, type TradeParsedInput } from "@/lib/schemas/trade";
import { createTradeAction, updateTradeAction } from "@/lib/actions/trades";
import { MARKET_TYPES, TRADING_SESSIONS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { ScreenshotPicker, type SelectedScreenshotItem } from "./screenshot-picker";
import { CustomFieldsEditor } from "./custom-fields-editor";
import type { Strategy, Technique, Trade } from "@/types/database";

interface TradeFormProps {
  initialTrade?: Trade | null;
  strategies: Pick<Strategy, "id" | "title">[];
  techniques: Pick<Technique, "id" | "title">[];
}

function toDatetimeLocal(iso?: string | null): string {
  if (!iso) return new Date().toISOString().slice(0, 16);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function TradeForm({ initialTrade, strategies, techniques }: TradeFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);
  const [tagInput, setTagInput] = React.useState("");
  const [screenshots, setScreenshots] = React.useState<SelectedScreenshotItem[]>(
    () =>
      initialTrade?.screenshots?.map((s, idx) => ({
        media_file_id: s.media_file_id,
        label: s.label ?? "",
        sort_order: s.sort_order ?? idx,
        previewUrl: s.media_file?.url,
        fileName: s.media_file?.file_name,
      })) ?? []
  );

  const form = useForm<TradeParsedInput>({
    resolver: zodResolver(tradeSchema),
    defaultValues: {
      trade_date: toDatetimeLocal(initialTrade?.trade_date),
      exit_date: initialTrade?.exit_date ? toDatetimeLocal(initialTrade.exit_date) : "",
      symbol: initialTrade?.symbol ?? "",
      market_type: initialTrade?.market_type ?? "forex",
      direction: initialTrade?.direction ?? "long",
      entry_price: initialTrade?.entry_price ?? 0,
      exit_price: initialTrade?.exit_price ?? null,
      stop_loss: initialTrade?.stop_loss ?? null,
      take_profit: initialTrade?.take_profit ?? null,
      position_size: initialTrade?.position_size ?? null,
      risk_amount: initialTrade?.risk_amount ?? null,
      risk_percent: initialTrade?.risk_percent ?? null,
      result: initialTrade?.result ?? "open",
      pnl_amount: initialTrade?.pnl_amount ?? null,
      pnl_percent: initialTrade?.pnl_percent ?? null,
      r_multiple: initialTrade?.r_multiple ?? null,
      fees: initialTrade?.fees ?? 0,
      strategy_id: initialTrade?.strategy_id ?? "",
      technique_id: initialTrade?.technique_id ?? "",
      session: initialTrade?.session ?? "",
      emotions: initialTrade?.emotions ?? "",
      psychology_rating: initialTrade?.psychology_rating ?? null,
      what_went_well: initialTrade?.what_went_well ?? "",
      what_to_improve: initialTrade?.what_to_improve ?? "",
      notes: initialTrade?.notes ?? "",
      include_in_public_stats: initialTrade?.include_in_public_stats ?? true,
      tag_names: initialTrade?.tags?.map((t) => t.name) ?? [],
      screenshots: [],
      custom_fields: initialTrade?.custom_fields ?? {},
    },
  });

  const tags = form.watch("tag_names") ?? [];

  function addTag() {
    const clean = tagInput.trim();
    if (!clean || tags.includes(clean)) {
      setTagInput("");
      return;
    }
    form.setValue("tag_names", [...tags, clean]);
    setTagInput("");
  }

  function removeTag(tag: string) {
    form.setValue(
      "tag_names",
      tags.filter((t) => t !== tag)
    );
  }

  function autoCalculateR() {
    const entry = Number(form.getValues("entry_price"));
    const exit = Number(form.getValues("exit_price"));
    const sl = Number(form.getValues("stop_loss"));
    const dir = form.getValues("direction");
    if (!entry || !exit || !sl) {
      toast.info("Enter Entry, Exit, and Stop Loss prices to auto-calculate R-multiple.");
      return;
    }
    const riskDist = Math.abs(entry - sl);
    if (riskDist === 0) return;
    const rewardDist = dir === "long" ? exit - entry : entry - exit;
    const r = Number((rewardDist / riskDist).toFixed(2));
    form.setValue("r_multiple", r);

    const riskPct = Number(form.getValues("risk_percent"));
    if (riskPct > 0) {
      form.setValue("pnl_percent", Number((r * riskPct).toFixed(2)));
    }
    const riskAmt = Number(form.getValues("risk_amount"));
    if (riskAmt > 0) {
      form.setValue("pnl_amount", Number((r * riskAmt).toFixed(2)));
    }
    toast.success(`Calculated R-Multiple: ${r >= 0 ? "+" : ""}${r}R`);
  }

  async function onSubmit(values: TradeParsedInput) {
    setSubmitting(true);
    try {
      const payload: TradeFormInput = {
        ...values,
        trade_date: new Date(values.trade_date).toISOString(),
        exit_date: values.exit_date ? new Date(values.exit_date).toISOString() : null,
        screenshots: screenshots.map((s, idx) => ({
          media_file_id: s.media_file_id,
          label: s.label,
          sort_order: idx,
        })),
      };

      const res = initialTrade
        ? await updateTradeAction(initialTrade.id, payload)
        : await createTradeAction(payload);

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Trade saved.");
      router.push(`/dashboard/journal/${res.data.id}`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      {/* Execution Details */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Execution Details</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={autoCalculateR}>
            <Calculator className="h-4 w-4" /> Auto-Calc R &amp; P&amp;L
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField
            label="Pair / Symbol"
            required
            error={form.formState.errors.symbol?.message}
          >
            <Input placeholder="EURUSD, BTCUSDT, NQ..." {...form.register("symbol")} />
          </FormField>

          <FormField label="Direction" required>
            <Controller
              control={form.control}
              name="direction"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="long">Long (Buy)</SelectItem>
                    <SelectItem value="short">Short (Sell)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Result" required>
            <Controller
              control={form.control}
              name="result"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="win">Win</SelectItem>
                    <SelectItem value="loss">Loss</SelectItem>
                    <SelectItem value="be">Breakeven (BE)</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Market Type">
            <Controller
              control={form.control}
              name="market_type"
              render={({ field }) => (
                <Select value={field.value || "forex"} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MARKET_TYPES.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Entry Date & Time" required>
            <Input type="datetime-local" {...form.register("trade_date")} />
          </FormField>

          <FormField label="Exit Date & Time">
            <Input type="datetime-local" {...form.register("exit_date")} />
          </FormField>

          <FormField label="Session">
            <Controller
              control={form.control}
              name="session"
              render={({ field }) => (
                <Select
                  value={field.value || "__none"}
                  onValueChange={(v) => field.onChange(v === "__none" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select session" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">None</SelectItem>
                    {TRADING_SESSIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Strategy Used">
            <Controller
              control={form.control}
              name="strategy_id"
              render={({ field }) => (
                <Select
                  value={field.value || "__none"}
                  onValueChange={(v) => field.onChange(v === "__none" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Link strategy" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">No Strategy</SelectItem>
                    {strategies.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Technique / Setup">
            <Controller
              control={form.control}
              name="technique_id"
              render={({ field }) => (
                <Select
                  value={field.value || "__none"}
                  onValueChange={(v) => field.onChange(v === "__none" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Link technique" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">No Technique</SelectItem>
                    {techniques.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField label="Entry Price" required error={form.formState.errors.entry_price?.message}>
            <Input type="number" step="any" {...form.register("entry_price")} />
          </FormField>

          <FormField label="Exit Price">
            <Input type="number" step="any" {...form.register("exit_price")} />
          </FormField>

          <FormField label="Stop Loss">
            <Input type="number" step="any" {...form.register("stop_loss")} />
          </FormField>

          <FormField label="Take Profit">
            <Input type="number" step="any" {...form.register("take_profit")} />
          </FormField>

          <FormField label="Position Size">
            <Input type="number" step="any" {...form.register("position_size")} />
          </FormField>

          <FormField label="Risk Amount ($)">
            <Input type="number" step="any" {...form.register("risk_amount")} />
          </FormField>

          <FormField label="Risk %">
            <Input type="number" step="any" placeholder="1.0" {...form.register("risk_percent")} />
          </FormField>

          <FormField label="P&L Amount ($)">
            <Input type="number" step="any" {...form.register("pnl_amount")} />
          </FormField>

          <FormField label="P&L Percent (%)">
            <Input type="number" step="any" {...form.register("pnl_percent")} />
          </FormField>

          <FormField label="R-Multiple">
            <Input type="number" step="any" placeholder="2.5" {...form.register("r_multiple")} />
          </FormField>

          <FormField label="Fees / Commission ($)">
            <Input type="number" step="any" {...form.register("fees")} />
          </FormField>
        </CardContent>
      </Card>

      {/* Psychology & Review */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Psychology, Tags &amp; Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Emotions / Mindset">
              <Input
                placeholder="Calm, patient, FOMO, hesitant..."
                {...form.register("emotions")}
              />
            </FormField>
            <FormField label="Psychology Rating (1-5)">
              <Controller
                control={form.control}
                name="psychology_rating"
                render={({ field }) => (
                  <Select
                    value={field.value ? String(field.value) : "__none"}
                    onValueChange={(v) => field.onChange(v === "__none" ? null : Number(v))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Rate discipline (1-5)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Unrated</SelectItem>
                      <SelectItem value="5">5 - Peak Discipline</SelectItem>
                      <SelectItem value="4">4 - Solid Execution</SelectItem>
                      <SelectItem value="3">3 - Neutral</SelectItem>
                      <SelectItem value="2">2 - Emotional Friction</SelectItem>
                      <SelectItem value="1">1 - Tilted / Rule Break</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="What Went Well">
              <Textarea
                rows={3}
                placeholder="Waited for confirmation candle, respected invalidation..."
                {...form.register("what_went_well")}
              />
            </FormField>
            <FormField label="What To Improve">
              <Textarea
                rows={3}
                placeholder="Trimmed too early, refine entry limit placement..."
                {...form.register("what_to_improve")}
              />
            </FormField>
          </div>

          <FormField label="Tags">
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Add tag (e.g. A+ Setup, NY Open, News) and press Enter"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                />
                <Button type="button" variant="secondary" onClick={addTag}>
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="gap-1">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-0.5 hover:text-destructive cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </FormField>

          <FormField label="Detailed Trade Notes">
            <Controller
              control={form.control}
              name="notes"
              render={({ field }) => (
                <RichTextEditor value={field.value ?? ""} onChange={field.onChange} />
              )}
            />
          </FormField>

          <Controller
            control={form.control}
            name="custom_fields"
            render={({ field }) => (
              <CustomFieldsEditor
                value={field.value ?? {}}
                onChange={(next) => field.onChange(next)}
              />
            )}
          />

          <div className="flex items-center gap-3 rounded-lg border p-3">
            <Controller
              control={form.control}
              name="include_in_public_stats"
              render={({ field }) => (
                <Switch
                  id="include-public"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <div>
              <Label htmlFor="include-public" className="cursor-pointer">
                Include in Public Portfolio Statistics
              </Label>
              <p className="text-xs text-muted-foreground">
                Turn off for demo/backtest trades you want excluded from your public equity curve.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Screenshots (Supabase Storage) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chart Screenshots (Supabase Storage)</CardTitle>
        </CardHeader>
        <CardContent>
          <ScreenshotPicker value={screenshots} onChange={setScreenshots} />
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          <Save className="h-4 w-4" />
          {submitting ? "Saving Trade..." : initialTrade ? "Update Trade" : "Save Trade"}
        </Button>
      </div>
    </form>
  );
}
