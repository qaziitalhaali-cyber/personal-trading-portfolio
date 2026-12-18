import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pin } from "lucide-react";
import { getLearningNoteWithMediaById } from "@/lib/actions/learning";
import { NOTE_CATEGORIES } from "@/lib/constants";
import { StrategyArticleRenderer } from "@/components/strategies/strategy-article-renderer";
import { ExportArticlePdfButton } from "@/components/shared/export-article-pdf-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LearningNoteViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getLearningNoteWithMediaById(id);

  if (!result) {
    notFound();
  }

  const { note, mediaUrlMap } = result;
  const categoryLabel =
    NOTE_CATEGORIES.find((c) => c.value === note.category)?.label ?? note.category;

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/notes">
            <ArrowLeft className="h-4 w-4" /> Back to Notes
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {note.is_pinned && (
            <Badge variant="secondary" className="gap-1 text-[10px]">
              <Pin className="h-3 w-3" /> Pinned
            </Badge>
          )}
          <Badge variant="outline" className="capitalize text-[10px]">
            {categoryLabel}
          </Badge>
          {note.phase?.title && (
            <Link href={`/dashboard/notes/phases/${note.phase.id}`} prefetch={false}>
              <Badge variant="secondary" className="text-[10px] hover:underline">
                Phase: {note.phase.title}
              </Badge>
            </Link>
          )}
          <ExportArticlePdfButton
            items={[
              {
                id: note.id,
                docType: "Learning Note",
                title: note.title,
                content: note.content ?? "",
                meta: [
                  { label: "Category", value: categoryLabel },
                  ...(note.phase?.title ? [{ label: "Phase", value: note.phase.title }] : []),
                ],
                updatedAt: formatDate(note.updated_at),
              },
            ]}
            preResolvedMediaMap={mediaUrlMap}
            label="Download PDF"
          />
        </div>
      </div>

      <div className="mx-auto max-w-4xl rounded border bg-card p-6 sm:p-10">
        <StrategyArticleRenderer
          title={note.title}
          content={note.content ?? ""}
          mediaUrlMap={mediaUrlMap}
        />
      </div>
    </div>
  );
}
