import { Calendar, Flag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import type { JourneyHighlight } from "@/types/database";
import type { PortfolioSectionConfig } from "@/types/portfolio";
import { Reveal } from "./fx/reveal";
import { GrowLine } from "./fx/grow-line";
import { SectionHeader } from "./section-header";

export function JourneyTimelineSection({
  section,
  highlights,
}: {
  section: PortfolioSectionConfig;
  highlights: JourneyHighlight[];
}) {
  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
      <SectionHeader title={section.title} subtitle={section.subtitle} icon={Flag} />

      {highlights.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground sm:p-10">
          <Flag className="mx-auto mb-3 h-6 w-6 text-primary/60" />
          Add milestones in Portfolio Settings to build your public trading timeline.
        </div>
      ) : (
        <div className="relative space-y-5 sm:space-y-6">
          <GrowLine axis="y" className="bottom-2 left-[15px] top-2 w-px" />
          {highlights.map((item, i) => (
            <Reveal key={item.id} delay={Math.min(i, 4) * 0.05}>
              <div className="relative pl-10">
                <div className="absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-lg border bg-card text-primary shadow-sm">
                  <Calendar className="h-3.5 w-3.5" />
                </div>
                <div className="surface p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDate(item.milestone_date)}
                    </span>
                    {item.badge && (
                      <Badge variant="secondary" className="text-[10px]">
                        {item.badge}
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold">{item.title}</h3>
                  {item.description && (
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
