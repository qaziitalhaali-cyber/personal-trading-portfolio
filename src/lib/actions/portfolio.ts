"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  journeyHighlightSchema,
  portfolioSettingsSchema,
  type JourneyHighlightInput,
  type PortfolioSettingsInput,
} from "@/lib/schemas/portfolio";
import type { ActionResult } from "@/types/common";

export async function savePortfolioSettingsAction(
  input: PortfolioSettingsInput
): Promise<ActionResult<{ updated: boolean }>> {
  try {
    const parsed = portfolioSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid portfolio settings.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();

    const { error } = await supabase.from("portfolio_settings").upsert(
      {
        ...parsed.data,
        user_id: user.id,
        contact_email: parsed.data.contact_email || "",
      },
      { onConflict: "user_id" }
    );

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/settings");
    revalidatePath("/");
    return {
      success: true,
      data: { updated: true },
      message: "Portfolio settings saved and published live.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save portfolio settings.",
    };
  }
}

export async function saveJourneyHighlightAction(
  input: JourneyHighlightInput,
  highlightId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = journeyHighlightSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid highlight data.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();

    if (highlightId) {
      const { error } = await supabase
        .from("journey_highlights")
        .update(parsed.data)
        .eq("id", highlightId)
        .eq("user_id", user.id);

      if (error) return { success: false, error: error.message };

      revalidatePath("/dashboard/settings");
      revalidatePath("/");
      return { success: true, data: { id: highlightId }, message: "Milestone updated." };
    }

    const { data, error } = await supabase
      .from("journey_highlights")
      .insert({ ...parsed.data, user_id: user.id })
      .select("id")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to save milestone." };
    }

    revalidatePath("/dashboard/settings");
    revalidatePath("/");
    return { success: true, data: { id: data.id }, message: "Milestone added." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save milestone.",
    };
  }
}

export async function deleteJourneyHighlightAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("journey_highlights")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/settings");
    revalidatePath("/");
    return { success: true, data: { id }, message: "Milestone deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete milestone.",
    };
  }
}
