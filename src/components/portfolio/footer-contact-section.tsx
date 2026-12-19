import { ExternalLink, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PortfolioSettings } from "@/types/database";
import type { PortfolioSectionConfig } from "@/types/portfolio";

export function FooterContactSection({
  section,
  settings,
}: {
  section?: PortfolioSectionConfig;
  settings: PortfolioSettings;
}) {
  return (
    <footer id={section?.id || "contact"} className="border-t bg-muted/20">
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-12 sm:px-6 sm:pt-14">
        {section?.enabled && (
          <div className="surface mb-10 flex flex-col items-start justify-between gap-5 p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-8">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold tracking-tight">{section.title}</h2>
              {section.subtitle && (
                <p className="text-sm text-muted-foreground">{section.subtitle}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {settings.contact_email && (
                <Button asChild className="max-w-full rounded-full">
                  <a href={`mailto:${settings.contact_email}`}>
                    <Mail className="h-4 w-4 shrink-0" />
                    <span className="truncate">{settings.contact_email}</span>
                  </a>
                </Button>
              )}
              {(settings.social_links ?? []).map((link, idx) => (
                <Button key={idx} asChild variant="outline">
                  <a href={link.url} target="_blank" rel="noreferrer">
                    {link.label} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
          <p>{settings.footer_text || "Built with discipline & strict risk management."}</p>
          <p>
            &copy; {new Date().getFullYear()} {settings.hero_name}
          </p>
        </div>
      </div>
    </footer>
  );
}
