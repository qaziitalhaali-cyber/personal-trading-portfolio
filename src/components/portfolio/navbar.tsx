import Link from "next/link";
import { Lock, TrendingUp } from "lucide-react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import type { PortfolioSectionConfig } from "@/types/portfolio";

interface PortfolioNavbarProps {
  brandName: string;
  sections: PortfolioSectionConfig[];
}

export function PortfolioNavbar({ brandName, sections }: PortfolioNavbarProps) {
  const navLinks = sections
    .filter((s) => s.enabled && s.type !== "hero")
    .sort((a, b) => a.order - b.order);

  return (
    <header className="sticky top-0 z-40 border-b bg-card">
      <div className="mx-auto flex h-14 items-center justify-between px-4 sm:px-6">
        <a href="#hero" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary text-primary-foreground">
            <TrendingUp className="h-4 w-4" />
          </div>
          <span className="font-semibold tracking-tight">{brandName}</span>
        </a>

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.slice(0, 5).map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {section.title}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard" prefetch={false}>
              <Lock className="h-3.5 w-3.5" /> Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
