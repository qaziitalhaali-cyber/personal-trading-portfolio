"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CustomFieldsMap } from "@/types/common";

interface CustomFieldsEditorProps {
  value: CustomFieldsMap;
  onChange: (next: CustomFieldsMap) => void;
}

export function CustomFieldsEditor({ value, onChange }: CustomFieldsEditorProps) {
  const entries = Object.entries(value || {});
  const [newKey, setNewKey] = React.useState("");
  const [newVal, setNewVal] = React.useState("");

  function handleAdd() {
    const cleanKey = newKey.trim();
    if (!cleanKey) return;
    onChange({ ...value, [cleanKey]: newVal.trim() });
    setNewKey("");
    setNewVal("");
  }

  function handleUpdate(key: string, nextVal: string) {
    onChange({ ...value, [key]: nextVal });
  }

  function handleRemove(key: string) {
    const clone = { ...value };
    delete clone[key];
    onChange(clone);
  }

  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
      <div>
        <h4 className="text-sm font-medium">Custom Fields (Extensible)</h4>
        <p className="text-xs text-muted-foreground">
          Add any extra trade metadata (e.g. Confluence Score, Broker, News Catalyst) without schema changes.
        </p>
      </div>

      {entries.length > 0 && (
        <div className="space-y-2">
          {entries.map(([k, v]) => (
            <div key={k} className="flex items-center gap-2">
              <Input value={k} disabled className="w-44 bg-muted text-xs font-medium" />
              <Input
                value={v === null || v === undefined ? "" : String(v)}
                onChange={(e) => handleUpdate(k, e.target.value)}
                className="flex-1 text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-destructive"
                onClick={() => handleRemove(k)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="Field name (e.g. HTF Bias)"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          className="w-48 text-xs"
        />
        <Input
          placeholder="Value (e.g. Bullish Weekly)"
          value={newVal}
          onChange={(e) => setNewVal(e.target.value)}
          className="flex-1 min-w-[160px] text-xs"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
        />
        <Button type="button" variant="secondary" size="sm" onClick={handleAdd}>
          <Plus className="h-4 w-4" /> Add Field
        </Button>
      </div>
    </div>
  );
}
