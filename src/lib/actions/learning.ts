"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  learningNoteSchema,
  learningPhaseSchema,
  type LearningNoteInput,
  type LearningPhaseInput,
} from "@/lib/schemas/note";
import { extractEmbeddedMediaIds } from "@/lib/schemas/strategy";
import { createSupabaseSignedViewUrl } from "@/lib/storage/supabase-storage";
import type { ActionResult } from "@/types/common";
import type { LearningNote, LearningPhase } from "@/types/database";

export async function saveLearningNoteAction(
  input: LearningNoteInput,
  noteId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = learningNoteSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid note data.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const embeddedMediaIds = extractEmbeddedMediaIds(parsed.data.content);
    const mergedMediaIds = Array.from(
      new Set([...(parsed.data.attachment_media_ids ?? []), ...embeddedMediaIds])
    );

    const payload = {
      ...parsed.data,
      phase_id: parsed.data.phase_id || null,
      attachment_media_ids: mergedMediaIds,
    };

    if (noteId) {
      const { error } = await supabase
        .from("learning_notes")
        .update(payload)
        .eq("id", noteId)
        .eq("user_id", user.id);

      if (error) return { success: false, error: error.message };

      revalidatePath("/dashboard/notes");
      revalidatePath(`/dashboard/notes/${noteId}`);
      revalidatePath("/dashboard");
      return { success: true, data: { id: noteId }, message: "Note updated." };
    }

    const { data, error } = await supabase
      .from("learning_notes")
      .insert({ ...payload, user_id: user.id })
      .select("id")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to save note." };
    }

    revalidatePath("/dashboard/notes");
    revalidatePath("/dashboard");
    return { success: true, data: { id: data.id }, message: "Note created." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save note.",
    };
  }
}

export async function deleteLearningNoteAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("learning_notes")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/notes");
    revalidatePath("/dashboard");
    return { success: true, data: { id }, message: "Note deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete note.",
    };
  }
}

export async function getLearningNoteWithMediaById(id: string): Promise<{
  note: LearningNote;
  mediaUrlMap: Record<string, string>;
} | null> {
  const { supabase, user } = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("learning_notes")
    .select("*, phase:learning_phases(id, title)")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) return null;

  const note = data as LearningNote;
  const mediaIds = Array.from(
    new Set([...(note.attachment_media_ids ?? []), ...extractEmbeddedMediaIds(note.content ?? "")])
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

  return { note, mediaUrlMap };
}

export async function saveLearningPhaseAction(
  input: LearningPhaseInput,
  phaseId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = learningPhaseSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid learning phase data.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const embeddedMediaIds = extractEmbeddedMediaIds(parsed.data.description ?? "");
    const payload = {
      ...parsed.data,
      start_date: parsed.data.start_date || null,
      end_date: parsed.data.end_date || null,
    };

    if (phaseId) {
      const { error } = await supabase
        .from("learning_phases")
        .update(payload)
        .eq("id", phaseId)
        .eq("user_id", user.id);

      if (error) return { success: false, error: error.message };

      if (embeddedMediaIds.length > 0) {
        await supabase
          .from("media_files")
          .update({ is_public: parsed.data.is_public })
          .in("id", embeddedMediaIds)
          .eq("user_id", user.id);
      }

      revalidatePath("/dashboard/notes");
      revalidatePath(`/dashboard/notes/phases/${phaseId}`);
      revalidatePath("/");
      return { success: true, data: { id: phaseId }, message: "Learning phase updated." };
    }

    const { data, error } = await supabase
      .from("learning_phases")
      .insert({ ...payload, user_id: user.id })
      .select("id")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to save learning phase." };
    }

    if (embeddedMediaIds.length > 0) {
      await supabase
        .from("media_files")
        .update({ is_public: parsed.data.is_public })
        .in("id", embeddedMediaIds)
        .eq("user_id", user.id);
    }

    revalidatePath("/dashboard/notes");
    revalidatePath("/");
    return { success: true, data: { id: data.id }, message: "Learning phase created." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save learning phase.",
    };
  }
}

export async function deleteLearningPhaseAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("learning_phases")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/notes");
    revalidatePath("/");
    return { success: true, data: { id }, message: "Learning phase deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete learning phase.",
    };
  }
}

export async function getLearningPhaseById(id: string): Promise<{
  phase: LearningPhase;
  linkedNotes: Pick<LearningNote, "id" | "title" | "category" | "updated_at">[];
  mediaUrlMap: Record<string, string>;
} | null> {
  const { supabase, user } = await requireAuthenticatedUser();

  const [phaseRes, notesRes] = await Promise.all([
    supabase
      .from("learning_phases")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("learning_notes")
      .select("id, title, category, updated_at")
      .eq("user_id", user.id)
      .eq("phase_id", id)
      .order("updated_at", { ascending: false }),
  ]);

  if (phaseRes.error || !phaseRes.data) return null;

  const phase = phaseRes.data as LearningPhase;
  const mediaIds = extractEmbeddedMediaIds(phase.description ?? "");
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

  return {
    phase,
    linkedNotes: (notesRes.data ?? []) as Pick<
      LearningNote,
      "id" | "title" | "category" | "updated_at"
    >[],
    mediaUrlMap,
  };
}
