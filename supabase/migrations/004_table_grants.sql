-- ==============================================================================
-- Migration 004: Explicit PostgreSQL Table & Schema Grants for Supabase Roles
-- ==============================================================================
-- Run this in your Supabase SQL Editor.
-- Table-level GRANTs are required so PostgreSQL lets queries reach your RLS
-- policies. Row-level security policies still strictly enforce:
--   - authenticated: auth.uid() = user_id (owner only)
--   - anon: is_public = true ONLY on public portfolio tables (zero access to
--     trades, trade_screenshots, learning_notes, tags, trade_tags, or passwords)

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Authenticated owner privileges (strictly filtered by RLS policies)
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

-- Public (anon) read-only privileges ONLY on public portfolio tables
-- (strictly filtered by is_public = true RLS policies)
GRANT SELECT ON
  public.portfolio_settings,
  public.strategies,
  public.techniques,
  public.learning_phases,
  public.journey_highlights,
  public.media_files
TO anon;

-- Ensure public aggregation RPCs remain executable
GRANT EXECUTE ON FUNCTION public.get_public_trading_stats() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_equity_curve() TO anon, authenticated;
