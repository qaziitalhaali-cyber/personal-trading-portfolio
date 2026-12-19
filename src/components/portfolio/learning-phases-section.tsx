import { BookOpen, CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "./fx/reveal";
import { TiltCard } from "./fx/tilt-card";
import { GrowLine } from "./fx/grow-line";
import { SectionHeader } from "./section-header";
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
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
      <SectionHeader title={section.title} subtitle={section.subtitle} icon={BookOpen} />

      {phases.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground sm:p-10">
          <BookOpen className="mx-auto mb-3 h-6 w-6 text-primary/60" />
          Create learning phases in your dashboard to showcase your progression roadmap.
        </div>
      ) : (
        <div className="relative">
          <GrowLine axis="x" className="-top-3 left-6 right-6 hidden h-px md:block" />
          <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
            {phases.map((phase, i) => (
              <Reveal key={phase.id} delay={Math.min(i, 5) * 0.08} className="h-full">
                <TiltCard className="surface flex h-full flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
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
                    <h3 className="text-base font-semibold tracking-tight">{phase.title}</h3>
                    {phase.description && (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {phase.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4">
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
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
