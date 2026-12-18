"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  profileSchema,
  updatePasswordSchema,
  type ProfileInput,
  type UpdatePasswordInput,
} from "@/lib/schemas/auth";
import type { ActionResult } from "@/types/common";

export async function updateProfileAction(
  input: ProfileInput
): Promise<ActionResult<{ updated: boolean }>> {
  try {
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid profile details.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, ...parsed.data }, { onConflict: "id" });

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard");
    return { success: true, data: { updated: true }, message: "Profile updated." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update profile.",
    };
  }
}

export async function updateAccountPasswordAction(
  input: UpdatePasswordInput
): Promise<ActionResult<{ updated: boolean }>> {
  try {
    const parsed = updatePasswordSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid password.",
      };
    }

    const { supabase } = await requireAuthenticatedUser();
    const { error } = await supabase.auth.updateUser({
      password: parsed.data.newPassword,
    });

    if (error) return { success: false, error: error.message };

    return { success: true, data: { updated: true }, message: "Account password updated." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to change password.",
    };
  }
}
