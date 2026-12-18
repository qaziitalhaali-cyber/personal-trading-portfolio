"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, Globe, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteTechniqueAction, toggleTechniquePublicAction } from "@/lib/actions/techniques";
import { TECHNIQUE_CATEGORIES } from "@/lib/constants";
import { useDebounce } from "@/hooks/use-debounce";
import { TechniqueFormDialog } from "./technique-form-dialog";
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
import type { Strategy, Technique } from "@/types/database";

interface TechniqueListProps {
  techniques: Technique[];
  strategies: Pick<Strategy, "id" | "title">[];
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

export function TechniqueList({
  techniques,
  strategies,
  page,
  pageSize,
  totalCount,
  totalPages,
}: TechniqueListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get("q") ?? "");
  const debouncedSearch = useDebounce(search, 300);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Technique | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Technique | null>(null);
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
      router.push(`/dashboard/techniques?${params.toString()}`);
    },
    [router, searchParams]
  );

  React.useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (debouncedSearch !== current) {
      updateParam("q", debouncedSearch);
    }
  }, [debouncedSearch, searchParams, updateParam]);

  async function handleToggle(t: Technique, checked: boolean) {
    const res = await toggleTechniquePublicAction(t.id, checked);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success(checked ? "Technique made public." : "Technique set to private.");
    router.refresh();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteTechniqueAction(deleteTarget.id);
    setDeleting(false);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success("Technique deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-5rem)] min-h-[460px]">
      <div className="shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Techniques &amp; Setups</h1>
          <p className="text-sm text-muted-foreground">
            Tactical entry triggers, trade management drills, and repeatable market setups.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> New Technique
        </Button>
      </div>

      <div className="shrink-0 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search techniques..."
            className="pl-8"
          />
        </div>
        <Select
          value={searchParams.get("category") ?? "all"}
          onValueChange={(v) => updateParam("category", v)}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {TECHNIQUE_CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Single unified container: Details bar + Scrollable rows + Pinned bottom pagination */}
      <div className="flex flex-1 min-h-0 flex-col rounded border bg-card overflow-hidden">
        <div className="shrink-0 flex items-center justify-between border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
          <span>
            <strong className="font-mono text-foreground">{totalCount}</strong>{" "}
            {totalCount === 1 ? "technique" : "techniques"}
          </span>
          <span>Click any technique title to view or download as PDF</span>
        </div>

        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 border-b">
              <tr>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Technique Title
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Category
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Parent Strategy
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
              {techniques.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    No tactical setups found.
                  </td>
                </tr>
              ) : (
                techniques.map((t) => {
                  const categoryLabel =
                    TECHNIQUE_CATEGORIES.find((c) => c.value === t.category)?.label ??
                    t.category.replace(/_/g, " ");
                  return (
                    <tr key={t.id} className="border-b transition-colors hover:bg-muted/40">
                      <td className="p-3 align-middle max-w-md">
                        <Link
                          href={`/dashboard/techniques/${t.id}`}
                          prefetch={false}
                          className="font-semibold hover:text-primary hover:underline"
                        >
                          {t.title}
                        </Link>
                        {t.description && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {stripMarkdownPreview(t.description)}
                          </p>
                        )}
                      </td>
                      <td className="p-3 align-middle">
                        <Badge variant="outline" className="capitalize text-[10px]">
                          {categoryLabel}
                        </Badge>
                      </td>
                      <td className="p-3 align-middle text-xs text-muted-foreground">
                        {t.strategy?.title ? (
                          <Link
                            href={`/dashboard/strategies/${t.strategy.id}`}
                            prefetch={false}
                            className="text-primary hover:underline"
                          >
                            {t.strategy.title}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="p-3 align-middle">
                        <Badge
                          variant={
                            t.status === "active"
                              ? "success"
                              : t.status === "testing"
                                ? "warning"
                                : "secondary"
                          }
                          className="capitalize text-[10px]"
                        >
                          {t.status}
                        </Badge>
                      </td>
                      <td className="p-3 align-middle">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={t.is_public}
                            onCheckedChange={(v) => handleToggle(t, v)}
                          />
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            {t.is_public ? (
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
                        {formatDate(t.updated_at)}
                      </td>
                      <td className="p-3 align-middle text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link
                              href={`/dashboard/techniques/${t.id}`}
                              prefetch={false}
                              title="View Technique"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <ExportArticlePdfButton
                            items={[
                              {
                                id: t.id,
                                docType: "Technique & Setup",
                                title: t.title,
                                content: t.description ?? "",
                                meta: [
                                  { label: "Category", value: categoryLabel },
                                  ...(t.strategy?.title
                                    ? [{ label: "Parent Strategy", value: t.strategy.title }]
                                    : []),
                                  { label: "Status", value: t.status.toUpperCase() },
                                ],
                                updatedAt: formatDate(t.updated_at),
                              },
                            ]}
                            iconOnly
                            variant="ghost"
                            className="h-8 w-8"
                            title="Download Technique PDF"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditing(t);
                              setDialogOpen(true);
                            }}
                            title="Edit Technique"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(t)}
                            title="Delete Technique"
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
          basePath="/dashboard/techniques"
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          itemLabel="techniques"
        />
      </div>

      <TechniqueFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        technique={editing}
        strategies={strategies}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Technique?"
        description={`Remove "${deleteTarget?.title}" permanently?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
