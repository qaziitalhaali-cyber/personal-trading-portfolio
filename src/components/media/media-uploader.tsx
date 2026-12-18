"use client";

import * as React from "react";
import { UploadCloud, CheckCircle2, AlertCircle, ClipboardPaste } from "lucide-react";
import { toast } from "sonner";
import { useMediaUpload } from "@/hooks/use-media-upload";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MEDIA_FOLDERS } from "@/lib/constants";
import type { MediaFile, MediaFolder } from "@/types/database";

interface MediaUploaderProps {
  defaultFolder?: MediaFolder;
  defaultPublic?: boolean;
  onUploaded?: (file: MediaFile) => void;
  compact?: boolean;
  /** Listen for window-level Ctrl+V paste while mounted (great inside dialogs) */
  enableGlobalPaste?: boolean;
}

export function extractClipboardImageFiles(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) return [];
  const files: File[] = [];
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

  for (const item of Array.from(clipboardData.items)) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      const raw = item.getAsFile();
      if (raw) {
        const ext = raw.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
        const isGeneric = !raw.name || raw.name === "image.png" || raw.name === "blob";
        const namedFile = isGeneric
          ? new File([raw], `pasted-${stamp}.${ext}`, { type: raw.type })
          : raw;
        files.push(namedFile);
      }
    }
  }
  return files;
}

export function MediaUploader({
  defaultFolder = "general",
  defaultPublic = false,
  onUploaded,
  compact = false,
  enableGlobalPaste = false,
}: MediaUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [folder, setFolder] = React.useState<MediaFolder>(defaultFolder);
  const [isPublic, setIsPublic] = React.useState(defaultPublic);
  const { uploadFile, isUploading, progress, error } = useMediaUpload();

  const handleFileList = React.useCallback(
    async (files: File[]) => {
      if (!files.length) return;

      for (const file of files) {
        const uploaded = await uploadFile(file, { folder, isPublic });
        if (uploaded) {
          toast.success(`Uploaded ${uploaded.file_name} to Supabase Storage.`);
          onUploaded?.(uploaded);
        }
      }

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    },
    [uploadFile, folder, isPublic, onUploaded]
  );

  // Support global Ctrl+V paste when mounted inside upload dialogs
  React.useEffect(() => {
    if (!enableGlobalPaste) return;

    function onWindowPaste(e: ClipboardEvent) {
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
      if (images.length > 0) {
        e.preventDefault();
        void handleFileList(images);
      }
    }

    window.addEventListener("paste", onWindowPaste);
    return () => window.removeEventListener("paste", onWindowPaste);
  }, [enableGlobalPaste, handleFileList]);

  async function handleClipboardButton() {
    if (typeof navigator === "undefined" || !navigator.clipboard?.read) {
      toast.info("Press Ctrl+V to paste an image directly from your clipboard.");
      return;
    }

    try {
      const clipboardItems = await navigator.clipboard.read();
      const imageFiles: File[] = [];
      const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);

      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split("/")[1]?.replace("jpeg", "jpg") || "png";
          imageFiles.push(new File([blob], `pasted-${stamp}.${ext}`, { type: imageType }));
        }
      }

      if (imageFiles.length === 0) {
        toast.info("No image found in clipboard. Copy a screenshot first, then press Ctrl+V.");
        return;
      }

      await handleFileList(imageFiles);
    } catch {
      toast.info("Clipboard read blocked by browser — click here and press Ctrl+V instead.");
    }
  }

  return (
    <div
      onPaste={(e) => {
        const images = extractClipboardImageFiles(e.clipboardData);
        if (images.length > 0) {
          e.preventDefault();
          void handleFileList(images);
        }
      }}
      className="space-y-3 rounded border border-dashed bg-muted/20 p-4"
    >
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Folder</Label>
            <Select value={folder} onValueChange={(v) => setFolder(v as MediaFolder)}>
              <SelectTrigger className="h-8 w-44 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MEDIA_FOLDERS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="upload-public" checked={isPublic} onCheckedChange={setIsPublic} />
            <Label htmlFor="upload-public" className="text-xs cursor-pointer">
              Allow public portfolio display
            </Label>
          </div>
        </div>
      )}

      <div
        tabIndex={0}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFileList(Array.from(e.dataTransfer.files));
        }}
        className="flex flex-col items-center justify-center gap-2 rounded-sm border bg-card p-5 text-center focus:outline-none focus:ring-1 focus:ring-ring"
      >
        <UploadCloud className="h-7 w-7 text-primary" />
        <p className="text-sm font-medium">
          Browse from PC, drag &amp; drop, or press <kbd className="rounded-sm border bg-muted px-1.5 py-0.5 font-mono text-xs">Ctrl+V</kbd> to paste image
        </p>
        <p className="text-xs text-muted-foreground">
          Supabase Storage (1 GB Free Tier) &bull; PNG, JPG, WEBP, GIF, PDF (max 15 MB)
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
          className="hidden"
          onChange={(e) => void handleFileList(Array.from(e.target.files ?? []))}
        />
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? "Uploading..." : "Upload from PC"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isUploading}
            onClick={handleClipboardButton}
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            Paste Image
          </Button>
        </div>
      </div>

      {isUploading && (
        <div className="space-y-1">
          <Progress value={progress} />
          <p className="text-right text-xs text-muted-foreground">{progress}%</p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isUploading && progress === 100 && !error && (
        <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          <span>Saved to Supabase Storage and ready to reuse anywhere.</span>
        </div>
      )}
    </div>
  );
}
