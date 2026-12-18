import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { presignMediaSchema } from "@/lib/schemas/media";
import {
  createSupabaseSignedUploadUrl,
  getStorageUsageFromDb,
} from "@/lib/storage/supabase-storage";
import { STORAGE_QUOTA_BYTES } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const body = await request.json();
    const parsed = presignMediaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid upload request." },
        { status: 400 }
      );
    }

    // Enforce 1 GB Supabase free-tier storage quota before issuing signed upload URL
    const usage = await getStorageUsageFromDb(supabase, user.id);
    if (usage.usedBytes + parsed.data.sizeBytes > STORAGE_QUOTA_BYTES) {
      return NextResponse.json(
        {
          error:
            "Upload would exceed your 1 GB Supabase Storage quota. Delete older files in Media Manager first.",
        },
        { status: 413 }
      );
    }

    const { signedUrl, token, path } = await createSupabaseSignedUploadUrl(supabase, {
      userId: user.id,
      folder: parsed.data.folder,
      fileName: parsed.data.fileName,
    });

    return NextResponse.json({ signedUrl, token, path });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to prepare upload.";
    const status = message.startsWith("Unauthorized") ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
