"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Eye, Globe, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteLearningPhaseAction, saveLearningPhaseAction } from "@/lib/actions/learning";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ExportArticlePdfButton } from "@/components/shared/export-article-pdf-button";
import { StrategyArticleEditor } from "@/components/strategies/strategy-article-editor";
import { formatDate } from "@/lib/utils";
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
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LearningObjective, LearningPhase, PhaseStatus } from "@/types/database";

export function PhasesManager({ phases }: { phases: LearningPhase[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LearningPhase | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<LearningPhase | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [phaseNumber, setPhaseNumber] = React.useState(1);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [status, setStatus] = React.useState<PhaseStatus>("planned");
  const [progressPercent, setProgressPercent] = React.useState(0);
  const [isPublic, setIsPublic] = React.useState(true);
  const [objectivesText, setObjectivesText] = React.useState("");

  function openNew() {
    setEditing(null);
    setPhaseNumber(phases.length + 1);
    setTitle("");
    setDescription("");
    setStatus("planned");
    setProgressPercent(0);
    setIsPublic(true);
    setObjectivesText("");
    setOpen(true);
  }

  function openEdit(phase: LearningPhase) {
    setEditing(phase);
    setPhaseNumber(phase.phase_number);
    setTitle(phase.title);
    setDescription(phase.description ?? "");
    setStatus(phase.status);
    setProgressPercent(phase.progress_percent);
    setIsPublic(phase.is_public);
    setObjectivesText(
      (phase.objectives ?? [])
        .map((o) => `${o.completed ? "[x] " : "[ ] "}${o.text}`)
        .join("\n")
    );
    setOpen(true);
  }

  function parseObjectives(raw: string): LearningObjective[] {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        if (line.startsWith("[x]") || line.startsWith("[X]")) {
          return { text: line.slice(3).trim(), completed: true };
        }
        if (line.startsWith("[ ]")) {
          return { text: line.slice(3).trim(), completed: false };
        }
        return { text: line, completed: false };
      });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveLearningPhaseAction(
        {
          phase_number: phaseNumber,
          title,
          description,
          objectives: parseObjectives(objectivesText),
          status,
          progress_percent: progressPercent,
          start_date: editing?.start_date ?? null,
          end_date: editing?.end_date ?? null,
          is_public: isPublic,
          display_order: phaseNumber - 1,
        },
        editing?.id
      );

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Learning phase saved.");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    const res = await deleteLearningPhaseAction(deleteTarget.id);
    setSaving(false);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    toast.success("Learning phase deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" /> Add Learning Phase
        </Button>
      </div>

      {phases.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No learning phases created yet. Build your mastery roadmap to showcase on your public portfolio.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {phases.map((p) => (
            <Card key={p.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Phase {p.phase_number}</Badge>
                      <Badge
                        variant={
                          p.status === "completed"
                            ? "success"
                            : p.status === "in_progress"
                              ? "warning"
                              : "secondary"
                        }
                        className="capitalize text-[10px]"
                      >
                        {p.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <Link
                      href={`/dashboard/notes/phases/${p.id}`}
                      prefetch={false}
                      className="hover:text-primary hover:underline"
                    >
                      <CardTitle className="mt-2 text-base">{p.title}</CardTitle>
                    </Link>
                    {p.description && <CardDescription className="mt-1">{p.description}</CardDescription>}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                      <Link
                        href={`/dashboard/notes/phases/${p.id}`}
                        prefetch={false}
                        title="View Learning Phase"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <ExportArticlePdfButton
                      items={[
                        {
                          id: p.id,
                          docType: `Learning Phase ${p.phase_number}`,
                          title: p.title,
                          content: p.description ?? "",
                          meta: [
                            { label: "Phase", value: `#${p.phase_number}` },
                            { label: "Status", value: p.status.replace("_", " ").toUpperCase() },
                            { label: "Progress", value: `${p.progress_percent}%` },
                          ],
                          checklist: p.objectives ?? [],
                          updatedAt: formatDate(p.updated_at),
                        },
                      ]}
                      iconOnly
                      variant="ghost"
                      className="h-8 w-8"
                      title="Download Learning Phase PDF"
                    />
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => setDeleteTarget(p)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span className="font-mono font-medium text-foreground">{p.progress_percent}%</span>
                  </div>
                  <Progress value={p.progress_percent} />
                </div>

                {p.objectives && p.objectives.length > 0 && (
                  <ul className="space-y-1.5 text-xs">
                    {p.objectives.map((obj, i) => (
                      <li key={i} className="flex items-center gap-2">
                        {obj.completed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className={obj.completed ? "line-through text-muted-foreground" : ""}>
                          {obj.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="pt-2 border-t text-xs text-muted-foreground flex items-center gap-1.5">
                  {p.is_public ? (
                    <>
                      <Globe className="h-3.5 w-3.5 text-emerald-500" /> Visible on Public Portfolio
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" /> Private Only
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Learning Phase" : "New Learning Phase"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField label="Phase #">
                <Input
                  type="number"
                  min={1}
                  value={phaseNumber}
                  onChange={(e) => setPhaseNumber(Number(e.target.value))}
                />
              </FormField>
              <FormField label="Status">
                <Select value={status} onValueChange={(v) => setStatus(v as PhaseStatus)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planned">Planned</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Progress (%)">
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={progressPercent}
                  onChange={(e) => setProgressPercent(Number(e.target.value))}
                />
              </FormField>
            </div>

            <FormField label="Title" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </FormField>

            <FormField
              label="Description & Reference Images"
              description="Insert existing media, upload new images, or paste screenshots with Ctrl+V."
            >
              <StrategyArticleEditor
                title={title}
                value={description}
                onChange={setDescription}
                isPublic={isPublic}
                uploadFolder="notes"
              />
            </FormField>

            <FormField
              label="Objectives (Prefix with [x] for completed, [ ] for pending)"
              description="One objective per line."
            >
              <Textarea
                rows={4}
                value={objectivesText}
                onChange={(e) => setObjectivesText(e.target.value)}
                placeholder={"[x] Complete 100 backtest trades\n[ ] Achieve 2 consecutive green months"}
              />
            </FormField>

            <div className="flex items-center gap-2">
              <Switch id="phase-public" checked={isPublic} onCheckedChange={setIsPublic} />
              <Label htmlFor="phase-public" className="cursor-pointer">
                Display on Public Portfolio Roadmap
              </Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Phase"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Learning Phase?"
        description={`Delete "Phase ${deleteTarget?.phase_number}: ${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
