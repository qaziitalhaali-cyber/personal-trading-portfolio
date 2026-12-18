"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveStrategyAction } from "@/lib/actions/strategies";
import { getStrategyCategory } from "@/lib/schemas/strategy";
import { STRATEGY_CATEGORIES } from "@/lib/constants";
import { StrategyArticleEditor } from "./strategy-article-editor";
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
import type { EntityStatus, Strategy } from "@/types/database";

interface StrategyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  strategy?: Strategy | null;
  initialMediaUrlMap?: Record<string, string>;
}

export function StrategyFormDialog({
  open,
  onOpenChange,
  strategy,
  initialMediaUrlMap = {},
}: StrategyFormDialogProps) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("general");
  const [description, setDescription] = React.useState("");
  const [status, setStatus] = React.useState<EntityStatus>("active");
  const [isPublic, setIsPublic] = React.useState(false);
  const [displayOrder, setDisplayOrder] = React.useState(0);

  React.useEffect(() => {
    if (strategy) {
      setTitle(strategy.title);
      setCategory(getStrategyCategory(strategy.custom_fields));
      setDescription(strategy.description ?? "");
      setStatus(strategy.status);
      setIsPublic(strategy.is_public);
      setDisplayOrder(strategy.display_order);
    } else {
      setTitle("");
      setCategory("general");
      setDescription("");
      setStatus("active");
      setIsPublic(false);
      setDisplayOrder(0);
    }
  }, [strategy, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveStrategyAction(
        {
          title,
          category,
          description,
          status,
          is_public: isPublic,
          display_order: Number(displayOrder) || 0,
        },
        strategy?.id
      );

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Strategy saved.");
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
          <DialogTitle>{strategy ? "Edit Strategy" : "New Trading Strategy"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_130px_90px]">
            <FormField label="Strategy Title" required>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Fakeout, Trap, and Liquidity Grab"
                required
              />
            </FormField>

            <FormField label="Category">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STRATEGY_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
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

            <FormField label="Order">
              <Input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
              />
            </FormField>
          </div>

          <FormField
            label="Strategy Write-Up & Reference Charts"
            description="Add headings, bold text, links, and inline chart images in any order."
          >
            <StrategyArticleEditor
              title={title}
              value={description}
              onChange={setDescription}
              isPublic={isPublic}
              uploadFolder="strategies"
              initialMediaUrlMap={initialMediaUrlMap}
            />
          </FormField>

          <div className="flex items-center gap-3 rounded-sm border p-3">
            <Switch id="strategy-public" checked={isPublic} onCheckedChange={setIsPublic} />
            <div>
              <Label htmlFor="strategy-public" className="cursor-pointer">
                Show on Public Landing Page
              </Label>
              <p className="text-xs text-muted-foreground">
                Publishes this strategy (and its embedded chart images) in the exact same editorial layout on your portfolio.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : strategy ? "Save Changes" : "Save Strategy"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
