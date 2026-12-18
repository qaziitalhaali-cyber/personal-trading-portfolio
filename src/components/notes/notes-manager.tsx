"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, Pin, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteLearningNoteAction } from "@/lib/actions/learning";
import { NOTE_CATEGORIES } from "@/lib/constants";
import { useDebounce } from "@/hooks/use-debounce";
import { NoteFormDialog } from "./note-form-dialog";
import { PhasesManager } from "./phases-manager";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataPaginationBar } from "@/components/shared/data-pagination-bar";
import { ExportArticlePdfButton } from "@/components/shared/export-article-pdf-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/utils";
import type { ArticlePdfItem } from "@/lib/pdf/article-pdf-document";
import type { LearningNote, LearningPhase } from "@/types/database";

interface NotesManagerProps {
  notes: LearningNote[];
  phases: LearningPhase[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

function toPdfItem(note: LearningNote): ArticlePdfItem {
  const catLabel =
    NOTE_CATEGORIES.find((c) => c.value === note.category)?.label ?? note.category;
  return {
    id: note.id,
    docType: "Learning Note",
    title: note.title,
    content: note.content ?? "",
    meta: [
      { label: "Category", value: catLabel },
      ...(note.phase?.title ? [{ label: "Phase", value: note.phase.title }] : []),
    ],
    updatedAt: formatDate(note.updated_at),
  };
}

function stripMarkdownPreview(content: string): string {
  return (content || "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "[Image]")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_`>-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function NotesManager({
  notes,
  phases,
  page,
  pageSize,
  totalCount,
  totalPages,
}: NotesManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = React.useState(searchParams.get("q") ?? "");
  const debouncedSearch = useDebounce(search, 300);

  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LearningNote | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<LearningNote | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  // Drop stale selections when navigating pages
  React.useEffect(() => {
    const visibleIds = new Set(notes.map((n) => n.id));
    setSelectedIds((prev) => prev.filter((id) => visibleIds.has(id)));
  }, [notes]);

  const updateParam = React.useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      params.set("page", "1");
      router.push(`/dashboard/notes?${params.toString()}`);
    },
    [router, searchParams]
  );

  React.useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (debouncedSearch !== current) {
      updateParam("q", debouncedSearch);
    }
  }, [debouncedSearch, searchParams, updateParam]);

  const selectedNotes = notes.filter((n) => selectedIds.includes(n.id));
  const selectedPdfItems = selectedNotes.map(toPdfItem);
  const allVisibleSelected =
    notes.length > 0 && notes.every((n) => selectedIds.includes(n.id));

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(notes.map((n) => n.id));
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteLearningNoteAction(deleteTarget.id);
    setDeleting(false);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success("Note deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 h-[calc(100vh-5rem)] min-h-[480px]">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight">Learning Notes &amp; Roadmap</h1>
        <p className="text-sm text-muted-foreground">
          Capture psychology lessons, technical study notes, and track your public learning phases.
        </p>
      </div>

      <Tabs defaultValue="notes" className="flex flex-1 min-h-0 flex-col">
        <div className="shrink-0">
          <TabsList>
            <TabsTrigger value="notes">Learning Notes ({totalCount})</TabsTrigger>
            <TabsTrigger value="phases">Learning Phases ({phases.length})</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="notes" className="flex flex-1 min-h-0 flex-col gap-3 mt-3">
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative w-full max-w-xs">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes..."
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
                  {NOTE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> New Note
            </Button>
          </div>

          {/* Unified container: Details + Selection PDF Actions | Scrollable notes | Pinned bottom pagination */}
          <div className="flex flex-1 min-h-0 flex-col rounded border bg-card overflow-hidden">
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2 text-xs">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    disabled={notes.length === 0}
                    className="h-4 w-4 rounded-sm border-input accent-primary cursor-pointer"
                  />
                  <span className="text-muted-foreground">
                    <strong className="font-mono text-foreground">{totalCount}</strong>{" "}
                    {totalCount === 1 ? "note" : "notes"}
                    {selectedNotes.length > 0 && (
                      <span className="ml-1.5 font-medium text-primary">
                        ({selectedNotes.length} selected)
                      </span>
                    )}
                  </span>
                </label>
                {selectedNotes.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setSelectedIds([])}
                  >
                    Clear
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedNotes.length > 0 ? (
                  <>
                    <ExportArticlePdfButton
                      items={selectedPdfItems}
                      mode="separate"
                      label={`Download Separate (${selectedNotes.length})`}
                      variant="outline"
                      size="sm"
                    />
                    <ExportArticlePdfButton
                      items={selectedPdfItems}
                      mode="merged"
                      mergedFileName={`learning-notes-merged-${new Date().toISOString().slice(0, 10)}.pdf`}
                      label={`Download Merged PDF (${selectedNotes.length})`}
                      variant="default"
                      size="sm"
                    />
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    Select notes to download separately or merge into one PDF
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto p-4">
              {notes.length === 0 ? (
                <div className="rounded border border-dashed p-12 text-center text-sm text-muted-foreground">
                  No learning notes found.
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {notes.map((n) => {
                    const isChecked = selectedIds.includes(n.id);
                    return (
                      <Card
                        key={n.id}
                        className={`flex flex-col justify-between transition-colors ${
                          isChecked ? "border-primary bg-primary/[0.03]" : ""
                        }`}
                      >
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                aria-label={`Select note ${n.title}`}
                                checked={isChecked}
                                onChange={() => toggleSelect(n.id)}
                                className="mt-1 h-4 w-4 shrink-0 rounded-sm border-input accent-primary cursor-pointer"
                              />
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {n.is_pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-primary" />}
                                  <Link
                                    href={`/dashboard/notes/${n.id}`}
                                    prefetch={false}
                                    className="truncate hover:text-primary hover:underline"
                                  >
                                    <CardTitle className="text-base truncate">{n.title}</CardTitle>
                                  </Link>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Badge variant="secondary" className="capitalize text-[10px]">
                                    {n.category}
                                  </Badge>
                                  {n.phase?.title && (
                                    <Badge variant="outline" className="text-[10px]">
                                      {n.phase.title}
                                    </Badge>
                                  )}
                                  <span className="text-[11px] text-muted-foreground">
                                    {formatDate(n.updated_at)}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                                <Link
                                  href={`/dashboard/notes/${n.id}`}
                                  prefetch={false}
                                  title="View Note"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Link>
                              </Button>
                              <ExportArticlePdfButton
                                items={[toPdfItem(n)]}
                                iconOnly
                                variant="ghost"
                                className="h-8 w-8"
                                title="Download Note PDF"
                              />
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => {
                                  setEditing(n);
                                  setDialogOpen(true);
                                }}
                                title="Edit Note"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive"
                                onClick={() => setDeleteTarget(n)}
                                title="Delete Note"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="line-clamp-3 text-sm text-muted-foreground">
                            {stripMarkdownPreview(n.content)}
                          </p>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            <DataPaginationBar
              basePath="/dashboard/notes"
              page={page}
              pageSize={pageSize}
              totalCount={totalCount}
              totalPages={totalPages}
              itemLabel="notes"
            />
          </div>
        </TabsContent>

        <TabsContent value="phases" className="flex-1 min-h-0 overflow-auto mt-3">
          <PhasesManager phases={phases} />
        </TabsContent>
      </Tabs>

      <NoteFormDialog open={dialogOpen} onOpenChange={setDialogOpen} note={editing} phases={phases} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Note?"
        description={`Delete "${deleteTarget?.title}" permanently?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
