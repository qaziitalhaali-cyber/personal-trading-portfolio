-- ==============================================================================
-- Migration 002: Row Level Security (RLS) & Public Aggregation RPCs
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.techniques ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_screenshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journey_highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passwords ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- OWNER FULL ACCESS POLICIES (Authenticated User Only)
-- ==============================================================================
CREATE POLICY "Owner full access on profiles" ON public.profiles
  FOR ALL TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Owner full access on media_files" ON public.media_files
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on portfolio_settings" ON public.portfolio_settings
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on strategies" ON public.strategies
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on techniques" ON public.techniques
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on trades" ON public.trades
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on trade_screenshots" ON public.trade_screenshots
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on tags" ON public.tags
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on trade_tags" ON public.trade_tags
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.trades t WHERE t.id = trade_id AND t.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.trades t WHERE t.id = trade_id AND t.user_id = auth.uid()));

CREATE POLICY "Owner full access on learning_phases" ON public.learning_phases
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on learning_notes" ON public.learning_notes
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on journey_highlights" ON public.journey_highlights
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner full access on passwords" ON public.passwords
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- STRICT PUBLIC (anon) READ POLICIES — PUBLIC PORTFOLIO DATA ONLY
-- trades, trade_screenshots, learning_notes, tags, passwords have ZERO anon policies.
-- ==============================================================================
CREATE POLICY "Public can read portfolio settings" ON public.portfolio_settings
  FOR SELECT TO anon USING (true);

CREATE POLICY "Public can read public strategies" ON public.strategies
  FOR SELECT TO anon USING (is_public = true);

CREATE POLICY "Public can read public techniques" ON public.techniques
  FOR SELECT TO anon USING (is_public = true);

CREATE POLICY "Public can read public learning phases" ON public.learning_phases
  FOR SELECT TO anon USING (is_public = true);

CREATE POLICY "Public can read public journey highlights" ON public.journey_highlights
  FOR SELECT TO anon USING (is_public = true);

CREATE POLICY "Public can read public media metadata" ON public.media_files
  FOR SELECT TO anon USING (is_public = true);

-- ==============================================================================
-- PUBLIC AGGREGATED TRADING STATS RPC (SECURITY DEFINER)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_public_trading_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  settings_row public.portfolio_settings%ROWTYPE;
  v_total INT := 0;
  v_wins INT := 0;
  v_losses INT := 0;
  v_be INT := 0;
  v_gross_profit NUMERIC := 0;
  v_gross_loss NUMERIC := 0;
  v_total_pnl_pct NUMERIC := 0;
  v_total_pnl_amt NUMERIC := 0;
  v_avg_r NUMERIC := 0;
BEGIN
  SELECT * INTO settings_row FROM public.portfolio_settings LIMIT 1;
  IF NOT FOUND THEN
    RETURN '{}'::jsonb;
  END IF;

  SELECT
    COUNT(*) FILTER (WHERE result IN ('win', 'loss', 'be')),
    COUNT(*) FILTER (WHERE result = 'win'),
    COUNT(*) FILTER (WHERE result = 'loss'),
    COUNT(*) FILTER (WHERE result = 'be'),
    COALESCE(SUM(CASE WHEN COALESCE(pnl_percent, 0) > 0 THEN pnl_percent ELSE 0 END), 0),
    COALESCE(ABS(SUM(CASE WHEN COALESCE(pnl_percent, 0) < 0 THEN pnl_percent ELSE 0 END)), 0),
    COALESCE(SUM(pnl_percent), 0),
    COALESCE(SUM(pnl_amount), 0),
    COALESCE(AVG(r_multiple), 0)
  INTO v_total, v_wins, v_losses, v_be, v_gross_profit, v_gross_loss, v_total_pnl_pct, v_total_pnl_amt, v_avg_r
  FROM public.trades
  WHERE user_id = settings_row.user_id
    AND include_in_public_stats = true
    AND result IN ('win', 'loss', 'be');

  RETURN jsonb_build_object(
    'total_trades', CASE WHEN settings_row.show_total_trades THEN v_total ELSE NULL END,
    'win_rate', CASE WHEN settings_row.show_win_rate AND (v_wins + v_losses) > 0
                     THEN ROUND((v_wins::NUMERIC / (v_wins + v_losses)) * 100, 2) ELSE NULL END,
    'profit_factor', CASE WHEN settings_row.show_profit_factor AND v_gross_loss > 0
                          THEN ROUND(v_gross_profit / v_gross_loss, 2) ELSE NULL END,
    'avg_r_multiple', CASE WHEN settings_row.show_avg_rr THEN ROUND(v_avg_r, 2) ELSE NULL END,
    'total_pnl_percent', ROUND(v_total_pnl_pct, 2),
    'total_pnl_amount', CASE WHEN settings_row.show_dollar_pnl THEN ROUND(v_total_pnl_amt, 2) ELSE NULL END,
    'wins', CASE WHEN settings_row.show_total_trades THEN v_wins ELSE NULL END,
    'losses', CASE WHEN settings_row.show_total_trades THEN v_losses ELSE NULL END,
    'breakeven', CASE WHEN settings_row.show_total_trades THEN v_be ELSE NULL END
  );
END;
$$;

-- ==============================================================================
-- PUBLIC EQUITY CURVE RPC (SECURITY DEFINER)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_public_equity_curve()
RETURNS TABLE (
  point_date DATE,
  cumulative_value NUMERIC,
  trade_count INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  settings_row public.portfolio_settings%ROWTYPE;
BEGIN
  SELECT * INTO settings_row FROM public.portfolio_settings LIMIT 1;
  IF NOT FOUND OR NOT settings_row.show_equity_curve THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH daily AS (
    SELECT
      (trade_date AT TIME ZONE 'UTC')::DATE AS d,
      COUNT(*)::INT AS cnt,
      CASE settings_row.equity_curve_mode
        WHEN 'r_multiple' THEN COALESCE(SUM(r_multiple), 0)
        WHEN 'currency' THEN CASE WHEN settings_row.show_dollar_pnl THEN COALESCE(SUM(pnl_amount), 0) ELSE 0 END
        ELSE COALESCE(SUM(pnl_percent), 0)
      END AS day_delta
    FROM public.trades
    WHERE user_id = settings_row.user_id
      AND include_in_public_stats = true
      AND result IN ('win', 'loss', 'be')
    GROUP BY 1
  )
  SELECT
    d AS point_date,
    ROUND(SUM(day_delta) OVER (ORDER BY d), 2) AS cumulative_value,
    cnt AS trade_count
  FROM daily
  ORDER BY d ASC;
END;
$$;

-- ==============================================================================
-- TABLE & SCHEMA GRANTS (Required alongside RLS policies)
-- ==============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.media_files,
  public.portfolio_settings,
  public.strategies,
  public.techniques,
  public.trades,
  public.trade_screenshots,
  public.tags,
  public.trade_tags,
  public.learning_phases,
  public.learning_notes,
  public.journey_highlights,
  public.passwords
TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

GRANT SELECT ON
  public.portfolio_settings,
  public.strategies,
  public.techniques,
  public.learning_phases,
  public.journey_highlights,
  public.media_files
TO anon;

GRANT EXECUTE ON FUNCTION public.get_public_trading_stats() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_equity_curve() TO anon, authenticated;
