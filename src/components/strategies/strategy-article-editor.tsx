"use client";

import * as React from "react";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  Link2,
  ImagePlus,
  Eye,
  Edit3,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useMediaUpload } from "@/hooks/use-media-upload";
import { extractClipboardImageFiles } from "@/components/media/media-uploader";
import { MediaPickerDialog } from "@/components/media/media-picker-dialog";
import { StrategyArticleRenderer } from "./strategy-article-renderer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { MediaFile, MediaFolder } from "@/types/database";

const EMPTY_MEDIA_MAP: Record<string, string> = {};

interface StrategyArticleEditorProps {
  title: string;
  value: string;
  onChange: (value: string) => void;
  isPublic?: boolean;
  uploadFolder?: MediaFolder;
  initialMediaUrlMap?: Record<string, string>;
}

export function StrategyArticleEditor({
  title,
  value,
  onChange,
  isPublic = false,
  uploadFolder = "strategies",
  initialMediaUrlMap = EMPTY_MEDIA_MAP,
}: StrategyArticleEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const { uploadFile, isUploading } = useMediaUpload();

  const [preview, setPreview] = React.useState(false);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [linkPopoverOpen, setLinkPopoverOpen] = React.useState(false);
  const [linkLabel, setLinkLabel] = React.useState("");
  const [linkUrl, setLinkUrl] = React.useState("");
  const [mediaUrlMap, setMediaUrlMap] =
    React.useState<Record<string, string>>(initialMediaUrlMap);

  React.useEffect(() => {
    const entries = Object.entries(initialMediaUrlMap);
    if (entries.length === 0) return;

    setMediaUrlMap((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [k, v] of entries) {
        if (!next[k]) {
          next[k] = v;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [initialMediaUrlMap]);

  function insertAtCursor(before: string, after = "", fallbackSelected = "") {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallbackSelected}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallbackSelected;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length;
      el.setSelectionRange(cursor, cursor);
    });
  }

  function insertMediaToken(file: MediaFile) {
    if (file.url) {
      setMediaUrlMap((prev) => ({ ...prev, [file.id]: file.url! }));
    }
    const caption = file.file_name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    insertAtCursor(`\n\n![${caption}](media://${file.id})\n\n`);
  }

  function handleInsertLink(e: React.FormEvent) {
    e.preventDefault();
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl) return;
    const cleanLabel = linkLabel.trim() || cleanUrl;
    insertAtCursor(`[${cleanLabel}](${cleanUrl})`);
    setLinkLabel("");
    setLinkUrl("");
    setLinkPopoverOpen(false);
  }

  async function handleTextareaPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const images = extractClipboardImageFiles(e.clipboardData);
    if (images.length === 0) return;

    e.preventDefault();
    for (const img of images) {
      const uploaded = await uploadFile(img, {
        folder: uploadFolder,
        isPublic,
      });
      if (uploaded) {
        insertMediaToken(uploaded);
        toast.success(`Pasted & inserted ${uploaded.file_name}.`);
      } else {
        toast.error("Failed to upload pasted image.");
      }
    }
  }

  return (
    <div className="rounded border bg-background overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={preview}
            title="Section Heading"
            onClick={() => insertAtCursor("\n\n## ", "\n", "Section Heading")}
          >
            <Heading2 className="h-3.5 w-3.5" /> H2
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={preview}
            title="Subheading"
            onClick={() => insertAtCursor("\n\n### ", "\n", "Subheading")}
          >
            <Heading3 className="h-3.5 w-3.5" /> H3
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={preview}
            title="Bold"
            onClick={() => insertAtCursor("**", "**", "bold text")}
          >
            <Bold className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={preview}
            title="Italic"
            onClick={() => insertAtCursor("_", "_", "italic text")}
          >
            <Italic className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={preview}
            title="Bullet List"
            onClick={() => insertAtCursor("\n- ", "", "Key point")}
          >
            <List className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant={linkPopoverOpen ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={preview}
            title="Insert Navigation Link"
            onClick={() => setLinkPopoverOpen((o) => !o)}
          >
            <Link2 className="h-3.5 w-3.5" /> Link
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs"
            disabled={preview || isUploading}
            title="Choose from Existing Media Library or Upload/Paste New"
            onClick={() => setPickerOpen(true)}
          >
            {isUploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            {isUploading ? "Pasting..." : "Insert Image"}
          </Button>
        </div>

        <Button
          type="button"
          variant={preview ? "default" : "ghost"}
          size="sm"
          className="h-7 px-2.5 text-xs"
          onClick={() => setPreview((p) => !p)}
        >
          {preview ? (
            <>
              <Edit3 className="h-3.5 w-3.5" /> Edit
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" /> Preview
            </>
          )}
        </Button>
      </div>

      {/* Inline Link Insertion Bar */}
      {linkPopoverOpen && !preview && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/25 px-3 py-2">
          <Input
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder="Link text (e.g. A multi-timeframe approach)"
            className="h-8 flex-1 min-w-[160px] text-xs"
          />
          <Input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="URL (https://... or /dashboard/notes or #section)"
            className="h-8 flex-1 min-w-[180px] text-xs"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleInsertLink(e);
              }
            }}
          />
          <Button type="button" size="sm" className="h-8 text-xs" onClick={handleInsertLink}>
            Insert
          </Button>
        </div>
      )}

      {/* Editor or Live Article Preview */}
      {preview ? (
        <div className="min-h-[300px] max-h-[500px] overflow-y-auto bg-card p-6">
          <StrategyArticleRenderer
            title={title || "Preview"}
            content={value}
            mediaUrlMap={mediaUrlMap}
          />
        </div>
      ) : (
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onPaste={handleTextareaPaste}
          rows={13}
          placeholder={
            "Write your details freely...\n\nTip: Click Insert Image to pick from your Existing Media Library (or upload new), or press Ctrl+V directly here to paste a screenshot from clipboard."
          }
          className="min-h-[300px] rounded-none border-0 bg-card p-4 font-sans text-sm leading-relaxed focus-visible:ring-0 resize-y"
        />
      )}

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        defaultFolder={uploadFolder}
        defaultPublic={isPublic}
        title="Select Existing Image or Upload New"
        onSelect={(file) => {
          insertMediaToken(file);
          toast.success(`Inserted "${file.file_name}".`);
        }}
      />
    </div>
  );
}
