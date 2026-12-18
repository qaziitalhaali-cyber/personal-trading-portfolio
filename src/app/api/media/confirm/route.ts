import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { confirmMediaSchema } from "@/lib/schemas/media";
import {
  createSupabaseSignedViewUrl,
  inspectSupabaseStorageObject,
} from "@/lib/storage/supabase-storage";

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const body = await request.json();
    const parsed = confirmMediaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid confirm payload." },
        { status: 400 }
      );
    }

    // Ensure the object path belongs to the authenticated user's namespace
    if (!parsed.data.storagePath.startsWith(`${user.id}/`)) {
      return NextResponse.json({ error: "Invalid storage path namespace." }, { status: 403 });
    }

    // Verify object exists in Supabase Storage and read authentic byte size
    const info = await inspectSupabaseStorageObject(supabase, parsed.data.storagePath);
    if (!info.exists) {
      return NextResponse.json(
        { error: "Uploaded object could not be verified in Supabase Storage." },
        { status: 404 }
      );
    }

    const finalSizeBytes = info.sizeBytes > 0 ? info.sizeBytes : parsed.data.sizeBytes ?? 0;
    const storageMime = info.mimeType?.toLowerCase();
    const resolvedMimeType =
      storageMime && (storageMime.startsWith("image/") || storageMime === "application/pdf")
        ? storageMime
        : parsed.data.mimeType;

    const { data, error } = await supabase
      .from("media_files")
      .insert({
        user_id: user.id,
        r2_key: parsed.data.storagePath,
        file_name: parsed.data.fileName,
        mime_type: resolvedMimeType,
        size_bytes: finalSizeBytes,
        folder: parsed.data.folder,
        is_public: parsed.data.isPublic,
        alt_text: parsed.data.altText,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const signedUrl = await createSupabaseSignedViewUrl(supabase, data.r2_key, 900);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/media");

    return NextResponse.json(
      { media: { ...data, url: signedUrl ?? undefined } },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to confirm upload.";
    const status = message.startsWith("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
