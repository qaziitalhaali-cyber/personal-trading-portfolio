"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Globe,
  Lock,
  RefreshCw,
  Trash2,
  ExternalLink,
  Search,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { deleteMediaAction, toggleMediaPublicAction } from "@/lib/actions/media";
import { useDebounce } from "@/hooks/use-debounce";
import { useMediaUpload } from "@/hooks/use-media-upload";
import { extractClipboardImageFiles, MediaUploader } from "./media-uploader";
import { DataPaginationBar } from "@/components/shared/data-pagination-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { MEDIA_FOLDERS } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/utils";
import type { MediaFile, MediaFolder } from "@/types/database";

const MEDIA_PAGE_SIZES = [12, 24, 48, 96] as const;

interface MediaGalleryProps {
  initialFiles: MediaFile[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export function MediaGallery({
  initialFiles,
  page,
  pageSize,
  totalCount,
  totalPages,
}: MediaGalleryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [files, setFiles] = React.useState<MediaFile[]>(initialFiles);
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const debouncedQuery = useDebounce(query, 300);

  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = React.useState<MediaFile | null>(null);
  const { uploadFile, isUploading: isPasting } = useMediaUpload();

  // Direct Ctrl+V paste anywhere on Media Manager page to store clipboard images immediately
  React.useEffect(() => {
    if (uploadOpen) return;

    async function handlePagePaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const images = extractClipboardImageFiles(e.clipboardData);
      if (images.length === 0) return;

      e.preventDefault();
      const activeFolder = searchParams.get("folder");
      const targetFolder: MediaFolder =
        activeFolder && activeFolder !== "all" ? (activeFolder as MediaFolder) : "general";

      for (const img of images) {
        const uploaded = await uploadFile(img, { folder: targetFolder, isPublic: false });
        if (uploaded) {
          toast.success(`Pasted & saved ${uploaded.file_name} to Media Library.`);
          setFiles((prev) => [uploaded, ...prev]);
          router.refresh();
        }
      }
    }

    window.addEventListener("paste", handlePagePaste);
    return () => window.removeEventListener("paste", handlePagePaste);
  }, [uploadOpen, searchParams, uploadFile, router]);

  React.useEffect(() => {
    setFiles(initialFiles);
  }, [initialFiles]);

  const updateParam = React.useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === "all") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      params.set("page", "1");
      router.push(`/dashboard/media?${params.toString()}`);
    },
    [router, searchParams]
  );

  React.useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (debouncedQuery !== current) {
      updateParam("q", debouncedQuery);
    }
  }, [debouncedQuery, searchParams, updateParam]);

  async function handleSync() {
    setSyncing(true);
    try {
      const res = await fetch("/api/media/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed.");
      toast.success(
        `Synced with Supabase Storage: ${data.liveObjectCount} live objects (${formatBytes(data.liveTotalBytes)}).`
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to sync with Supabase Storage.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleDelete() {
    if (!confirmTarget) return;
    setDeletingId(confirmTarget.id);
    const res = await deleteMediaAction(confirmTarget.id);
    setDeletingId(null);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    setFiles((prev) => prev.filter((f) => f.id !== confirmTarget.id));
    setConfirmTarget(null);
    toast.success("Deleted file from Supabase Storage and database.");
    router.refresh();
  }

  async function handleTogglePublic(file: MediaFile) {
    const next = !file.is_public;
    const res = await toggleMediaPublicAction(file.id, next);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    setFiles((prev) => prev.map((f) => (f.id === file.id ? { ...f, is_public: next } : f)));
    toast.success(next ? "Marked as public portfolio media." : "Marked as private.");
  }

  return (
    <>
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search filenames..."
              className="pl-8"
            />
          </div>
          <Select
            value={searchParams.get("folder") ?? "all"}
            onValueChange={(v) => updateParam("folder", v)}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All Folders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Folders</SelectItem>
              {MEDIA_FOLDERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleSync} disabled={syncing}>
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync Storage"}
          </Button>
          <Button size="sm" onClick={() => setUploadOpen(true)}>
            <Upload className="h-4 w-4" /> Upload Files
          </Button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 flex-col rounded border bg-card overflow-hidden">
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
          <span>
            <strong className="font-mono text-foreground">{totalCount}</strong> stored{" "}
            {totalCount === 1 ? "file" : "files"}
            {isPasting && <span className="ml-2 font-medium text-primary">Uploading pasted image...</span>}
          </span>
          <span>
            Press <kbd className="rounded-sm border bg-background px-1 py-0.5 font-mono text-[10px]">Ctrl+V</kbd> anywhere here to paste &amp; save screenshots
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-auto p-4">
          {files.length === 0 ? (
            <div className="rounded border border-dashed p-12 text-center text-sm text-muted-foreground">
              No media files match the current filter.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {files.map((file) => {
                const isImage =
                  file.mime_type.toLowerCase().startsWith("image/") ||
                  /\.(png|jpe?g|webp|gif)$/i.test(file.file_name);
                return (
                  <Card key={file.id} className="overflow-hidden flex flex-col">
                    <div className="relative aspect-video bg-muted flex items-center justify-center overflow-hidden">
                      {isImage && file.url ? (
                        <img
                          src={file.url}
                          alt={file.alt_text || file.file_name}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <FileText className="h-10 w-10 text-muted-foreground" />
                      )}
                      <Badge
                        variant={file.is_public ? "success" : "secondary"}
                        className="absolute right-2 top-2 gap-1 text-[10px]"
                      >
                        {file.is_public ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {file.is_public ? "Public" : "Private"}
                      </Badge>
                    </div>

                    <CardContent className="flex flex-1 flex-col justify-between p-3 space-y-2">
                      <div>
                        <p className="truncate text-sm font-medium" title={file.file_name}>
                          {file.file_name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatBytes(file.size_bytes)} &bull; {file.folder} &bull;{" "}
                          {formatDate(file.created_at)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-1 border-t pt-2">
                        <div className="flex items-center gap-1">
                          {file.url && (
                            <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                              <a href={file.url} target="_blank" rel="noreferrer" title="Open file">
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleTogglePublic(file)}
                            title={file.is_public ? "Make private" : "Make public"}
                          >
                            {file.is_public ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              <Globe className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setConfirmTarget(file)}
                          title="Delete from Storage and DB"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <DataPaginationBar
          basePath="/dashboard/media"
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          pageSizeOptions={MEDIA_PAGE_SIZES}
          itemLabel="files"
        />
      </div>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Upload Media to Supabase Storage</DialogTitle>
          </DialogHeader>
          <MediaUploader
            enableGlobalPaste={uploadOpen}
            onUploaded={(uploaded) => {
              setFiles((prev) =>
                prev.some((f) => f.id === uploaded.id) ? prev : [uploaded, ...prev]
              );
              router.refresh();
            }}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title="Delete Media File?"
        description={`This permanently removes "${confirmTarget?.file_name}" from Supabase Storage and unlinks it from any trades or strategies.`}
        confirmLabel="Delete Permanently"
        loading={Boolean(deletingId)}
        onConfirm={handleDelete}
      />
    </>
  );
}
