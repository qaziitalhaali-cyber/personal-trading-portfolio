import { ArrowDownRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PortfolioSettings } from "@/types/database";

export function HeroSection({
  settings,
  firstAnchor,
}: {
  settings: PortfolioSettings;
  firstAnchor: string;
}) {
  return (
    <section id="hero" className="relative overflow-hidden border-b bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(120,82,51,0.10),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(214,189,150,0.08),transparent_60%)]"
      />
      <div className="">
        <div className="max-w-full space-y-2 flex py-12 justify-between items-center flex-col">
          <Badge variant="secondary" className="w-fit gap-1.5 px-3 py-1 text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Live Journal-Backed Trading Portfolio
          </Badge>

          <div className="space-y-3 flex justify-between items-center flex-col ">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              {settings.hero_name}
            </h1>
            <p className="text-xl font-medium text-primary sm:text-2xl">
              {settings.hero_title}
            </p>
          </div>

          <p className="max-w-xl text-center leading-relaxed text-muted-foreground sm:text-lg">
            {settings.hero_intro}
          </p>

          {settings.about_content && (
            <div className="rounded border bg-card p-5">
              {settings.about_heading && (
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  {settings.about_heading}
                </h2>
              )}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {settings.about_content}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg">
              <a href={`#${firstAnchor}`}>
                {settings.hero_cta_label || "Explore Performance"}
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </Button>
            {settings.contact_email && (
              <Button asChild variant="outline" size="lg">
                <a href={`mailto:${settings.contact_email}`}>Get in Touch</a>
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
