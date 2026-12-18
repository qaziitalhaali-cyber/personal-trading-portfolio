import { Crosshair } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    <section id={section.id} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 space-y-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{section.title}</h2>
        {section.subtitle && <p className="text-sm text-muted-foreground">{section.subtitle}</p>}
      </div>

      {techniques.length === 0 ? (
        <div className="rounded border border-dashed p-10 text-center text-sm text-muted-foreground">
          No public techniques selected yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {techniques.map((t) => (
            <Card key={t.id}>
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Crosshair className="h-4 w-4 text-primary" />
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {t.category.replace("_", " ")}
                  </Badge>
                </div>
                <CardTitle className="text-base">{t.title}</CardTitle>
                {t.description && <CardDescription>{t.description}</CardDescription>}
              </CardHeader>
              {t.execution_steps && t.execution_steps.length > 0 && (
                <CardContent>
                  <ol className="space-y-1 text-xs text-muted-foreground list-decimal pl-4">
                    {t.execution_steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
