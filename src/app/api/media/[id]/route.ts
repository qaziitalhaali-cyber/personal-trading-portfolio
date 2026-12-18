import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  createSupabaseSignedViewUrl,
  deleteSupabaseStorageObject,
} from "@/lib/storage/supabase-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { supabase, user } = await requireAuthenticatedUser();

    const { data, error } = await supabase
      .from("media_files")
      .select("id, r2_key, file_name, mime_type")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: "Media file not found." }, { status: 404 });
    }

    const url = await createSupabaseSignedViewUrl(supabase, data.r2_key, 300);
    return NextResponse.json({ url, file: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch file URL.";
    const status = message.startsWith("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { supabase, user } = await requireAuthenticatedUser();

    const { data: file, error: fetchError } = await supabase
      .from("media_files")
      .select("id, r2_key")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !file) {
      return NextResponse.json({ error: "Media file not found." }, { status: 404 });
    }

    try {
      await deleteSupabaseStorageObject(supabase, file.r2_key);
    } catch (storageErr) {
      console.warn("Supabase Storage delete warning (continuing DB cleanup):", storageErr);
    }

    const { error: deleteError } = await supabase
      .from("media_files")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/media");
    revalidatePath("/");

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete media file.";
    const status = message.startsWith("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
