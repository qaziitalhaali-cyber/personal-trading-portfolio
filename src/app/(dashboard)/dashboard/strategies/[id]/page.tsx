import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe, Lock } from "lucide-react";
import { getStrategyWithMediaById } from "@/lib/actions/strategies";
import { getStrategyCategory } from "@/lib/schemas/strategy";
import { STRATEGY_CATEGORIES } from "@/lib/constants";
import { StrategyArticleRenderer } from "@/components/strategies/strategy-article-renderer";
import { ExportArticlePdfButton } from "@/components/shared/export-article-pdf-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function StrategyViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getStrategyWithMediaById(id);

  if (!result) {
    notFound();
  }

  const { strategy, mediaUrlMap } = result;
  const categoryVal = getStrategyCategory(strategy.custom_fields);
  const categoryLabel =
    STRATEGY_CATEGORIES.find((c) => c.value === categoryVal)?.label ??
    categoryVal.replace(/_/g, " ");

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href="/dashboard/strategies">
            <ArrowLeft className="h-4 w-4" /> Back to Strategies
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="capitalize text-[10px]">
            {categoryLabel}
          </Badge>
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
          <Badge variant={strategy.is_public ? "success" : "outline"} className="gap-1 text-[10px]">
            {strategy.is_public ? (
              <>
                <Globe className="h-3 w-3" /> Public on Landing Page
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
                id: strategy.id,
                docType: "Trading Strategy",
                title: strategy.title,
                content: strategy.description ?? "",
                meta: [
                  { label: "Category", value: categoryLabel },
                  { label: "Status", value: strategy.status.toUpperCase() },
                ],
                updatedAt: formatDate(strategy.updated_at),
              },
            ]}
            preResolvedMediaMap={mediaUrlMap}
            label="Download PDF"
          />
        </div>
      </div>

      {/* Exact editorial article layout shared 1:1 with the public landing page */}
      <div className="mx-auto max-w-4xl rounded border bg-card p-6 sm:p-10">
        <StrategyArticleRenderer
          title={strategy.title}
          content={strategy.description ?? ""}
          mediaUrlMap={mediaUrlMap}
        />
      </div>
    </div>
  );
}
