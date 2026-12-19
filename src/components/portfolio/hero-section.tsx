import { ArrowDownRight, BarChart3, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PortfolioSettings } from "@/types/database";
import { Reveal } from "./fx/reveal";
import { HeroTitle } from "./fx/hero-title";
import { HeroBackdrop } from "./hero-backdrop";

export function HeroSection({
  settings,
  firstAnchor,
}: {
  settings: PortfolioSettings;
  firstAnchor: string;
}) {
  return (
    <section id="hero" className="relative isolate overflow-hidden border-b border-border/60 bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(120,82,51,0.10),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(214,189,150,0.08),transparent_60%)]"
      />
      <HeroBackdrop />

      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-5 px-5 py-14 text-center sm:gap-6 sm:px-6 sm:py-20 lg:py-28">
        <Reveal y={12}>
          <Badge variant="secondary" className="w-fit gap-1.5 rounded-full px-3 py-1 text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Live Journal-Backed Trading Portfolio
          </Badge>
        </Reveal>

        <div className="space-y-3 text-center">
          <HeroTitle
            text={settings.hero_name}
            className="text-balance text-4xl sm:text-5xl lg:text-[3.5rem] font-normal leading-[1.05] tracking-tight text-[#111] dark:text-foreground"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          />
          <Reveal delay={0.4} y={14}>
            <p className="text-lg font-medium text-primary sm:text-xl lg:text-2xl">
              {settings.hero_title}
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.5}>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg">
            {settings.hero_intro}
          </p>
        </Reveal>

        {settings.about_content && (
          <Reveal delay={0.6} className="w-full max-w-xl">
            <div className="surface p-4 text-left sm:p-6">
              {settings.about_heading && (
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {settings.about_heading}
                </h2>
              )}
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {settings.about_content}
              </p>
            </div>
          </Reveal>
        )}

        <Reveal delay={0.7}>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button
              asChild
              size="lg"
              className="rounded-full transition-transform duration-200 hover:-translate-y-0.5"
            >
              <a href={`#${firstAnchor}`}>
                {settings.hero_cta_label || "Explore Performance"}
                <ArrowDownRight className="h-4 w-4" />
              </a>
            </Button>
            {settings.contact_email && (
              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full transition-transform duration-200 hover:-translate-y-0.5"
              >
                <a href={`mailto:${settings.contact_email}`}>Get in Touch</a>
              </Button>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
