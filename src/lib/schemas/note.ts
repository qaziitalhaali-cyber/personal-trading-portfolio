import { z } from "zod";

export const learningNoteSchema = z.object({
  title: z.string().trim().min(2, "Note title is required.").max(160),
  category: z.string().trim().min(1).max(60).default("general"),
  phase_id: z.string().uuid().optional().nullable().or(z.literal("")),
  content: z.string().max(40000).default(""),
  attachment_media_ids: z.array(z.string().uuid()).default([]),
  is_pinned: z.boolean().default(false),
  custom_fields: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])).default({}),
});

export const learningObjectiveSchema = z.object({
  text: z.string().trim().min(1),
  completed: z.boolean().default(false),
});

export const learningPhaseSchema = z.object({
  phase_number: z.coerce.number().int().min(1).default(1),
  title: z.string().trim().min(2, "Phase title is required.").max(140),
  description: z.string().max(50000).optional().default(""),
  objectives: z.array(learningObjectiveSchema).default([]),
  status: z.enum(["planned", "in_progress", "completed"]).default("planned"),
  progress_percent: z.coerce.number().int().min(0).max(100).default(0),
  start_date: z.string().optional().nullable().or(z.literal("")),
  end_date: z.string().optional().nullable().or(z.literal("")),
  is_public: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export type LearningNoteInput = z.infer<typeof learningNoteSchema>;
export type LearningPhaseInput = z.infer<typeof learningPhaseSchema>;
