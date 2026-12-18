import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { PortfolioSettingsForm } from "@/components/settings/portfolio-settings-form";
import type { JourneyHighlight, PortfolioSettings } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PortfolioSettingsPage() {
  const { supabase, user } = await requireAuthenticatedUser();

  const [settingsRes, highlightsRes] = await Promise.all([
    supabase
      .from("portfolio_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("journey_highlights")
      .select("*")
      .eq("user_id", user.id)
      .order("milestone_date", { ascending: false }),
  ]);

  return (
    <PortfolioSettingsForm
      initialSettings={(settingsRes.data as PortfolioSettings | null) ?? null}
      highlights={(highlightsRes.data ?? []) as JourneyHighlight[]}
    />
  );
}
