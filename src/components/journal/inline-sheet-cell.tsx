"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface InlineSelectOption {
  value: string;
  label: string;
}

interface InlineSheetCellProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "number" | "date" | "time" | "select";
  options?: InlineSelectOption[];
  variant?: "line" | "cell" | "box";
  /** Character length at which typing auto-opens the compact expanded modal */
  modalThreshold?: number;
  /** Character length at which the closed cell shows an explicit "..." indicator */
  ellipsisThreshold?: number;
  allowLongModal?: boolean;
  className?: string;
  textClassName?: string;
  readOnly?: boolean;
}

export function InlineSheetCell({
  label,
  value,
  onChange,
  placeholder = "",
  type = "text",
  options = [],
  variant = "cell",
  modalThreshold = 26,
  ellipsisThreshold = 20,
  allowLongModal = true,
  className,
  textClassName,
  readOnly = false,
}: InlineSheetCellProps) {
  const [editing, setEditing] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const selectRef = React.useRef<HTMLSelectElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const canExpandModal = allowLongModal && type === "text";
  const displayValue =
    type === "select"
      ? options.find((opt) => opt.value === value)?.label ?? value
      : value;

  const hasExtraText =
    canExpandModal &&
    (value.includes("\n") || value.length > ellipsisThreshold);

  const previewText = React.useMemo(() => {
    if (!displayValue) return "";
    const firstLine = displayValue.split("\n")[0] ?? "";
    if (canExpandModal && (displayValue.includes("\n") || firstLine.length > ellipsisThreshold)) {
      return firstLine.slice(0, ellipsisThreshold).trimEnd();
    }
    return firstLine;
  }, [displayValue, canExpandModal, ellipsisThreshold]);

  React.useEffect(() => {
    if (editing && !modalOpen) {
      if (type === "select") {
        selectRef.current?.focus();
      } else {
        inputRef.current?.focus();
      }
    }
  }, [editing, modalOpen, type]);

  React.useEffect(() => {
    if (modalOpen) {
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      });
    }
  }, [modalOpen]);

  function handleActivate() {
    if (readOnly) return;
    if (canExpandModal && (value.includes("\n") || value.length >= modalThreshold)) {
      setModalOpen(true);
      setEditing(false);
      return;
    }
    setEditing(true);
  }

  function handleInlineInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.value;
    onChange(next);

    if (canExpandModal) {
      const overflows = e.target.scrollWidth > e.target.clientWidth + 6;
      if (next.length >= modalThreshold || next.includes("\n") || overflows) {
        setEditing(false);
        setModalOpen(true);
      }
    }
  }

  const containerStyle = cn(
    "group relative flex items-center w-full cursor-text transition-colors",
    variant === "line" &&
    "min-h-[26px] border-b border-foreground/45 px-1 py-0.5 hover:border-foreground/80",
    variant === "cell" && "min-h-[34px] px-2.5 py-1 hover:bg-foreground/[0.03]",
    variant === "box" &&
    "min-h-[96px] items-start p-3 hover:bg-foreground/[0.02]",
    readOnly && "cursor-default",
    className
  );

  return (
    <>
      <div
        role="button"
        tabIndex={readOnly ? -1 : 0}
        onClick={handleActivate}
        onKeyDown={(e) => {
          if (!editing && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            handleActivate();
          }
        }}
        className={containerStyle}
        title={hasExtraText ? value : undefined}
      >
        {editing ? (
          type === "select" ? (
            <select
              ref={selectRef}
              value={value}
              onChange={(e) => {
                onChange(e.target.value);
                setEditing(false);
              }}
              onBlur={() => setEditing(false)}
              className={cn(
                "w-full bg-transparent border-0 outline-none ring-0 shadow-none text-sm text-foreground focus:outline-none focus:ring-0 cursor-pointer",
                textClassName
              )}
            >
              {options.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className="bg-background text-foreground"
                >
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              ref={inputRef}
              type={type}
              step={type === "number" ? "any" : undefined}
              value={value}
              placeholder={placeholder}
              onChange={handleInlineInputChange}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  setEditing(false);
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setEditing(false);
                }
              }}
              className={cn(
                "w-full bg-transparent border-0 outline-none ring-0 shadow-none p-0 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-0",
                type === "number" && "font-mono",
                textClassName
              )}
            />
          )
        ) : variant === "box" ? (
          <div className="w-full text-sm leading-relaxed text-foreground">
            {value ? (
              <div className="flex items-start justify-between gap-2">
                <p className="line-clamp-3 whitespace-pre-wrap break-words flex-1">
                  {value}
                </p>
                {hasExtraText && (
                  <span className="shrink-0 rounded px-1 text-xs font-semibold text-muted-foreground">
                    ...
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs text-muted-foreground/45 select-none">
                {placeholder || "Click to write..."}
              </span>
            )}
          </div>
        ) : (
          <div className="flex w-full min-w-0 items-center justify-between gap-1">
            {displayValue ? (
              <>
                <span
                  className={cn(
                    "truncate text-sm text-foreground",
                    type === "number" && "font-mono",
                    textClassName
                  )}
                >
                  {previewText}
                </span>
                {hasExtraText && (
                  <span
                    className="shrink-0 font-mono text-xs font-bold tracking-widest text-muted-foreground"
                    aria-label="More text available"
                  >
                    ...
                  </span>
                )}
              </>
            ) : (
              <span className="truncate text-xs text-muted-foreground/35 select-none">
                {placeholder}
              </span>
            )}
          </div>
        )}
      </div>

      {canExpandModal && (
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-3xl p-5">
            <DialogHeader>
              <DialogTitle className="text-base">{label}</DialogTitle>
            </DialogHeader>
            <div className="space-y-2">
              <Textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                rows={6}
                placeholder={placeholder || `Write full details for ${label}...`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    setModalOpen(false);
                  }
                }}
                className="bg-transparent text-sm leading-relaxed resize-y"
              />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Press Ctrl+Enter or Done to save to sheet</span>
                <span>{value.length} chars</span>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" size="sm" onClick={() => setModalOpen(false)}>
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
