"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import {
  deleteJourneyHighlightAction,
  saveJourneyHighlightAction,
} from "@/lib/actions/portfolio";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FormField } from "@/components/ui/form";
import { formatDate } from "@/lib/utils";
import type { JourneyHighlight } from "@/types/database";

export function JourneyHighlightsManager({
  highlights,
}: {
  highlights: JourneyHighlight[];
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<JourneyHighlight | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<JourneyHighlight | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [milestoneDate, setMilestoneDate] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [badge, setBadge] = React.useState("");
  const [isPublic, setIsPublic] = React.useState(true);

  function openNew() {
    setEditing(null);
    setMilestoneDate(new Date().toISOString().slice(0, 10));
    setTitle("");
    setDescription("");
    setBadge("Milestone");
    setIsPublic(true);
    setOpen(true);
  }

  function openEdit(item: JourneyHighlight) {
    setEditing(item);
    setMilestoneDate(item.milestone_date);
    setTitle(item.title);
    setDescription(item.description ?? "");
    setBadge(item.badge ?? "");
    setIsPublic(item.is_public);
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveJourneyHighlightAction(
        {
          milestone_date: milestoneDate,
          title,
          description,
          badge,
          is_public: isPublic,
          display_order: editing?.display_order ?? highlights.length,
        },
        editing?.id
      );

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Milestone saved.");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await deleteJourneyHighlightAction(deleteTarget.id);
    setSaving(false);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success("Milestone deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Milestones shown on your public Trading Journey timeline.
        </p>
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" /> Add Milestone
        </Button>
      </div>

      {highlights.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No milestones added yet.
        </div>
      ) : (
        <div className="space-y-2">
          {highlights.map((h) => (
            <div
              key={h.id}
              className="flex items-start justify-between gap-3 rounded-lg border bg-card p-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatDate(h.milestone_date)}
                  </span>
                  {h.badge && (
                    <Badge variant="secondary" className="text-[10px]">
                      {h.badge}
                    </Badge>
                  )}
                  <Badge variant={h.is_public ? "success" : "outline"} className="text-[10px]">
                    {h.is_public ? "Public" : "Private"}
                  </Badge>
                </div>
                <p className="font-medium text-sm">{h.title}</p>
                {h.description && (
                  <p className="text-xs text-muted-foreground">{h.description}</p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(h)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive"
                  onClick={() => setDeleteTarget(h)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Milestone" : "New Journey Milestone"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Date" required>
                <Input
                  type="date"
                  value={milestoneDate}
                  onChange={(e) => setMilestoneDate(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Badge Label">
                <Input
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="Milestone / Funded / Breakthrough"
                />
              </FormField>
            </div>
            <FormField label="Title" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </FormField>
            <FormField label="Description">
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </FormField>
            <div className="flex items-center gap-2">
              <Switch id="hl-public" checked={isPublic} onCheckedChange={setIsPublic} />
              <Label htmlFor="hl-public" className="cursor-pointer">
                Visible on Public Portfolio
              </Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Milestone"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Milestone?"
        description={`Remove "${deleteTarget?.title}" from your timeline?`}
        confirmLabel="Delete"
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
