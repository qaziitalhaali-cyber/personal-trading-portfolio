import type { PortfolioSectionConfig } from "@/types/portfolio";

/** 1 GB Supabase Storage Free Tier Quota in bytes */
export const STORAGE_QUOTA_BYTES = 1 * 1024 * 1024 * 1024;

/** Supabase Storage bucket name for trading media */
export const SUPABASE_STORAGE_BUCKET = "trading-media";

/** Maximum single upload size (15 MB) */
export const MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
] as const;

export const MEDIA_FOLDERS = [
  { value: "trades", label: "Trade Screenshots" },
  { value: "strategies", label: "Strategies" },
  { value: "techniques", label: "Techniques" },
  { value: "notes", label: "Learning Notes" },
  { value: "portfolio", label: "Portfolio Assets" },
  { value: "general", label: "General" },
] as const;

export const MARKET_TYPES = [
  { value: "forex", label: "Forex" },
  { value: "crypto", label: "Crypto" },
  { value: "stocks", label: "Stocks" },
  { value: "futures", label: "Futures" },
  { value: "indices", label: "Indices" },
  { value: "commodities", label: "Commodities" },
] as const;

export const TRADING_SESSIONS = [
  "Asia",
  "London",
  "New York",
  "London/NY Overlap",
  "After Hours",
] as const;

export const NOTE_CATEGORIES = [
  { value: "psychology", label: "Psychology" },
  { value: "technical", label: "Technical Analysis" },
  { value: "risk", label: "Risk Management" },
  { value: "lessons", label: "Lessons Learned" },
  { value: "macro", label: "Macro & Fundamentals" },
  { value: "general", label: "General" },
] as const;

export const STRATEGY_CATEGORIES = [
  { value: "trend_following", label: "Trend Following" },
  { value: "mean_reversion", label: "Mean Reversion" },
  { value: "breakout", label: "Breakout" },
  { value: "liquidity_smc", label: "Liquidity / SMC" },
  { value: "price_action", label: "Price Action" },
  { value: "scalping", label: "Scalping" },
  { value: "swing", label: "Swing Trading" },
  { value: "general", label: "General" },
] as const;

export const TECHNIQUE_CATEGORIES = [
  { value: "entry", label: "Entry Trigger" },
  { value: "exit", label: "Exit / Scale-Out" },
  { value: "price_action", label: "Price Action" },
  { value: "liquidity", label: "Liquidity / Structure" },
  { value: "orderflow", label: "Orderflow" },
  { value: "execution", label: "Execution" },
] as const;

export const VAULT_CATEGORIES = [
  { value: "broker", label: "Broker" },
  { value: "prop_firm", label: "Prop Firm" },
  { value: "exchange", label: "Crypto Exchange" },
  { value: "charting", label: "Charting / Tools" },
  { value: "other", label: "Other" },
] as const;

export const DEFAULT_SECTIONS_CONFIG: PortfolioSectionConfig[] = [
  {
    id: "hero",
    type: "hero",
    enabled: true,
    order: 0,
    title: "Hero",
    subtitle: "",
  },
  {
    id: "performance",
    type: "performance",
    enabled: true,
    order: 1,
    title: "Performance Summary",
    subtitle: "Verified statistics calculated directly from my trading journal",
  },
  {
    id: "equity_curve",
    type: "equity_curve",
    enabled: true,
    order: 2,
    title: "Equity Curve",
    subtitle: "Cumulative progression across logged live trades",
  },
  {
    id: "strategies",
    type: "strategies",
    enabled: true,
    order: 3,
    title: "Core Strategies",
    subtitle: "Structured playbooks deployed in live markets",
  },
  {
    id: "techniques",
    type: "techniques",
    enabled: false,
    order: 4,
    title: "Tactical Setups",
    subtitle: "Repeatable execution triggers and trade management nuances",
  },
  {
    id: "journey",
    type: "journey",
    enabled: true,
    order: 5,
    title: "Trading Journey",
    subtitle: "Milestones, breakthroughs, and lessons along the way",
  },
  {
    id: "learning",
    type: "learning",
    enabled: true,
    order: 6,
    title: "Learning Roadmap",
    subtitle: "Structured phases of continuous mastery",
  },
  {
    id: "contact",
    type: "contact",
    enabled: true,
    order: 7,
    title: "Connect",
    subtitle: "Open to thoughtful discussions around markets and systems",
  },
];
