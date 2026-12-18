"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  extractEmbeddedMediaIds,
  strategySchema,
  type StrategyInput,
} from "@/lib/schemas/strategy";
import { createSupabaseSignedViewUrl } from "@/lib/storage/supabase-storage";
import { slugify } from "@/lib/utils";
import type { ActionResult } from "@/types/common";
import type { Strategy } from "@/types/database";

export async function saveStrategyAction(
  input: StrategyInput,
  strategyId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = strategySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid strategy input.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const embeddedMediaIds = extractEmbeddedMediaIds(parsed.data.description);
    const baseSlug = slugify(parsed.data.title) || "strategy";
    const slug = strategyId ? baseSlug : `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    let existingCustomFields: Record<string, unknown> = {};
    if (strategyId) {
      const { data: prev } = await supabase
        .from("strategies")
        .select("custom_fields")
        .eq("id", strategyId)
        .eq("user_id", user.id)
        .maybeSingle();
      existingCustomFields = (prev?.custom_fields as Record<string, unknown>) ?? {};
    }

    const payload = {
      title: parsed.data.title,
      description: parsed.data.description,
      status: parsed.data.status,
      is_public: parsed.data.is_public,
      display_order: parsed.data.display_order,
      gallery_media_ids: embeddedMediaIds,
      custom_fields: {
        ...existingCustomFields,
        category: parsed.data.category,
      },
    };

    let savedId = strategyId;

    if (strategyId) {
      const { error } = await supabase
        .from("strategies")
        .update(payload)
        .eq("id", strategyId)
        .eq("user_id", user.id);

      if (error) return { success: false, error: error.message };
    } else {
      const { data, error } = await supabase
        .from("strategies")
        .insert({ ...payload, user_id: user.id, slug })
        .select("id")
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || "Failed to create strategy." };
      }
      savedId = data.id;
    }

    // Sync media_files.is_public so embedded chart images render on the public landing page when allowed
    if (embeddedMediaIds.length > 0) {
      await supabase
        .from("media_files")
        .update({ is_public: parsed.data.is_public })
        .in("id", embeddedMediaIds)
        .eq("user_id", user.id);
    }

    revalidatePath("/dashboard/strategies");
    if (savedId) revalidatePath(`/dashboard/strategies/${savedId}`);
    revalidatePath("/dashboard");
    revalidatePath("/");

    return {
      success: true,
      data: { id: savedId! },
      message: strategyId ? "Strategy updated." : "Strategy saved.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save strategy.",
    };
  }
}

export async function toggleStrategyPublicAction(
  id: string,
  isPublic: boolean
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();

    const { data: existing } = await supabase
      .from("strategies")
      .select("description, gallery_media_ids")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    const { error } = await supabase
      .from("strategies")
      .update({ is_public: isPublic })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    const mediaIds = Array.from(
      new Set([
        ...((existing?.gallery_media_ids as string[] | null) ?? []),
        ...extractEmbeddedMediaIds(existing?.description ?? ""),
      ])
    );

    if (mediaIds.length > 0) {
      await supabase
        .from("media_files")
        .update({ is_public: isPublic })
        .in("id", mediaIds)
        .eq("user_id", user.id);
    }

    revalidatePath("/dashboard/strategies");
    revalidatePath(`/dashboard/strategies/${id}`);
    revalidatePath("/");
    return { success: true, data: { id } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to toggle visibility.",
    };
  }
}

export async function deleteStrategyAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("strategies")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/strategies");
    revalidatePath("/dashboard");
    revalidatePath("/");
    return { success: true, data: { id }, message: "Strategy deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete strategy.",
    };
  }
}

export async function getStrategyWithMediaById(id: string): Promise<{
  strategy: Strategy;
  mediaUrlMap: Record<string, string>;
} | null> {
  const { supabase, user } = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("strategies")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) return null;

  const strategy = data as Strategy;
  const mediaIds = Array.from(
    new Set([
      ...(strategy.gallery_media_ids ?? []),
      ...extractEmbeddedMediaIds(strategy.description ?? ""),
    ])
  );

  const mediaUrlMap: Record<string, string> = {};
  if (mediaIds.length > 0) {
    const { data: mediaRows } = await supabase
      .from("media_files")
      .select("id, r2_key")
      .in("id", mediaIds)
      .eq("user_id", user.id);

    await Promise.all(
      (mediaRows ?? []).map(async (m) => {
        const signed = await createSupabaseSignedViewUrl(supabase, m.r2_key, 3600);
        if (signed) mediaUrlMap[m.id] = signed;
      })
    );
  }

  return { strategy, mediaUrlMap };
}
