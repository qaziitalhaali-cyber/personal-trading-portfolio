"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { tradeSchema, type TradeFormInput } from "@/lib/schemas/trade";
import { resolveMediaUrls } from "./media";
import type { ActionResult } from "@/types/common";
import type { MediaFile, Tag, Trade, TradeScreenshot } from "@/types/database";

async function syncTradeTags(
  supabase: Awaited<ReturnType<typeof requireAuthenticatedUser>>["supabase"],
  userId: string,
  tradeId: string,
  tagNames: string[]
) {
  await supabase.from("trade_tags").delete().eq("trade_id", tradeId);
  if (tagNames.length === 0) return;

  const uniqueNames = Array.from(new Set(tagNames.map((t) => t.trim()).filter(Boolean)));
  if (uniqueNames.length === 0) return;

  await supabase.from("tags").upsert(
    uniqueNames.map((name) => ({ user_id: userId, name })),
    { onConflict: "user_id,name" }
  );

  const { data: tagRows } = await supabase
    .from("tags")
    .select("id, name")
    .eq("user_id", userId)
    .in("name", uniqueNames);

  if (tagRows && tagRows.length > 0) {
    await supabase.from("trade_tags").insert(
      tagRows.map((t) => ({ trade_id: tradeId, tag_id: t.id }))
    );
  }
}

async function syncTradeScreenshots(
  supabase: Awaited<ReturnType<typeof requireAuthenticatedUser>>["supabase"],
  userId: string,
  tradeId: string,
  screenshots: { media_file_id: string; label?: string; sort_order?: number }[]
) {
  await supabase.from("trade_screenshots").delete().eq("trade_id", tradeId).eq("user_id", userId);
  if (screenshots.length === 0) return;

  await supabase.from("trade_screenshots").insert(
    screenshots.map((s, idx) => ({
      user_id: userId,
      trade_id: tradeId,
      media_file_id: s.media_file_id,
      label: s.label ?? "",
      sort_order: s.sort_order ?? idx,
    }))
  );
}

export async function createTradeAction(
  input: TradeFormInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = tradeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid trade input.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const { tag_names, screenshots, ...tradeFields } = parsed.data;

    const { data, error } = await supabase
      .from("trades")
      .insert({
        ...tradeFields,
        user_id: user.id,
        strategy_id: tradeFields.strategy_id || null,
        technique_id: tradeFields.technique_id || null,
        exit_date: tradeFields.exit_date || null,
      })
      .select("id")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to save trade." };
    }

    await Promise.all([
      syncTradeTags(supabase, user.id, data.id, tag_names),
      syncTradeScreenshots(supabase, user.id, data.id, screenshots),
    ]);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/journal");
    revalidatePath("/");

    return { success: true, data: { id: data.id }, message: "Trade logged successfully." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create trade.",
    };
  }
}

export async function updateTradeAction(
  tradeId: string,
  input: TradeFormInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = tradeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid trade input.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const { tag_names, screenshots, ...tradeFields } = parsed.data;

    const { error } = await supabase
      .from("trades")
      .update({
        ...tradeFields,
        strategy_id: tradeFields.strategy_id || null,
        technique_id: tradeFields.technique_id || null,
        exit_date: tradeFields.exit_date || null,
      })
      .eq("id", tradeId)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    await Promise.all([
      syncTradeTags(supabase, user.id, tradeId, tag_names),
      syncTradeScreenshots(supabase, user.id, tradeId, screenshots),
    ]);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/journal");
    revalidatePath(`/dashboard/journal/${tradeId}`);
    revalidatePath("/");

    return { success: true, data: { id: tradeId }, message: "Trade updated successfully." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update trade.",
    };
  }
}

export async function deleteTradeAction(tradeId: string): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("trades")
      .delete()
      .eq("id", tradeId)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/journal");
    revalidatePath("/");

    return { success: true, data: { id: tradeId }, message: "Trade deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete trade.",
    };
  }
}

