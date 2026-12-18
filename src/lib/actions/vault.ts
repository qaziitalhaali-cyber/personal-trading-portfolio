"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { encryptSecret, decryptSecret } from "@/lib/encryption";
import { vaultEntrySchema, type VaultEntryInput } from "@/lib/schemas/vault";
import type { ActionResult } from "@/types/common";
import type { DecryptedVaultEntry, VaultEntryRow } from "@/types/database";

export async function getDecryptedVaultEntries(options?: {
  q?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  entries: DecryptedVaultEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  encryptionError?: string;
}> {
  const { supabase, user } = await requireAuthenticatedUser();
  const pageSize = options?.pageSize ?? 15;
  const page = Math.max(1, options?.page ?? 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("passwords")
    .select("*", { count: "exact" })
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (options?.category && options.category !== "all") {
    query = query.eq("category", options.category);
  }
  if (options?.q && options.q.trim()) {
    const term = options.q.trim().replace(/,/g, "");
    query = query.or(`title.ilike.%${term}%,username.ilike.%${term}%,notes.ilike.%${term}%`);
  }

  const { data, count, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch vault entries: ${error.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const rows = (data ?? []) as VaultEntryRow[];
  const entries: DecryptedVaultEntry[] = [];

  for (const row of rows) {
    try {
      const plaintext = await decryptSecret(row.encrypted_password, row.encryption_iv);
      entries.push({
        id: row.id,
        title: row.title,
        category: row.category,
        username: row.username,
        password: plaintext,
        url: row.url,
        notes: row.notes,
        created_at: row.created_at,
        updated_at: row.updated_at,
      });
    } catch (err) {
      return {
        entries: [],
        totalCount: 0,
        page,
        pageSize,
        totalPages: 1,
        encryptionError:
          err instanceof Error
            ? err.message
            : "Failed to decrypt vault entries. Verify VAULT_ENCRYPTION_KEY.",
      };
    }
  }

  return { entries, totalCount, page, pageSize, totalPages };
}

export async function saveVaultEntryAction(
  input: VaultEntryInput,
  entryId?: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const parsed = vaultEntrySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid vault entry.",
      };
    }

    const { supabase, user } = await requireAuthenticatedUser();
    const encrypted = await encryptSecret(parsed.data.password);

    const payload = {
      title: parsed.data.title,
      category: parsed.data.category,
      username: parsed.data.username,
      encrypted_password: encrypted.ciphertext,
      encryption_iv: encrypted.iv,
      key_version: encrypted.keyVersion,
      url: parsed.data.url || null,
      notes: parsed.data.notes || null,
    };

    if (entryId) {
      const { error } = await supabase
        .from("passwords")
        .update(payload)
        .eq("id", entryId)
        .eq("user_id", user.id);

      if (error) return { success: false, error: error.message };

      revalidatePath("/dashboard/vault");
      return { success: true, data: { id: entryId }, message: "Vault entry updated & encrypted." };
    }

    const { data, error } = await supabase
      .from("passwords")
      .insert({ ...payload, user_id: user.id })
      .select("id")
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || "Failed to save vault entry." };
    }

    revalidatePath("/dashboard/vault");
    revalidatePath("/dashboard");
    return { success: true, data: { id: data.id }, message: "Credential encrypted & saved." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Encryption or database error.",
    };
  }
}

export async function deleteVaultEntryAction(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { error } = await supabase
      .from("passwords")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { success: false, error: error.message };

    revalidatePath("/dashboard/vault");
    revalidatePath("/dashboard");
    return { success: true, data: { id }, message: "Vault entry removed." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete vault entry.",
    };
  }
}
