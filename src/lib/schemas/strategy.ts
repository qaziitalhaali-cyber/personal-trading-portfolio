import { z } from "zod";
import type { CustomFieldsMap } from "@/types/common";

export const strategySchema = z.object({
  title: z.string().trim().min(2, "Strategy heading is required.").max(160),
  category: z.string().trim().min(1).max(60).default("general"),
  description: z.string().max(50000).default(""),
  status: z.enum(["active", "testing", "retired"]).default("active"),
  is_public: z.boolean().default(false),
  display_order: z.coerce.number().int().min(0).default(0),
});

export type StrategyInput = z.infer<typeof strategySchema>;

export function getStrategyCategory(customFields?: CustomFieldsMap | null): string {
  const raw = customFields?.category;
  return typeof raw === "string" && raw.trim() ? raw.trim() : "general";
}

/** Extracts all permanent media://<uuid> IDs embedded inside an article */
export function extractEmbeddedMediaIds(content: string): string[] {
  const regex = /media:\/\/([0-9a-fA-F-]{36})/g;
  const ids = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content || "")) !== null) {
    ids.add(match[1]);
  }
  return Array.from(ids);
}
