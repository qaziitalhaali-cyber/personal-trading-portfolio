import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe, Lock } from "lucide-react";
import { getTechniqueWithMediaById } from "@/lib/actions/techniques";
import { TECHNIQUE_CATEGORIES } from "@/lib/constants";
import { StrategyArticleRenderer } from "@/components/strategies/strategy-article-renderer";
import { ExportArticlePdfButton } from "@/components/shared/export-article-pdf-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TechniqueViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getTechniqueWithMediaById(id);

  if (!result) {
    notFound();
  }

  const { technique, mediaUrlMap } = result;
  const categoryLabel =
    TECHNIQUE_CATEGORIES.find((c) => c.value === technique.category)?.label ??
    technique.category.replace(/_/g, " ");

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/techniques">
            <ArrowLeft className="h-4 w-4" /> Back to Techniques
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="capitalize text-[10px]">
            {categoryLabel}
          </Badge>
          {technique.strategy?.title && (
            <Link href={`/dashboard/strategies/${technique.strategy.id}`} prefetch={false}>
              <Badge variant="secondary" className="text-[10px] hover:underline">
                Strategy: {technique.strategy.title}
              </Badge>
            </Link>
          )}
          <Badge
            variant={
              technique.status === "active"
                ? "success"
                : technique.status === "testing"
                  ? "warning"
                  : "secondary"
            }
            className="capitalize text-[10px]"
          >
            {technique.status}
          </Badge>
          <Badge variant={technique.is_public ? "success" : "outline"} className="gap-1 text-[10px]">
            {technique.is_public ? (
              <>
                <Globe className="h-3 w-3" /> Public
              </>
            ) : (
              <>
                <Lock className="h-3 w-3" /> Private
              </>
            )}
          </Badge>
          <ExportArticlePdfButton
            items={[
              {
                id: technique.id,
                docType: "Technique & Setup",
                title: technique.title,
                content: technique.description ?? "",
                meta: [
                  { label: "Category", value: categoryLabel },
                  ...(technique.strategy?.title
                    ? [{ label: "Parent Strategy", value: technique.strategy.title }]
                    : []),
                  { label: "Status", value: technique.status.toUpperCase() },
                ],
                updatedAt: formatDate(technique.updated_at),
              },
            ]}
            preResolvedMediaMap={mediaUrlMap}
            label="Download PDF"
          />
        </div>
      </div>

      <div className="mx-auto max-w-4xl rounded border bg-card p-6 sm:p-10">
        <StrategyArticleRenderer
          title={technique.title}
          content={technique.description ?? ""}
          mediaUrlMap={mediaUrlMap}
        />
      </div>
    </div>
  );
}
