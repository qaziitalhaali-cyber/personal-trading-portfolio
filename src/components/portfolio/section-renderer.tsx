import { HeroSection } from "./hero-section";
import { PerformanceSection } from "./performance-section";
import { EquityCurveChart } from "./equity-curve-chart";
import { StrategiesSection } from "./strategies-section";
import { TechniquesSection } from "./techniques-section";
import { JourneyTimelineSection } from "./journey-timeline-section";
import { LearningPhasesSection } from "./learning-phases-section";
import { FooterContactSection } from "./footer-contact-section";
import type { PublicPortfolioData } from "@/types/portfolio";

export function SectionRenderer({ data }: { data: PublicPortfolioData }) {
  const ordered = [...data.settings.sections_config]
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  const contactSection = data.settings.sections_config.find((s) => s.type === "contact");
  const bodySections = ordered.filter((s) => s.type !== "contact");
  const firstNonHeroAnchor =
    bodySections.find((s) => s.type !== "hero")?.id ?? contactSection?.id ?? "contact";

  return (
    <>
      <main>
        {bodySections.map((section) => {
          switch (section.type) {
            case "hero":
              return (
                <HeroSection
                  key={section.id}
                  settings={data.settings}
                  firstAnchor={firstNonHeroAnchor}
                />
              );
            case "performance":
              return (
                <PerformanceSection
                  key={section.id}
                  section={section}
                  stats={data.stats}
                />
              );
            case "equity_curve":
              return data.settings.show_equity_curve ? (
                <EquityCurveChart
                  key={section.id}
                  section={section}
                  data={data.equityCurve}
                  mode={data.settings.equity_curve_mode}
                />
              ) : null;
            case "strategies":
              return (
                <StrategiesSection
                  key={section.id}
                  section={section}
                  strategies={data.strategies}
                />
              );
            case "techniques":
              return (
                <TechniquesSection
                  key={section.id}
                  section={section}
                  techniques={data.techniques}
                />
              );
            case "journey":
              return (
                <JourneyTimelineSection
                  key={section.id}
                  section={section}
                  highlights={data.highlights}
                />
              );
            case "learning":
              return (
                <LearningPhasesSection
                  key={section.id}
                  section={section}
                  phases={data.learningPhases}
                />
              );
            default:
              return null;
          }
        })}
      </main>
      <FooterContactSection section={contactSection} settings={data.settings} />
    </>
  );
}
