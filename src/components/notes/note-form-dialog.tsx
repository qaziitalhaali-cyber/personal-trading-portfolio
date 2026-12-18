"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveLearningNoteAction } from "@/lib/actions/learning";
import { NOTE_CATEGORIES } from "@/lib/constants";
import { StrategyArticleEditor } from "@/components/strategies/strategy-article-editor";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { FormField } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LearningNote, LearningPhase } from "@/types/database";

interface NoteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note?: LearningNote | null;
  phases: Pick<LearningPhase, "id" | "title" | "phase_number">[];
}

export function NoteFormDialog({ open, onOpenChange, note, phases }: NoteFormDialogProps) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("psychology");
  const [phaseId, setPhaseId] = React.useState("");
  const [content, setContent] = React.useState("");
  const [isPinned, setIsPinned] = React.useState(false);

  React.useEffect(() => {
    if (note) {
      setTitle(note.title);
      setCategory(note.category);
      setPhaseId(note.phase_id ?? "");
      setContent(note.content);
      setIsPinned(note.is_pinned);
    } else {
      setTitle("");
      setCategory("psychology");
      setPhaseId("");
      setContent("");
      setIsPinned(false);
    }
  }, [note, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveLearningNoteAction(
        {
          title,
          category,
          phase_id: phaseId || null,
          content,
          attachment_media_ids: note?.attachment_media_ids ?? [],
          is_pinned: isPinned,
          custom_fields: note?.custom_fields ?? {},
        },
        note?.id
      );

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Note saved.");
      onOpenChange(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{note ? "Edit Learning Note" : "New Learning Note"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Title" required>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Managing Drawdown Without Revenge Trading"
              required
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Category">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NOTE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Learning Phase (Optional)">
              <Select
                value={phaseId || "__none"}
                onValueChange={(v) => setPhaseId(v === "__none" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">No Phase Linked</SelectItem>
                  {phases.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      Phase {p.phase_number}: {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField
            label="Note Content & Reference Images"
            description="Add headings, bold highlights, links, and inline images anywhere."
          >
            <StrategyArticleEditor
              title={title}
              value={content}
              onChange={setContent}
              isPublic={false}
              uploadFolder="notes"
            />
          </FormField>

          <div className="flex items-center gap-2">
            <Switch id="note-pinned" checked={isPinned} onCheckedChange={setIsPinned} />
            <Label htmlFor="note-pinned" className="cursor-pointer">
              Pin note to top
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : note ? "Update Note" : "Create Note"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
