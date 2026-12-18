import { StrategyArticleRenderer } from "@/components/strategies/strategy-article-renderer";
import { Badge } from "@/components/ui/badge";
import type { Strategy } from "@/types/database";
import type { PortfolioSectionConfig } from "@/types/portfolio";

export function StrategiesSection({
  section,
  strategies,
}: {
  section: PortfolioSectionConfig;
  strategies: Strategy[];
}) {
  return (
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 space-y-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
        {section.subtitle && <p className="text-sm text-muted-foreground">{section.subtitle}</p>}
      </div>

      {strategies.length === 0 ? (
        <div className="rounded border border-dashed p-10 text-center text-sm text-muted-foreground">
          No strategies have been marked as public yet. Toggle any strategy to Public in your dashboard to showcase it here.
        </div>
      ) : (
        <div className="space-y-8">
          {strategies.map((strategy) => (
            <div
              key={strategy.id}
              className="rounded border bg-card p-6 sm:p-10 space-y-4"
            >
              <div className="flex items-center justify-end">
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
              <StrategyArticleRenderer
                title={strategy.title}
                content={strategy.description ?? ""}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
