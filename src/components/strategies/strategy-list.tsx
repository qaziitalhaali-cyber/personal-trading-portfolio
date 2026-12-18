"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, Globe, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteStrategyAction, toggleStrategyPublicAction } from "@/lib/actions/strategies";
import { getStrategyCategory } from "@/lib/schemas/strategy";
import { STRATEGY_CATEGORIES } from "@/lib/constants";
import { useDebounce } from "@/hooks/use-debounce";
import { StrategyFormDialog } from "./strategy-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataPaginationBar } from "@/components/shared/data-pagination-bar";
import { ExportArticlePdfButton } from "@/components/shared/export-article-pdf-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/utils";
import type { Strategy } from "@/types/database";

interface StrategyListProps {
  strategies: Strategy[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

function stripMarkdownPreview(content: string): string {
  return (content || "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "[Chart]")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_`>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getCategoryLabel(val: string): string {
  return STRATEGY_CATEGORIES.find((c) => c.value === val)?.label ?? val.replace(/_/g, " ");
}

export function StrategyList({
  strategies,
  page,
  pageSize,
  totalCount,
  totalPages,
}: StrategyListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get("q") ?? "");
  const debouncedSearch = useDebounce(search, 300);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Strategy | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Strategy | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const updateParam = React.useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      params.set("page", "1");
      router.push(`/dashboard/strategies?${params.toString()}`);
    },
    [router, searchParams]
  );

  React.useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (debouncedSearch !== current) {
      updateParam("q", debouncedSearch);
    }
  }, [debouncedSearch, searchParams, updateParam]);

  async function handleTogglePublic(strategy: Strategy, checked: boolean) {
    const res = await toggleStrategyPublicAction(strategy.id, checked);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success(
      checked
        ? `"${strategy.title}" published to landing page.`
        : `"${strategy.title}" hidden from landing page.`
    );
    router.refresh();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteStrategyAction(deleteTarget.id);
    setDeleting(false);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success("Strategy deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-5rem)] min-h-[460px]">
      <div className="shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trading Strategies</h1>
          <p className="text-sm text-muted-foreground">
            Write clean playbooks with headings, bold notes, links, and inline reference charts.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New Strategy
        </Button>
      </div>

      <div className="shrink-0 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search strategies..."
            className="pl-8"
          />
        </div>
        <Select
          value={searchParams.get("status") ?? "all"}
          onValueChange={(v) => updateParam("status", v)}
        >
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="testing">Testing</SelectItem>
            <SelectItem value="retired">Retired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Single unified container: Details bar + Scrollable rows + Pinned bottom pagination */}
      <div className="flex flex-1 min-h-0 flex-col rounded border bg-card overflow-hidden">
        <div className="shrink-0 flex items-center justify-between border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
          <span>
            <strong className="font-mono text-foreground">{totalCount}</strong>{" "}
            {totalCount === 1 ? "strategy" : "strategies"}
          </span>
          <span>Click any strategy title to view or download as PDF</span>
        </div>

        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 border-b">
              <tr>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Strategy Heading
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Category
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Status
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Landing Page
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Updated
                </th>
                <th className="h-10 px-3 text-right align-middle font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {strategies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground">
                    No strategies found. Create your first strategy article above.
                  </td>
                </tr>
              ) : (
                strategies.map((s) => {
                  const categoryVal = getStrategyCategory(s.custom_fields);
                  const categoryLabel = getCategoryLabel(categoryVal);
                  return (
                    <tr key={s.id} className="border-b transition-colors hover:bg-muted/40">
                      <td className="p-3 align-middle max-w-md">
                        <Link
                          href={`/dashboard/strategies/${s.id}`}
                          prefetch={false}
                          className="font-semibold hover:text-primary hover:underline"
                        >
                          {s.title}
                        </Link>
                        {s.description && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {stripMarkdownPreview(s.description)}
                          </p>
                        )}
                      </td>
                      <td className="p-3 align-middle">
                        <Badge variant="outline" className="capitalize text-[10px]">
                          {categoryLabel}
                        </Badge>
                      </td>
                      <td className="p-3 align-middle">
                        <Badge
                          variant={
                            s.status === "active"
                              ? "success"
                              : s.status === "testing"
                                ? "warning"
                                : "secondary"
                          }
                          className="capitalize text-[10px]"
                        >
                          {s.status}
                        </Badge>
                      </td>
                      <td className="p-3 align-middle">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={s.is_public}
                            onCheckedChange={(v) => handleTogglePublic(s, v)}
                          />
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            {s.is_public ? (
                              <>
                                <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Public
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5" /> Private
                              </>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 align-middle text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(s.updated_at)}
                      </td>
                      <td className="p-3 align-middle text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link
                              href={`/dashboard/strategies/${s.id}`}
                              prefetch={false}
                              title="View Strategy Article"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <ExportArticlePdfButton
                            items={[
                              {
                                id: s.id,
                                docType: "Trading Strategy",
                                title: s.title,
                                content: s.description ?? "",
                                meta: [
                                  { label: "Category", value: categoryLabel },
                                  { label: "Status", value: s.status.toUpperCase() },
                                ],
                                updatedAt: formatDate(s.updated_at),
                              },
                            ]}
                            iconOnly
                            variant="ghost"
                            className="h-8 w-8"
                            title="Download Strategy PDF"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditing(s);
                              setDialogOpen(true);
                            }}
                            title="Edit Strategy"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(s)}
                            title="Delete Strategy"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <DataPaginationBar
          basePath="/dashboard/strategies"
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          itemLabel="strategies"
        />
      </div>

      <StrategyFormDialog open={dialogOpen} onOpenChange={setDialogOpen} strategy={editing} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Strategy?"
        description={`Delete "${deleteTarget?.title}"? Existing trades linked to this strategy will remain intact.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
