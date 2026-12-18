"use client";

import * as React from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce";
import { useMediaUpload } from "@/hooks/use-media-upload";
import { MEDIA_FOLDERS } from "@/lib/constants";
import { extractClipboardImageFiles, MediaUploader } from "./media-uploader";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatBytes, formatDate } from "@/lib/utils";
import type { MediaFile, MediaFolder } from "@/types/database";

interface MediaPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (file: MediaFile) => void;
  defaultFolder?: MediaFolder;
  defaultPublic?: boolean;
  title?: string;
}

export function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  defaultFolder = "general",
  defaultPublic = false,
  title = "Insert Image",
}: MediaPickerDialogProps) {
  const [tab, setTab] = React.useState<"library" | "upload">("library");
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 250);
  const [folder, setFolder] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [items, setItems] = React.useState<MediaFile[]>([]);
  const [totalCount, setTotalCount] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const { uploadFile, isUploading: isPasting } = useMediaUpload();

  // Always open on the global Existing Media Library (all folders) first
  React.useEffect(() => {
    if (open) {
      setTab("library");
      setFolder("all");
      setPage(1);
    }
  }, [open]);

  const fetchMedia = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        folder,
        page: String(page),
        pageSize: "12",
        imagesOnly: "true",
      });
      if (debouncedSearch.trim()) {
        params.set("q", debouncedSearch.trim());
      }

      const res = await fetch(`/api/media?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load media library.");
      }

      setItems((data.items ?? []) as MediaFile[]);
      setTotalCount(Number(data.totalCount ?? 0));
      setTotalPages(Math.max(1, Number(data.totalPages ?? 1)));
    } catch (err) {
      setItems([]);
      setError(err instanceof Error ? err.message : "Failed to load media library.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, folder, page]);

  React.useEffect(() => {
    if (open && tab === "library") {
      void fetchMedia();
    }
  }, [open, tab, fetchMedia]);

  const handlePick = React.useCallback(
    (file: MediaFile) => {
      onSelect(file);
      onOpenChange(false);
    },
    [onSelect, onOpenChange]
  );

  // Allow Ctrl+V image paste directly while viewing the Global Media Library tab
  React.useEffect(() => {
    if (!open || tab !== "library") return;

    async function handleLibraryPaste(e: ClipboardEvent) {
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
      const uploaded = await uploadFile(images[0], {
        folder: defaultFolder,
        isPublic: defaultPublic,
      });
      if (uploaded) {
        toast.success(`Pasted & saved "${uploaded.file_name}" to Global Media Library.`);
        handlePick(uploaded);
      } else {
        toast.error("Failed to upload pasted image.");
      }
    }

    window.addEventListener("paste", handleLibraryPaste);
    return () => window.removeEventListener("paste", handleLibraryPaste);
  }, [open, tab, defaultFolder, defaultPublic, uploadFile, handlePick]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as "library" | "upload")}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="library" className="gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" />
                Global Media Library ({totalCount})
              </TabsTrigger>
              <TabsTrigger value="upload" className="gap-1.5">
                <Upload className="h-3.5 w-3.5" />
                Upload / Paste New
              </TabsTrigger>
            </TabsList>
            <p className="text-[11px] text-muted-foreground">
              {isPasting ? (
                <span className="font-medium text-primary">Uploading pasted image...</span>
              ) : (
                <>
                  Shared globally &bull; Press{" "}
                  <kbd className="rounded-sm border bg-muted px-1 py-0.5 font-mono text-[10px]">
                    Ctrl+V
                  </kbd>{" "}
                  to paste
                </>
              )}
            </p>
          </div>

          {/* Tab 1 (Shown First): Global Existing Media Library */}
          <TabsContent value="library" className="space-y-3 mt-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search all uploaded images..."
                  className="pl-8 h-9"
                />
              </div>
              <Select
                value={folder}
                onValueChange={(v) => {
                  setFolder(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-40 h-9">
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
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9"
                disabled={loading}
                onClick={() => void fetchMedia()}
                title="Refresh media library"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTab("upload")}
              >
                <Upload className="h-3.5 w-3.5" /> Upload New
              </Button>
            </div>

            <div className="min-h-[280px] max-h-[380px] overflow-y-auto rounded border bg-background/50 p-3">
              {loading ? (
                <div className="flex h-[240px] items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading global media library...
                </div>
              ) : error ? (
                <div className="flex h-[240px] flex-col items-center justify-center gap-2 text-center text-xs text-destructive">
                  <AlertCircle className="h-6 w-6" />
                  <p>{error}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void fetchMedia()}
                  >
                    Retry
                  </Button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-[240px] flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                  <ImageIcon className="h-8 w-8 opacity-40" />
                  <p>No images in your media library yet.</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setTab("upload")}
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload or Paste an Image
                  </Button>
                </div>
              ) : (
                <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
                  {items.map((file) => (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => handlePick(file)}
                      className="group flex flex-col overflow-hidden rounded border bg-card text-left transition-colors hover:border-primary focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
                    >
                      <div className="aspect-video w-full overflow-hidden bg-muted flex items-center justify-center">
                        {file.url ? (
                          <img
                            src={file.url}
                            alt={file.alt_text || file.file_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="h-6 w-6 text-muted-foreground" />
                        )}
                      </div>
                      <div className="p-2">
                        <p
                          className="truncate text-xs font-medium group-hover:text-primary"
                          title={file.file_name}
                        >
                          {file.file_name}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatBytes(file.size_bytes)} &bull; {formatDate(file.created_at)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Page {page} of {totalPages} ({totalCount} images)
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Tab 2: Upload from PC or Paste via Ctrl+V */}
          <TabsContent value="upload" className="mt-2">
            <MediaUploader
              defaultFolder={defaultFolder}
              defaultPublic={defaultPublic}
              enableGlobalPaste={open && tab === "upload"}
              onUploaded={handlePick}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
