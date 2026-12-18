-- ==============================================================================
-- Optional Seed Script
-- Run AFTER creating your owner account in Supabase Auth.
-- Replace the UUID below with your actual auth.users.id.
-- ==============================================================================
DO $$
DECLARE
  v_user_id UUID := '00000000-0000-0000-0000-000000000000';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user_id) THEN
    RAISE NOTICE 'Replace v_user_id with your real auth.users UUID before running seed.sql.';
    RETURN;
  END IF;

  INSERT INTO public.learning_phases (user_id, phase_number, title, description, status, progress_percent, objectives, is_public, display_order)
  VALUES
    (v_user_id, 1, 'Market Structure & Risk Foundations', 'Mastering position sizing, drawdown limits, and higher-timeframe bias.', 'completed', 100, '[{"text":"Define 1% max risk per trade","completed":true},{"text":"Document session volatility profiles","completed":true}]'::jsonb, true, 0),
    (v_user_id, 2, 'Playbook Execution & Journaling', 'Building repeatable setups with post-trade reviews and statistical tracking.', 'in_progress', 65, '[{"text":"Log 100 consecutive A+ setups","completed":true},{"text":"Refine scale-out rules","completed":false}]'::jsonb, true, 1),
    (v_user_id, 3, 'Scaling & Systematic Edge', 'Expanding capital allocation while maintaining emotional neutrality.', 'planned', 10, '[{"text":"Automate weekly performance reviews","completed":false}]'::jsonb, true, 2)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.journey_highlights (user_id, milestone_date, title, description, badge, is_public, display_order)
  VALUES
    (v_user_id, CURRENT_DATE - INTERVAL '180 days', 'Started Structured Trading Journal', 'Committed to tracking every setup with screenshots, R-multiples, and psychology notes.', 'Foundation', true, 0),
    (v_user_id, CURRENT_DATE - INTERVAL '60 days', 'First Consistent Profitable Quarter', 'Achieved disciplined execution adhering strictly to risk rules.', 'Milestone', true, 1)
  ON CONFLICT DO NOTHING;
END $$;
