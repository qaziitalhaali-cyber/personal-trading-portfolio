"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { resolveEmbeddedMediaUrlsAction } from "@/lib/actions/media";
import { extractEmbeddedMediaIds } from "@/lib/schemas/strategy";
import { slugify } from "@/lib/utils";
import type { ArticlePdfItem } from "@/lib/pdf/article-pdf-document";

interface ExportArticlePdfButtonProps {
  items: ArticlePdfItem[];
  mode?: "single" | "merged" | "separate";
  mergedFileName?: string;
  label?: string;
  iconOnly?: boolean;
  title?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  disabled?: boolean;
  preResolvedMediaMap?: Record<string, string>;
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportArticlePdfButton({
  items,
  mode = "single",
  mergedFileName,
  label = "Download PDF",
  iconOnly = false,
  title,
  variant = "outline",
  size = "sm",
  className,
  disabled = false,
  preResolvedMediaMap,
}: ExportArticlePdfButtonProps) {
  const [generating, setGenerating] = React.useState(false);

  async function handleDownload() {
    if (!items.length) {
      toast.error("Select at least one item to download.");
      return;
    }

    setGenerating(true);
    try {
      // Collect any embedded media://<id> tokens across all items
      const allMediaIds = Array.from(
        new Set(items.flatMap((it) => extractEmbeddedMediaIds(it.content)))
      );

      let mediaUrlMap: Record<string, string> = { ...(preResolvedMediaMap ?? {}) };
      const missingIds = allMediaIds.filter((id) => !mediaUrlMap[id]);
      if (missingIds.length > 0) {
        const fetched = await resolveEmbeddedMediaUrlsAction(missingIds);
        mediaUrlMap = { ...mediaUrlMap, ...fetched };
      }

      const [{ pdf }, { ArticlePdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/lib/pdf/article-pdf-document"),
      ]);

      if (mode === "separate") {
        for (const item of items) {
          const blob = await pdf(
            <ArticlePdfDocument
              items={[item]}
              documentTitle={item.title}
              mediaUrlMap={mediaUrlMap}
            />
          ).toBlob();
          const safeName = slugify(item.title) || "document";
          triggerBlobDownload(blob, `${safeName}.pdf`);
          // Brief pause so the browser doesn't throttle consecutive downloads
          await new Promise((r) => setTimeout(r, 180));
        }
        toast.success(`Downloaded ${items.length} separate PDF file(s).`);
        return;
      }

      const docTitle =
        items.length === 1
          ? items[0].title
          : mergedFileName?.replace(/\.pdf$/i, "") || "Merged Trading Notes";

      const blob = await pdf(
        <ArticlePdfDocument
          items={items}
          documentTitle={docTitle}
          mediaUrlMap={mediaUrlMap}
        />
      ).toBlob();

      const fileName =
        mergedFileName ||
        (items.length === 1
          ? `${slugify(items[0].title) || "document"}.pdf`
          : `notes-merged-${new Date().toISOString().slice(0, 10)}.pdf`);

      triggerBlobDownload(blob, fileName);
      toast.success(
        items.length === 1
          ? `Downloaded "${items[0].title}" as PDF.`
          : `Merged ${items.length} notes into one PDF.`
      );
    } catch (err) {
      console.error("PDF export failed:", err);
      toast.error("Failed to generate PDF.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={iconOnly ? "icon" : size}
      className={className}
      title={title || label}
      disabled={disabled || generating || items.length === 0}
      onClick={handleDownload}
    >
      {generating ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="h-3.5 w-3.5" />
      )}
      {!iconOnly && (generating ? "Generating..." : label)}
    </Button>
  );
}
