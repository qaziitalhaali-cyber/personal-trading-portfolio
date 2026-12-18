import { CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { LearningPhase } from "@/types/database";
import type { PortfolioSectionConfig } from "@/types/portfolio";

export function LearningPhasesSection({
  section,
  phases,
}: {
  section: PortfolioSectionConfig;
  phases: LearningPhase[];
}) {
  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 space-y-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
        {section.subtitle && <p className="text-sm text-muted-foreground">{section.subtitle}</p>}
      </div>

      {phases.length === 0 ? (
        <div className="rounded border border-dashed p-10 text-center text-sm text-muted-foreground">
          Create learning phases in your dashboard to showcase your progression roadmap.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {phases.map((phase) => (
            <Card key={phase.id} className="flex flex-col justify-between">
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">Phase {phase.phase_number}</Badge>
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
                </div>
                <CardTitle className="text-base">{phase.title}</CardTitle>
                {phase.description && <CardDescription>{phase.description}</CardDescription>}
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Mastery Progress</span>
                    <span className="font-mono font-semibold text-foreground">
                      {phase.progress_percent}%
                    </span>
                  </div>
                  <Progress value={phase.progress_percent} />
                </div>

                {phase.objectives && phase.objectives.length > 0 && (
                  <ul className="space-y-1.5 text-xs">
                    {phase.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        {obj.completed ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        ) : (
                          <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        )}
                        <span className={obj.completed ? "text-muted-foreground line-through" : ""}>
                          {obj.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
