"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveTechniqueAction } from "@/lib/actions/techniques";
import { TECHNIQUE_CATEGORIES } from "@/lib/constants";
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
import type { EntityStatus, Strategy, Technique } from "@/types/database";

interface TechniqueFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  technique?: Technique | null;
  strategies: Pick<Strategy, "id" | "title">[];
}

export function TechniqueFormDialog({
  open,
  onOpenChange,
  technique,
  strategies,
}: TechniqueFormDialogProps) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("entry");
  const [strategyId, setStrategyId] = React.useState("");
  const [status, setStatus] = React.useState<EntityStatus>("active");
  const [description, setDescription] = React.useState("");
  const [isPublic, setIsPublic] = React.useState(false);

  React.useEffect(() => {
    if (technique) {
      setTitle(technique.title);
      setCategory(technique.category);
      setStrategyId(technique.strategy_id ?? "");
      setStatus(technique.status);
      setDescription(technique.description ?? "");
      setIsPublic(technique.is_public);
    } else {
      setTitle("");
      setCategory("entry");
      setStrategyId("");
      setStatus("active");
      setDescription("");
      setIsPublic(false);
    }
  }, [technique, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveTechniqueAction(
        {
          title,
          category,
          strategy_id: strategyId || null,
          status,
          description,
          is_public: isPublic,
          display_order: technique?.display_order ?? 0,
        },
        technique?.id
      );

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Technique saved.");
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
          <DialogTitle>
            {technique ? "Edit Technique / Setup" : "New Technique / Setup"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Title" required>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Breaker Block Retest Trigger"
                required
              />
            </FormField>

            <FormField label="Category">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TECHNIQUE_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Parent Strategy (Optional)">
              <Select
                value={strategyId || "__none"}
                onValueChange={(v) => setStrategyId(v === "__none" ? "" : v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Standalone Technique" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Standalone Technique</SelectItem>
                  {strategies.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Status">
              <Select value={status} onValueChange={(v) => setStatus(v as EntityStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="testing">Testing</SelectItem>
                  <SelectItem value="retired">Retired</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <FormField
            label="Technique Details & Reference Charts"
            description="Write freely with headings, bold text, links, and inline chart screenshots."
          >
            <StrategyArticleEditor
              title={title}
              value={description}
              onChange={setDescription}
              isPublic={isPublic}
              uploadFolder="techniques"
            />
          </FormField>

          <div className="flex items-center gap-3 rounded-sm border p-3">
            <Switch id="tech-public" checked={isPublic} onCheckedChange={setIsPublic} />
            <Label htmlFor="tech-public" className="cursor-pointer">
              Show on Public Portfolio (when Techniques section is enabled)
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : technique ? "Save Changes" : "Save Technique"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
