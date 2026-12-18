-- ==============================================================================
-- Migration 001: Initial Schema — Personal Trading Journey System
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Reusable updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 1. PROFILES (1:1 with auth.users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  display_title TEXT NOT NULL DEFAULT 'Independent Trader',
  bio TEXT DEFAULT '',
  avatar_media_id UUID,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  default_currency TEXT NOT NULL DEFAULT 'USD',
  account_starting_balance NUMERIC(14, 2) NOT NULL DEFAULT 10000.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 2. MEDIA_FILES (Cloudflare R2 object metadata)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.media_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  folder TEXT NOT NULL DEFAULT 'general',
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  alt_text TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS fk_profiles_avatar;

ALTER TABLE public.profiles
  ADD CONSTRAINT fk_profiles_avatar
  FOREIGN KEY (avatar_media_id) REFERENCES public.media_files(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_media_files_user_folder ON public.media_files(user_id, folder);
CREATE INDEX IF NOT EXISTS idx_media_files_created_at ON public.media_files(created_at DESC);

-- ==============================================================================
-- 3. PORTFOLIO_SETTINGS (Dynamic Public Page Controller)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.portfolio_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  site_title TEXT NOT NULL DEFAULT 'Trading Journey',
  meta_description TEXT DEFAULT 'Personal trading portfolio, performance metrics, and strategies.',
  hero_name TEXT NOT NULL DEFAULT 'Independent Trader',
  hero_title TEXT NOT NULL DEFAULT 'Systematic & Discretionary Trader',
  hero_intro TEXT NOT NULL DEFAULT 'Documenting my trading edge, risk management, and continuous growth in financial markets.',
  hero_cta_label TEXT DEFAULT 'Explore Performance',
  about_heading TEXT DEFAULT 'About My Journey',
  about_content TEXT DEFAULT '',
  show_dollar_pnl BOOLEAN NOT NULL DEFAULT FALSE,
  show_win_rate BOOLEAN NOT NULL DEFAULT TRUE,
  show_profit_factor BOOLEAN NOT NULL DEFAULT TRUE,
  show_total_trades BOOLEAN NOT NULL DEFAULT TRUE,
  show_avg_rr BOOLEAN NOT NULL DEFAULT TRUE,
  show_equity_curve BOOLEAN NOT NULL DEFAULT TRUE,
  equity_curve_mode TEXT NOT NULL DEFAULT 'percent' CHECK (equity_curve_mode IN ('percent', 'r_multiple', 'currency')),
  sections_config JSONB NOT NULL DEFAULT '[
    {"id":"hero","type":"hero","enabled":true,"order":0,"title":"Hero","subtitle":""},
    {"id":"performance","type":"performance","enabled":true,"order":1,"title":"Performance Summary","subtitle":"Verified statistics calculated directly from my journal"},
    {"id":"equity_curve","type":"equity_curve","enabled":true,"order":2,"title":"Equity Curve","subtitle":"Cumulative progression across logged trades"},
    {"id":"strategies","type":"strategies","enabled":true,"order":3,"title":"Core Strategies","subtitle":"Structured playbooks deployed in live markets"},
    {"id":"techniques","type":"techniques","enabled":false,"order":4,"title":"Tactical Setups","subtitle":"Execution frameworks and market nuances"},
    {"id":"journey","type":"journey","enabled":true,"order":5,"title":"Trading Journey","subtitle":"Key milestones and turning points"},
    {"id":"learning","type":"learning","enabled":true,"order":6,"title":"Learning Roadmap","subtitle":"Structured phases of skill mastery"},
    {"id":"contact","type":"contact","enabled":true,"order":7,"title":"Connect","subtitle":"Open to thoughtful market conversations"}
  ]'::jsonb,
  contact_email TEXT DEFAULT '',
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  footer_text TEXT DEFAULT 'Built with discipline, data, and strict risk management.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 4. STRATEGIES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  summary TEXT DEFAULT '',
  description TEXT DEFAULT '',
  rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  entry_criteria TEXT DEFAULT '',
  exit_criteria TEXT DEFAULT '',
  risk_management TEXT DEFAULT '',
  examples TEXT DEFAULT '',
  timeframes TEXT[] NOT NULL DEFAULT '{}',
  markets TEXT[] NOT NULL DEFAULT '{}',
  cover_media_id UUID REFERENCES public.media_files(id) ON DELETE SET NULL,
  gallery_media_ids UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'testing' CHECK (status IN ('active', 'testing', 'retired')),
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INT NOT NULL DEFAULT 0,
  custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_strategies_public ON public.strategies(is_public, display_order);

-- ==============================================================================
-- 5. TECHNIQUES & SETUPS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.techniques (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'execution',
  description TEXT DEFAULT '',
  setup_conditions TEXT DEFAULT '',
  execution_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  invalidation_rules TEXT DEFAULT '',
  cover_media_id UUID REFERENCES public.media_files(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'testing', 'retired')),
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INT NOT NULL DEFAULT 0,
  custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_techniques_public ON public.techniques(is_public, display_order);

-- ==============================================================================
-- 6. TRADES (Trading Journal)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  strategy_id UUID REFERENCES public.strategies(id) ON DELETE SET NULL,
  technique_id UUID REFERENCES public.techniques(id) ON DELETE SET NULL,
  trade_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  exit_date TIMESTAMPTZ,
  symbol TEXT NOT NULL,
  market_type TEXT DEFAULT 'forex',
  direction TEXT NOT NULL CHECK (direction IN ('long', 'short')),
  entry_price NUMERIC(18, 8) NOT NULL,
  exit_price NUMERIC(18, 8),
  stop_loss NUMERIC(18, 8),
  take_profit NUMERIC(18, 8),
  position_size NUMERIC(18, 6),
  risk_amount NUMERIC(14, 2),
  risk_percent NUMERIC(6, 3),
  result TEXT NOT NULL DEFAULT 'open' CHECK (result IN ('win', 'loss', 'be', 'open')),
  pnl_amount NUMERIC(14, 2),
  pnl_percent NUMERIC(8, 3),
  r_multiple NUMERIC(8, 3),
  fees NUMERIC(14, 2) DEFAULT 0,
  session TEXT DEFAULT '',
  emotions TEXT DEFAULT '',
  psychology_rating SMALLINT CHECK (psychology_rating BETWEEN 1 AND 5),
  what_went_well TEXT DEFAULT '',
  what_to_improve TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  include_in_public_stats BOOLEAN NOT NULL DEFAULT TRUE,
  custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trades_user_date ON public.trades(user_id, trade_date DESC);
CREATE INDEX IF NOT EXISTS idx_trades_symbol ON public.trades(user_id, symbol);
CREATE INDEX IF NOT EXISTS idx_trades_result ON public.trades(user_id, result);
CREATE INDEX IF NOT EXISTS idx_trades_strategy ON public.trades(strategy_id);

-- ==============================================================================
-- 7. TRADE_SCREENSHOTS (N:1 with trades & media_files)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.trade_screenshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trade_id UUID NOT NULL REFERENCES public.trades(id) ON DELETE CASCADE,
  media_file_id UUID NOT NULL REFERENCES public.media_files(id) ON DELETE CASCADE,
  label TEXT DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trade_screenshots_trade ON public.trade_screenshots(trade_id, sort_order);

-- ==============================================================================
-- 8. TAGS & TRADE_TAGS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#6366f1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS public.trade_tags (
  trade_id UUID NOT NULL REFERENCES public.trades(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (trade_id, tag_id)
);

-- ==============================================================================
-- 9. LEARNING_PHASES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.learning_phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phase_number INT NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'completed')),
  progress_percent SMALLINT NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  start_date DATE,
  end_date DATE,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 10. LEARNING_NOTES
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.learning_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phase_id UUID REFERENCES public.learning_phases(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  content TEXT NOT NULL DEFAULT '',
  attachment_media_ids UUID[] NOT NULL DEFAULT '{}',
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  custom_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_notes_category ON public.learning_notes(user_id, category, updated_at DESC);

-- ==============================================================================
-- 11. JOURNEY_HIGHLIGHTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.journey_highlights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  milestone_date DATE NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  badge TEXT DEFAULT '',
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 12. PASSWORDS (Personal Vault — AES-256-GCM Encrypted)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.passwords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'broker',
  username TEXT NOT NULL DEFAULT '',
  encrypted_password TEXT NOT NULL,
  encryption_iv TEXT NOT NULL,
  key_version SMALLINT NOT NULL DEFAULT 1,
  url TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_passwords_user_category ON public.passwords(user_id, category);

-- Auto-create profile & default portfolio_settings when a new auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'Trader'))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.portfolio_settings (user_id, hero_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', 'Independent Trader'))
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Attach updated_at triggers to all mutable tables
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'media_files', 'portfolio_settings', 'strategies',
    'techniques', 'trades', 'learning_phases', 'learning_notes',
    'journey_highlights', 'passwords'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%I ON public.%I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at_%I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();',
      t, t
    );
  END LOOP;
END $$;
