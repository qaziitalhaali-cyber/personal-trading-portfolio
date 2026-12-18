"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { techniqueSchema, type TechniqueInput } from "@/lib/schemas/technique";
import { extractEmbeddedMediaIds } from "@/lib/schemas/strategy";
import { createSupabaseSignedViewUrl } from "@/lib/storage/supabase-storage";
import type { ActionResult } from "@/types/common";
import type { Technique } from "@/types/database";

export async function saveTechniqueAction(
  input: TechniqueInput,
  techniqueId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = techniqueSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid technique input.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const embeddedMediaIds = extractEmbeddedMediaIds(parsed.data.description);

    const payload = {
      title: parsed.data.title,
      category: parsed.data.category,
      strategy_id: parsed.data.strategy_id || null,
      status: parsed.data.status,
      description: parsed.data.description,
      is_public: parsed.data.is_public,
      display_order: parsed.data.display_order,
    };

    let savedId = techniqueId;

    if (techniqueId) {
      const { error } = await supabase
        .from("techniques")
        .update(payload)
        .eq("id", techniqueId)
        .eq("user_id", user.id);

      if (error) return { success: false, error: error.message };
    } else {
      const { data, error } = await supabase
        .from("techniques")
        .insert({ ...payload, user_id: user.id })
        .select("id")
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || "Failed to create technique." };
      }
      savedId = data.id;
    }

    if (embeddedMediaIds.length > 0) {
      await supabase
        .from("media_files")
        .update({ is_public: parsed.data.is_public })
        .in("id", embeddedMediaIds)
        .eq("user_id", user.id);
    }

    revalidatePath("/dashboard/techniques");
    if (savedId) revalidatePath(`/dashboard/techniques/${savedId}`);
    revalidatePath("/");

    return {
      success: true,
      data: { id: savedId! },
      message: techniqueId ? "Technique updated." : "Technique created.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save technique.",
    };
  }
}

export async function toggleTechniquePublicAction(
  id: string,
  isPublic: boolean
): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();

    const { data: existing } = await supabase
      .from("techniques")
      .select("description")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    const { error } = await supabase
      .from("techniques")
      .update({ is_public: isPublic })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    const mediaIds = extractEmbeddedMediaIds(existing?.description ?? "");
    if (mediaIds.length > 0) {
      await supabase
        .from("media_files")
        .update({ is_public: isPublic })
        .in("id", mediaIds)
        .eq("user_id", user.id);
    }

    revalidatePath("/dashboard/techniques");
    revalidatePath(`/dashboard/techniques/${id}`);
    revalidatePath("/");
    return { success: true, data: { id } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update visibility.",
    };
  }
}

export async function deleteTechniqueAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("techniques")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/techniques");
    revalidatePath("/");
    return { success: true, data: { id }, message: "Technique deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete technique.",
    };
  }
}

export async function getTechniqueWithMediaById(id: string): Promise<{
  technique: Technique;
  mediaUrlMap: Record<string, string>;
} | null> {
  const { supabase, user } = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("techniques")
    .select("*, strategy:strategies(id, title)")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) return null;

  const technique = data as Technique;
  const mediaIds = extractEmbeddedMediaIds(technique.description ?? "");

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

  return { technique, mediaUrlMap };
}
