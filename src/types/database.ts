import type { CustomFieldsMap } from "./common";
import type { PortfolioSectionConfig, SocialLink } from "./portfolio";

export type TradeDirection = "long" | "short";
export type TradeResult = "win" | "loss" | "be" | "open";
export type EntityStatus = "active" | "testing" | "retired";
export type PhaseStatus = "planned" | "in_progress" | "completed";
export type EquityCurveMode = "percent" | "r_multiple" | "currency";

export type MediaFolder =
  | "trades"
  | "strategies"
  | "techniques"
  | "notes"
  | "portfolio"
  | "general";

export interface Profile {
  id: string;
  full_name: string;
  display_title: string;
  bio: string | null;
  avatar_media_id: string | null;
  timezone: string;
  default_currency: string;
  account_starting_balance: number;
  created_at: string;
  updated_at: string;
}

export interface MediaFile {
  id: string;
  user_id: string;
  r2_key: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  folder: MediaFolder;
  is_public: boolean;
  alt_text: string | null;
  created_at: string;
  updated_at: string;
  /** Resolved at runtime (public R2 URL or presigned URL) */
  url?: string;
}

export interface PortfolioSettings {
  id: string;
  user_id: string;
  site_title: string;
  meta_description: string | null;
  hero_name: string;
  hero_title: string;
  hero_intro: string;
  hero_cta_label: string | null;
  about_heading: string | null;
  about_content: string | null;
  show_dollar_pnl: boolean;
  show_win_rate: boolean;
  show_profit_factor: boolean;
  show_total_trades: boolean;
  show_avg_rr: boolean;
  show_equity_curve: boolean;
  equity_curve_mode: EquityCurveMode;
  sections_config: PortfolioSectionConfig[];
  contact_email: string | null;
  social_links: SocialLink[];
  footer_text: string | null;
  created_at: string;
  updated_at: string;
}

export interface Strategy {
  id: string;
  user_id: string;
  title: string;
  slug: string;
  summary: string | null;
  description: string | null;
  rules: string[];
  entry_criteria: string | null;
  exit_criteria: string | null;
  risk_management: string | null;
  examples: string | null;
  timeframes: string[];
  markets: string[];
  cover_media_id: string | null;
  gallery_media_ids: string[];
  status: EntityStatus;
  is_public: boolean;
  display_order: number;
  custom_fields: CustomFieldsMap;
  created_at: string;
  updated_at: string;
  cover_url?: string | null;
}

export interface Technique {
  id: string;
  user_id: string;
  strategy_id: string | null;
  title: string;
  category: string;
  description: string | null;
  setup_conditions: string | null;
  execution_steps: string[];
  invalidation_rules: string | null;
  cover_media_id: string | null;
  status: EntityStatus;
  is_public: boolean;
  display_order: number;
  custom_fields: CustomFieldsMap;
  created_at: string;
  updated_at: string;
  strategy?: { id: string; title: string } | null;
  cover_url?: string | null;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface TradeScreenshot {
  id: string;
  user_id: string;
  trade_id: string;
  media_file_id: string;
  label: string | null;
  sort_order: number;
  created_at: string;
  media_file?: MediaFile;
}

export interface Trade {
  id: string;
  user_id: string;
  strategy_id: string | null;
  technique_id: string | null;
  trade_date: string;
  exit_date: string | null;
  symbol: string;
  market_type: string | null;
  direction: TradeDirection;
  entry_price: number;
  exit_price: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  position_size: number | null;
  risk_amount: number | null;
  risk_percent: number | null;
  result: TradeResult;
  pnl_amount: number | null;
  pnl_percent: number | null;
  r_multiple: number | null;
  fees: number | null;
  session: string | null;
  emotions: string | null;
  psychology_rating: number | null;
  what_went_well: string | null;
  what_to_improve: string | null;
  notes: string | null;
  include_in_public_stats: boolean;
  custom_fields: CustomFieldsMap;
  created_at: string;
  updated_at: string;
  strategy?: { id: string; title: string } | null;
  technique?: { id: string; title: string } | null;
  screenshots?: TradeScreenshot[];
  tags?: Tag[];
}

export interface LearningObjective {
  text: string;
  completed: boolean;
}

export interface LearningPhase {
  id: string;
  user_id: string;
  phase_number: number;
  title: string;
  description: string | null;
  objectives: LearningObjective[];
  status: PhaseStatus;
  progress_percent: number;
  start_date: string | null;
  end_date: string | null;
  is_public: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface LearningNote {
  id: string;
  user_id: string;
  phase_id: string | null;
  title: string;
  category: string;
  content: string;
  attachment_media_ids: string[];
  is_pinned: boolean;
  custom_fields: CustomFieldsMap;
  created_at: string;
  updated_at: string;
  phase?: { id: string; title: string } | null;
}

export interface JourneyHighlight {
  id: string;
  user_id: string;
  milestone_date: string;
  title: string;
  description: string | null;
  badge: string | null;
  is_public: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface VaultEntryRow {
  id: string;
  user_id: string;
  title: string;
  category: string;
  username: string;
  encrypted_password: string;
  encryption_iv: string;
  key_version: number;
  url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DecryptedVaultEntry {
  id: string;
  title: string;
  category: string;
  username: string;
  password: string;
  url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
