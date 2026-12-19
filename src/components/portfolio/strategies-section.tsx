import { StrategyArticleRenderer } from "@/components/strategies/strategy-article-renderer";
import { Badge } from "@/components/ui/badge";
import type { Strategy } from "@/types/database";
import type { PortfolioSectionConfig } from "@/types/portfolio";
import { Lightbulb } from "lucide-react";
import { Reveal } from "./fx/reveal";
import { SectionHeader } from "./section-header";

export function StrategiesSection({
  section,
  strategies,
}: {
  section: PortfolioSectionConfig;
  strategies: Strategy[];
}) {
  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
      <SectionHeader title={section.title} subtitle={section.subtitle} icon={Lightbulb} />

      {strategies.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground sm:p-10">
          No strategies have been marked as public yet. Toggle any strategy to Public in your dashboard to showcase it here.
        </div>
      ) : (
        <div className="space-y-6 sm:space-y-8">
          {strategies.map((strategy) => (
            <Reveal key={strategy.id} y={36}>
              <div className="surface overflow-hidden">
                <div className="flex items-center justify-between border-b border-border/70 bg-muted/60 px-4 py-2.5 sm:px-5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  </div>
                  <Badge
                    variant={
                      strategy.status === "active"
                        ? "success"
                        : strategy.status === "testing"
                          ? "warning"
                          : "secondary"
                    }
                    className="capitalize text-[10px]"
                  >
                    {strategy.status}
                  </Badge>
                </div>
                <div className="space-y-4 p-4 sm:p-8 lg:p-10">
                  <StrategyArticleRenderer
                    title={strategy.title}
                    content={strategy.description ?? ""}
                  />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