export async function getTradeByIdWithRelations(tradeId: string): Promise<Trade | null> {
  const { supabase, user } = await requireAuthenticatedUser();

  const { data: trade, error } = await supabase
    .from("trades")
    .select(
      `
      *,
      strategy:strategies(id, title),
      technique:techniques(id, title),
      trade_tags(tag:tags(*)),
      trade_screenshots(*, media_file:media_files(*))
    `
    )
    .eq("id", tradeId)
    .eq("user_id", user.id)
    .single();

  if (error || !trade) return null;

  const rawScreenshots = ((trade.trade_screenshots ?? []) as TradeScreenshot[]).sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const mediaFiles = rawScreenshots
    .map((s) => s.media_file)
    .filter((m): m is MediaFile => Boolean(m));
  const resolvedMedia = await resolveMediaUrls(mediaFiles);
  const mediaMap = new Map(resolvedMedia.map((m) => [m.id, m]));

  const screenshots: TradeScreenshot[] = rawScreenshots.map((s) => ({
    ...s,
    media_file: s.media_file ? mediaMap.get(s.media_file.id) ?? s.media_file : undefined,
  }));

  const tags: Tag[] = ((trade.trade_tags ?? []) as { tag: Tag | null }[])
    .map((tt) => tt.tag)
    .filter((t): t is Tag => Boolean(t));

  return {
    ...(trade as Trade),
    screenshots,
    tags,
  };
}

export async function createTradesBatchAction(
  inputs: TradeFormInput[]
): Promise<ActionResult<{ ids: string[] }>> {
  try {
    if (!inputs.length) {
      return { success: false, error: "Fill at least one trade column before saving." };
    }

    const parsedList = inputs.map((item) => tradeSchema.safeParse(item));
    const failedIndex = parsedList.findIndex((p) => !p.success);
    if (failedIndex !== -1) {
      const firstErr = parsedList[failedIndex];
      const msg = !firstErr.success
        ? firstErr.error.issues[0]?.message || "Invalid trade input."
        : "Invalid trade input.";
      return { success: false, error: `Trade ${failedIndex + 1}: ${msg}` };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const createdIds: string[] = [];

    for (const parsed of parsedList) {
      if (!parsed.success) continue;
      const { tag_names, screenshots, ...tradeFields } = parsed.data;

      const { data, error } = await supabase
        .from("trades")
        .insert({
          ...tradeFields,
          user_id: user.id,
          strategy_id: tradeFields.strategy_id || null,
          technique_id: tradeFields.technique_id || null,
          exit_date: tradeFields.exit_date || null,
        })
        .select("id")
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || "Failed to save trade." };
      }

      await Promise.all([
        syncTradeTags(supabase, user.id, data.id, tag_names),
        syncTradeScreenshots(supabase, user.id, data.id, screenshots),
      ]);

      createdIds.push(data.id);
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/journal");
    revalidatePath("/");

    return {
      success: true,
      data: { ids: createdIds },
      message:
        createdIds.length === 1
          ? "Trade logged successfully."
          : `${createdIds.length} trades logged successfully.`,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save trades.",
    };
  }
}

export async function getSameDayTradesForView(tradeDateIso: string): Promise<Trade[]> {
  const { supabase, user } = await requireAuthenticatedUser();
  const dateObj = new Date(tradeDateIso);
  if (Number.isNaN(dateObj.getTime())) return [];

  const dayStr = dateObj.toISOString().slice(0, 10);
  const startOfDay = `${dayStr}T00:00:00.000Z`;
  const endOfDay = `${dayStr}T23:59:59.999Z`;

  const { data } = await supabase
    .from("trades")
    .select("*, strategy:strategies(id, title), technique:techniques(id, title)")
    .eq("user_id", user.id)
    .gte("trade_date", startOfDay)
    .lte("trade_date", endOfDay)
    .order("trade_date", { ascending: true });

  return (data ?? []) as Trade[];
}
