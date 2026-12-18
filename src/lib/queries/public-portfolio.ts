import "server-only";
import { createClient as createPublicSupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { DEFAULT_SECTIONS_CONFIG } from "@/lib/constants";
import { extractEmbeddedMediaIds } from "@/lib/schemas/strategy";
import { createSupabaseSignedViewUrl } from "@/lib/storage/supabase-storage";
import type {
  JourneyHighlight,
  LearningPhase,
  PortfolioSettings,
  Strategy,
  Technique,
} from "@/types/database";
import type {
  EquityCurvePoint,
  PublicPortfolioData,
  PublicTradingStats,
} from "@/types/portfolio";

const FALLBACK_SETTINGS: PortfolioSettings = {
  id: "default",
  user_id: "default",
  site_title: "Trading Journey Portfolio",
  meta_description:
    "Dynamic personal trading portfolio powered by Next.js 15 and Supabase.",
  hero_name: "Personal Trading Journey",
  hero_title: "Systematic & Discretionary Market Operator",
  hero_intro:
    "Connect your Supabase database and customize every section, performance metric, strategy playbook, and roadmap phase live from your private dashboard.",
  hero_cta_label: "Explore Performance",
  about_heading: "About My Journey",
  about_content: "",
  show_dollar_pnl: false,
  show_win_rate: true,
  show_profit_factor: true,
  show_total_trades: true,
  show_avg_rr: true,
  show_equity_curve: true,
  equity_curve_mode: "percent",
  sections_config: DEFAULT_SECTIONS_CONFIG,
  contact_email: "",
  social_links: [],
  footer_text: "Built with discipline, data, and strict risk management.",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const EMPTY_STATS: PublicTradingStats = {
  total_trades: 0,
  win_rate: null,
  profit_factor: null,
  avg_r_multiple: null,
  total_pnl_percent: 0,
  total_pnl_amount: null,
  wins: 0,
  losses: 0,
  breakeven: 0,
};

export async function getPublicPortfolioData(): Promise<PublicPortfolioData> {
  if (!isSupabaseConfigured()) {
    return {
      settings: FALLBACK_SETTINGS,
      stats: EMPTY_STATS,
      equityCurve: [],
      strategies: [],
      techniques: [],
      highlights: [],
      learningPhases: [],
      isConfigured: false,
    };
  }

  try {
    const supabase = createPublicSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const [
      settingsRes,
      statsRes,
      curveRes,
      strategiesRes,
      techniquesRes,
      highlightsRes,
      phasesRes,
    ] = await Promise.all([
      supabase.from("portfolio_settings").select("*").limit(1).maybeSingle(),
      supabase.rpc("get_public_trading_stats"),
      supabase.rpc("get_public_equity_curve"),
      supabase
        .from("strategies")
        .select("*, cover:media_files!strategies_cover_media_id_fkey(r2_key, is_public)")
        .eq("is_public", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("techniques")
        .select("*, strategy:strategies(id, title)")
        .eq("is_public", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("journey_highlights")
        .select("*")
        .eq("is_public", true)
        .order("milestone_date", { ascending: false }),
      supabase
        .from("learning_phases")
        .select("*")
        .eq("is_public", true)
        .order("phase_number", { ascending: true }),
    ]);

    const settings: PortfolioSettings = settingsRes.data
      ? {
          ...(settingsRes.data as PortfolioSettings),
          sections_config:
            Array.isArray(settingsRes.data.sections_config) &&
            settingsRes.data.sections_config.length > 0
              ? settingsRes.data.sections_config
              : DEFAULT_SECTIONS_CONFIG,
        }
      : FALLBACK_SETTINGS;

    const rawStrategies = (strategiesRes.data ?? []) as Array<
      Strategy & { cover?: { r2_key: string; is_public: boolean } | null }
    >;

    // Resolve all embedded media://<id> tokens across public strategies in one batch
    const allEmbeddedIds = Array.from(
      new Set(
        rawStrategies.flatMap((s) => [
          ...(s.gallery_media_ids ?? []),
          ...extractEmbeddedMediaIds(s.description ?? ""),
        ])
      )
    );

    const signedMediaMap = new Map<string, string>();
    if (allEmbeddedIds.length > 0) {
      const { data: publicMedia } = await supabase
        .from("media_files")
        .select("id, r2_key")
        .in("id", allEmbeddedIds)
        .eq("is_public", true);

      await Promise.all(
        (publicMedia ?? []).map(async (m) => {
          const signed = await createSupabaseSignedViewUrl(supabase, m.r2_key, 3600);
          if (signed) signedMediaMap.set(m.id, signed);
        })
      );
    }

    const strategies: Strategy[] = await Promise.all(
      rawStrategies.map(async (s) => {
        const resolvedDescription = (s.description ?? "").replace(
          /media:\/\/([0-9a-fA-F-]{36})/g,
          (full, id: string) => signedMediaMap.get(id) ?? full
        );

        return {
          ...s,
          description: resolvedDescription,
          cover_url: s.cover?.is_public
            ? await createSupabaseSignedViewUrl(supabase, s.cover.r2_key, 3600)
            : null,
        };
      })
    );

    return {
      settings,
      stats: (statsRes.data as PublicTradingStats) ?? EMPTY_STATS,
      equityCurve: ((curveRes.data ?? []) as EquityCurvePoint[]).map((p) => ({
        point_date: p.point_date,
        cumulative_value: Number(p.cumulative_value),
        trade_count: Number(p.trade_count),
      })),
      strategies,
      techniques: (techniquesRes.data ?? []) as Technique[],
      highlights: (highlightsRes.data ?? []) as JourneyHighlight[],
      learningPhases: (phasesRes.data ?? []) as LearningPhase[],
      isConfigured: true,
    };
  } catch (err) {
    console.error("Failed to fetch public portfolio data:", err);
    return {
      settings: FALLBACK_SETTINGS,
      stats: EMPTY_STATS,
      equityCurve: [],
      strategies: [],
      techniques: [],
      highlights: [],
      learningPhases: [],
      isConfigured: false,
    };
  }
}
