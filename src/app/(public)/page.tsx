import type { Metadata } from "next";
import { getPublicPortfolioData } from "@/lib/queries/public-portfolio";
import { PortfolioNavbar } from "@/components/portfolio/navbar";
import { SectionRenderer } from "@/components/portfolio/section-renderer";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPublicPortfolioData();
  return {
    title: data.settings.site_title,
    description:
      data.settings.meta_description ||
      "Personal trading portfolio, verified performance statistics, and strategies.",
  };
}

export default async function PublicPortfolioPage() {
  const data = await getPublicPortfolioData();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PortfolioNavbar
        brandName={data.settings.site_title}
        sections={data.settings.sections_config}
      />
      <SectionRenderer data={data} />
    </div>
  );
}
