"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 15, 25, 50, 100] as const;

interface DataPaginationBarProps {
  basePath: string;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  pageSizeOptions?: readonly number[];
  itemLabel?: string;
}

export function DataPaginationBar({
  basePath,
  page,
  pageSize,
  totalCount,
  totalPages,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  itemLabel = "rows",
}: DataPaginationBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const startItem = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalCount, safePage * pageSize);

  function navigateWithParams(patch: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      params.set(k, v);
    }
    router.push(`${basePath}?${params.toString()}`);
  }

  return (
    <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t bg-card px-4 py-2.5 text-xs">
      <p className="text-muted-foreground">
        Showing{" "}
        <strong className="font-mono text-foreground">
          {startItem}–{endItem}
        </strong>{" "}
        of <strong className="font-mono text-foreground">{totalCount}</strong> {itemLabel}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-muted-foreground">
          <span>Rows:</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) =>
              navigateWithParams({ pageSize: e.target.value, page: "1" })
            }
            className="h-8 rounded-sm border border-input bg-background px-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        {/* Jump to page dropdown */}
        <label className="flex items-center gap-1.5 text-muted-foreground">
          <span>Page:</span>
          <select
            aria-label="Select page"
            value={safePage}
            onChange={(e) => navigateWithParams({ page: e.target.value })}
            className="h-8 rounded-sm border border-input bg-background px-2 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
          >
            {Array.from({ length: safeTotalPages }, (_, idx) => idx + 1).map((p) => (
              <option key={p} value={p}>
                {p} / {safeTotalPages}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={safePage <= 1}
            onClick={() => navigateWithParams({ page: String(safePage - 1) })}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={safePage >= safeTotalPages}
            onClick={() => navigateWithParams({ page: String(safePage + 1) })}
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
