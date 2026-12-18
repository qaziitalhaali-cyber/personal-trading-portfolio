import type {
  JourneyHighlight,
  LearningPhase,
  PortfolioSettings,
  Strategy,
  Technique,
} from "./database";

export type PortfolioSectionType =
  | "hero"
  | "performance"
  | "equity_curve"
  | "strategies"
  | "techniques"
  | "journey"
  | "learning"
  | "contact";

export interface PortfolioSectionConfig {
  id: string;
  type: PortfolioSectionType;
  enabled: boolean;
  order: number;
  title: string;
  subtitle?: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface PublicTradingStats {
  total_trades: number | null;
  win_rate: number | null;
  profit_factor: number | null;
  avg_r_multiple: number | null;
  total_pnl_percent: number | null;
  total_pnl_amount: number | null;
  wins: number | null;
  losses: number | null;
  breakeven: number | null;
}

export interface EquityCurvePoint {
  point_date: string;
  cumulative_value: number;
  trade_count: number;
}

export interface PublicPortfolioData {
  settings: PortfolioSettings;
  stats: PublicTradingStats;
  equityCurve: EquityCurvePoint[];
  strategies: Strategy[];
  techniques: Technique[];
  highlights: JourneyHighlight[];
  learningPhases: LearningPhase[];
  isConfigured: boolean;
}
