"use client";

import * as React from "react";
import { Image as ImageIcon, Images, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MediaUploader } from "@/components/media/media-uploader";
import { MediaPickerDialog } from "@/components/media/media-picker-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { MediaFile } from "@/types/database";

export interface SelectedScreenshotItem {
  media_file_id: string;
  label: string;
  sort_order: number;
  previewUrl?: string;
  fileName?: string;
}

interface ScreenshotPickerProps {
  value: SelectedScreenshotItem[];
  onChange: (items: SelectedScreenshotItem[]) => void;
}

export function ScreenshotPicker({ value, onChange }: ScreenshotPickerProps) {
  const [pickerOpen, setPickerOpen] = React.useState(false);

  function addMediaFile(file: MediaFile) {
    if (value.some((item) => item.media_file_id === file.id)) {
      toast.info("This image is already attached to this trade.");
      return;
    }
    const next: SelectedScreenshotItem = {
      media_file_id: file.id,
      label: "",
      sort_order: value.length,
      previewUrl: file.url,
      fileName: file.file_name,
    };
    onChange([...value, next]);
  }

  function updateLabel(idx: number, label: string) {
    onChange(value.map((item, i) => (i === idx ? { ...item, label } : item)));
  }

  function removeItem(idx: number) {
    onChange(
      value
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, sort_order: i }))
    );
  }

  return (
    <div className="space-y-4">
      {/* Existing Media Library shown prominently first + Upload/Paste option right below */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border bg-muted/25 px-3 py-2.5">
        <div>
          <p className="text-xs font-medium">Reuse an existing uploaded screenshot</p>
          <p className="text-[11px] text-muted-foreground">
            Pick from your Media Library first to avoid duplicate files and save storage.
          </p>
        </div>
        <Button
          type="button"
          variant="default"
          size="sm"
          onClick={() => setPickerOpen(true)}
        >
          <Images className="h-3.5 w-3.5" /> Choose from Media Library
        </Button>
      </div>

      <MediaUploader
        defaultFolder="trades"
        defaultPublic={false}
        compact
        enableGlobalPaste={!pickerOpen}
        onUploaded={addMediaFile}
      />

      {value.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {value.map((item, idx) => (
            <div key={`${item.media_file_id}-${idx}`} className="rounded border bg-card p-2 space-y-2">
              <div className="aspect-video overflow-hidden rounded-sm bg-muted flex items-center justify-center">
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt={item.label || item.fileName || "Trade screenshot"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <Input
                  placeholder="Label (e.g. 15m Entry)"
                  value={item.label}
                  onChange={(e) => updateLabel(idx, e.target.value)}
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-destructive"
                  onClick={() => removeItem(idx)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        defaultFolder="trades"
        defaultPublic={false}
        title="Choose Screenshot from Media Library"
        onSelect={(file) => {
          addMediaFile(file);
          toast.success(`Attached "${file.file_name}".`);
        }}
      />
    </div>
  );
}
