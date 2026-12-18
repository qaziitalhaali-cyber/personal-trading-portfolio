"use client";

import * as React from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { PortfolioSectionConfig } from "@/types/portfolio";

interface SectionOrderManagerProps {
  sections: PortfolioSectionConfig[];
  onChange: (next: PortfolioSectionConfig[]) => void;
}

export function SectionOrderManager({ sections, onChange }: SectionOrderManagerProps) {
  const ordered = [...sections].sort((a, b) => a.order - b.order);

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= ordered.length) return;
    const copy = [...ordered];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    onChange(copy.map((s, idx) => ({ ...s, order: idx })));
  }

  function updateSection(id: string, patch: Partial<PortfolioSectionConfig>) {
    onChange(ordered.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  return (
    <div className="space-y-3">
      {ordered.map((section, index) => (
        <div
          key={section.id}
          className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2">
            <div className="flex flex-col gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                disabled={index === 0}
                onClick={() => move(index, -1)}
                title="Move up"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                disabled={index === ordered.length - 1}
                onClick={() => move(index, 1)}
                title="Move down"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Switch
              checked={section.enabled}
              onCheckedChange={(v) => updateSection(section.id, { enabled: v })}
            />
            <Badge variant="outline" className="font-mono text-[10px] uppercase">
              {section.type}
            </Badge>
          </div>

          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <Input
              value={section.title}
              onChange={(e) => updateSection(section.id, { title: e.target.value })}
              placeholder="Section Heading"
              className="h-8 text-xs"
            />
            <Input
              value={section.subtitle ?? ""}
              onChange={(e) => updateSection(section.id, { subtitle: e.target.value })}
              placeholder="Subtitle (optional)"
              className="h-8 text-xs"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
