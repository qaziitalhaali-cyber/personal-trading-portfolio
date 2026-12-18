import { Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import type { JourneyHighlight } from "@/types/database";
import type { PortfolioSectionConfig } from "@/types/portfolio";

export function JourneyTimelineSection({
  section,
  highlights,
}: {
  section: PortfolioSectionConfig;
  highlights: JourneyHighlight[];
}) {
  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 space-y-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
        {section.subtitle && <p className="text-sm text-muted-foreground">{section.subtitle}</p>}
      </div>

      {highlights.length === 0 ? (
        <div className="rounded border border-dashed p-10 text-center text-sm text-muted-foreground">
          Add milestones in Portfolio Settings to build your public trading timeline.
        </div>
      ) : (
        <div className="relative space-y-6 before:absolute before:left-[15px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-border">
          {highlights.map((item) => (
            <div key={item.id} className="relative pl-10">
              <div className="absolute left-0 top-1 flex h-8 w-8 items-center justify-center rounded-sm border bg-card text-primary">
                <Calendar className="h-3.5 w-3.5" />
              </div>
              <div className="rounded border bg-card p-5">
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
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
