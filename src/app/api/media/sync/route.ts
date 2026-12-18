import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { syncStorageWithSupabase } from "@/lib/storage/supabase-storage";

export async function POST() {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const result = await syncStorageWithSupabase(supabase, user.id);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/media");

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to sync with Supabase Storage.";
    const status = message.startsWith("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
