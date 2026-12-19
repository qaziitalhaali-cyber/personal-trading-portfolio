import Link from "next/link";
import { Lock, TrendingUp } from "lucide-react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import type { PortfolioSectionConfig } from "@/types/portfolio";
import { SectionNav } from "./section-nav";
import { MobileDock } from "./mobile-dock";

interface PortfolioNavbarProps {
  brandName: string;
  sections: PortfolioSectionConfig[];
}

export function PortfolioNavbar({ brandName, sections }: PortfolioNavbarProps) {
  const navLinks = sections
    .filter((s) => s.enabled && s.type !== "hero")
    .sort((a, b) => a.order - b.order);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <a href="#hero" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <TrendingUp className="h-4 w-4" />
            </div>
            <span className="truncate font-semibold tracking-tight">{brandName}</span>
          </a>

          <SectionNav
            links={navLinks.slice(0, 5).map((s) => ({ id: s.id, title: s.title }))}
          />

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link href="/dashboard" prefetch={false}>
                <Lock className="h-3.5 w-3.5" /> Dashboard
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <MobileDock
        sections={sections
          .filter((s) => s.enabled)
          .sort((a, b) => a.order - b.order)
          .map((s) => ({ id: s.id, type: s.type }))}
      />
    </>
  );
}
