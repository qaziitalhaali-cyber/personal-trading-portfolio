import { Crosshair } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "./fx/reveal";
import { TiltCard } from "./fx/tilt-card";
import { SectionHeader } from "./section-header";
import type { Technique } from "@/types/database";
import type { PortfolioSectionConfig } from "@/types/portfolio";

export function TechniquesSection({
  section,
  techniques,
}: {
  section: PortfolioSectionConfig;
  techniques: Technique[];
}) {
  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
      <SectionHeader title={section.title} subtitle={section.subtitle} icon={Crosshair} />

      {techniques.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground sm:p-10">
          No public techniques selected yet.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {techniques.map((t, i) => (
            <Reveal key={t.id} delay={Math.min(i, 5) * 0.06} className="h-full">
              <TiltCard className="surface h-full p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                    <Crosshair className="h-4 w-4" />
                  </span>
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {t.category.replace("_", " ")}
                  </Badge>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight">{t.title}</h3>
                {t.description && (
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {t.description}
                  </p>
                )}
                {t.execution_steps && t.execution_steps.length > 0 && (
                  <ol className="mt-4 list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
                    {t.execution_steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                )}
              </TiltCard>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
