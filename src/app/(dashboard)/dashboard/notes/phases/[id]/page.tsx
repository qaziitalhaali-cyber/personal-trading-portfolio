import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, FileText, Globe, Lock } from "lucide-react";
import { getLearningPhaseById } from "@/lib/actions/learning";
import { StrategyArticleRenderer } from "@/components/strategies/strategy-article-renderer";
import { ExportArticlePdfButton } from "@/components/shared/export-article-pdf-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LearningPhaseViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getLearningPhaseById(id);

  if (!result) {
    notFound();
  }

  const { phase, linkedNotes, mediaUrlMap } = result;

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/notes">
            <ArrowLeft className="h-4 w-4" /> Back to Learning &amp; Phases
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-[10px]">
            Phase {phase.phase_number}
          </Badge>
          <Badge
            variant={
              phase.status === "completed"
                ? "success"
                : phase.status === "in_progress"
                  ? "warning"
                  : "secondary"
            }
            className="capitalize text-[10px]"
          >
            {phase.status.replace("_", " ")}
          </Badge>
          <Badge variant={phase.is_public ? "success" : "outline"} className="gap-1 text-[10px]">
            {phase.is_public ? (
              <>
                <Globe className="h-3 w-3" /> Public
              </>
            ) : (
              <>
                <Lock className="h-3 w-3" /> Private
              </>
            )}
          </Badge>
          <ExportArticlePdfButton
            items={[
              {
                id: phase.id,
                docType: `Learning Phase ${phase.phase_number}`,
                title: phase.title,
                content: phase.description ?? "",
                meta: [
                  { label: "Phase", value: `#${phase.phase_number}` },
                  { label: "Status", value: phase.status.replace("_", " ").toUpperCase() },
                  { label: "Progress", value: `${phase.progress_percent}%` },
                ],
                checklist: phase.objectives ?? [],
                updatedAt: formatDate(phase.updated_at),
              },
            ]}
            preResolvedMediaMap={mediaUrlMap}
            label="Download PDF"
          />
        </div>
      </div>

      <div className="mx-auto max-w-4xl rounded border bg-card p-6 sm:p-10 space-y-6">
        <StrategyArticleRenderer
          title={`Phase ${phase.phase_number}: ${phase.title}`}
          content={phase.description ?? ""}
          mediaUrlMap={mediaUrlMap}
        />

        <div className="space-y-2 rounded-sm border bg-muted/25 p-4">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="uppercase tracking-wider text-muted-foreground">Mastery Progress</span>
            <span className="font-mono font-bold text-foreground">{phase.progress_percent}%</span>
          </div>
          <Progress value={phase.progress_percent} />
        </div>

        {phase.objectives && phase.objectives.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Objectives Checklist
            </h3>
            <ul className="space-y-2">
              {phase.objectives.map((obj, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-sm border bg-background/60 px-3 py-2 text-sm"
                >
                  {obj.completed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className={obj.completed ? "line-through text-muted-foreground" : ""}>
                    {obj.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {linkedNotes.length > 0 && (
          <div className="space-y-3 border-t pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Linked Learning Notes ({linkedNotes.length})
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {linkedNotes.map((note) => (
                <Link
                  key={note.id}
                  href={`/dashboard/notes/${note.id}`}
                  prefetch={false}
                  className="flex items-center justify-between rounded-sm border p-3 transition-colors hover:bg-accent/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{note.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {note.category} &bull; {formatDate(note.updated_at)}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
