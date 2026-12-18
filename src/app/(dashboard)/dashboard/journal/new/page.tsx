import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { JournalSheetForm } from "@/components/journal/journal-sheet-form";
import { Button } from "@/components/ui/button";
import type { Strategy, Technique } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function NewTradePage() {
  const { supabase, user } = await requireAuthenticatedUser();

  const [strategiesRes, techniquesRes] = await Promise.all([
    supabase.from("strategies").select("id, title").eq("user_id", user.id).order("title"),
    supabase.from("techniques").select("id, title").eq("user_id", user.id).order("title"),
  ]);

  return (
    <div className="space-y-1">
      <div className="mx-auto flex items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/journal">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <p className="text-xs text-muted-foreground">
          Click on any line or cell to enter data &bull; Long text automatically opens an editor popup
        </p>
      </div>

      <JournalSheetForm
        strategies={(strategiesRes.data ?? []) as Pick<Strategy, "id" | "title">[]}
        techniques={(techniquesRes.data ?? []) as Pick<Technique, "id" | "title">[]}
      />
    </div>
  );
}
