import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { getTradeByIdWithRelations } from "@/lib/actions/trades";
import { JournalSheetForm } from "@/components/journal/journal-sheet-form";
import { Button } from "@/components/ui/button";
import type { Strategy, Technique } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EditTradePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ supabase, user }, trade] = await Promise.all([
    requireAuthenticatedUser(),
    getTradeByIdWithRelations(id),
  ]);

  if (!trade) {
    notFound();
  }

  const [strategiesRes, techniquesRes] = await Promise.all([
    supabase.from("strategies").select("id, title").eq("user_id", user.id).order("title"),
    supabase.from("techniques").select("id, title").eq("user_id", user.id).order("title"),
  ]);

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/dashboard/journal/${id}`}>
            <ArrowLeft className="h-4 w-4" /> Back to Trade View
          </Link>
        </Button>
        <p className="text-xs text-muted-foreground">
          Editing {trade.symbol} &bull; Click any line or cell to modify
        </p>
      </div>

      <JournalSheetForm
        initialTrade={trade}
        strategies={(strategiesRes.data ?? []) as Pick<Strategy, "id" | "title">[]}
        techniques={(techniquesRes.data ?? []) as Pick<Technique, "id" | "title">[]}
      />
    </div>
  );
}
