import { z } from "zod";
import type { CustomFieldsMap } from "@/types/common";

const optionalNumber = z.preprocess(
  (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
  z.number().finite().nullable()
);

export const tradeScreenshotInputSchema = z.object({
  media_file_id: z.string().uuid(),
  label: z.string().max(120).optional().default(""),
  sort_order: z.number().int().min(0).default(0),
});

export const tradeSchema = z.object({
  trade_date: z.string().min(1, "Trade date is required."),
  exit_date: z.string().optional().nullable(),
  symbol: z
    .string()
    .trim()
    .min(1, "Symbol / Pair is required.")
    .max(30)
    .transform((s) => s.toUpperCase()),
  market_type: z.string().max(40).optional().default("forex"),
  direction: z.enum(["long", "short"]),
  entry_price: z.coerce.number().finite("Entry price must be a valid number."),
  exit_price: optionalNumber.optional(),
  stop_loss: optionalNumber.optional(),
  take_profit: optionalNumber.optional(),
  position_size: optionalNumber.optional(),
  risk_amount: optionalNumber.optional(),
  risk_percent: optionalNumber.optional(),
  result: z.enum(["win", "loss", "be", "open"]).default("open"),
  pnl_amount: optionalNumber.optional(),
  pnl_percent: optionalNumber.optional(),
  r_multiple: optionalNumber.optional(),
  fees: optionalNumber.optional(),
  strategy_id: z.string().uuid().optional().nullable().or(z.literal("")),
  technique_id: z.string().uuid().optional().nullable().or(z.literal("")),
  session: z.string().max(40).optional().nullable(),
  emotions: z.string().max(500).optional().nullable(),
  psychology_rating: z
    .preprocess(
      (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
      z.number().int().min(1).max(5).nullable()
    )
    .optional(),
  what_went_well: z.string().max(2000).optional().nullable(),
  what_to_improve: z.string().max(2000).optional().nullable(),
  notes: z.string().max(20000).optional().nullable(),
  include_in_public_stats: z.boolean().default(true),
  tag_names: z.array(z.string().trim().min(1).max(40)).default([]),
  screenshots: z.array(tradeScreenshotInputSchema).default([]),
  custom_fields: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])).default({}),
});

export type TradeFormInput = z.input<typeof tradeSchema>;
export type TradeParsedInput = z.output<typeof tradeSchema>;

/** Typed keys stored inside trades.custom_fields for the Trading Journal Sheet & Daily Page */
export const SHEET_FIELD_KEYS = {
  day: "sheet_day",
  accountSize: "sheet_account_size",
  riskPerTrade: "sheet_risk_per_trade",
  reward: "sheet_reward",
  entryReason: "sheet_entry_reason",
  exitReason: "sheet_exit_reason",
  mistake: "sheet_mistake",
  lessonLearned: "sheet_lesson_learned",
  todaysBasicsLearning: "sheet_todays_basics_learning",
  planForTomorrow: "sheet_plan_for_tomorrow",
  rulesFollowed: "sheet_rules_followed",
  noRevengeTrading: "sheet_no_revenge_trading",
  riskManagementFollowed: "sheet_risk_management_followed",
  patienceMaintained: "sheet_patience_maintained",
  tradesAccordingToPlan: "sheet_trades_according_to_plan",
} as const;

export const RESERVED_SHEET_KEYS = new Set<string>(Object.values(SHEET_FIELD_KEYS));

export interface JournalSheetMeta {
  day: string;
  accountSize: string;
  riskPerTrade: string;
  reward: string;
  entryReason: string;
  exitReason: string;
  mistake: string;
  lessonLearned: string;
  todaysBasicsLearning: string;
  planForTomorrow: string;
  rulesFollowed: boolean;
  noRevengeTrading: boolean;
  riskManagementFollowed: boolean;
  patienceMaintained: boolean;
  tradesAccordingToPlan: boolean;
}

export function extractSheetMeta(customFields?: CustomFieldsMap | null): JournalSheetMeta {
  const cf = customFields ?? {};
  const str = (key: string) => (typeof cf[key] === "string" ? (cf[key] as string) : cf[key] != null ? String(cf[key]) : "");
  const bool = (key: string) => Boolean(cf[key]);

  return {
    day: str(SHEET_FIELD_KEYS.day),
    accountSize: str(SHEET_FIELD_KEYS.accountSize),
    riskPerTrade: str(SHEET_FIELD_KEYS.riskPerTrade),
    reward: str(SHEET_FIELD_KEYS.reward),
    entryReason: str(SHEET_FIELD_KEYS.entryReason),
    exitReason: str(SHEET_FIELD_KEYS.exitReason),
    mistake: str(SHEET_FIELD_KEYS.mistake),
    lessonLearned: str(SHEET_FIELD_KEYS.lessonLearned),
    todaysBasicsLearning: str(SHEET_FIELD_KEYS.todaysBasicsLearning),
    planForTomorrow: str(SHEET_FIELD_KEYS.planForTomorrow),
    rulesFollowed: bool(SHEET_FIELD_KEYS.rulesFollowed),
    noRevengeTrading: bool(SHEET_FIELD_KEYS.noRevengeTrading),
    riskManagementFollowed: bool(SHEET_FIELD_KEYS.riskManagementFollowed),
    patienceMaintained: bool(SHEET_FIELD_KEYS.patienceMaintained),
    tradesAccordingToPlan: bool(SHEET_FIELD_KEYS.tradesAccordingToPlan),
  };
}

export function extractUserCustomFields(customFields?: CustomFieldsMap | null): CustomFieldsMap {
  const out: CustomFieldsMap = {};
  for (const [k, v] of Object.entries(customFields ?? {})) {
    if (!RESERVED_SHEET_KEYS.has(k)) {
      out[k] = v;
    }
  }
  return out;
}
