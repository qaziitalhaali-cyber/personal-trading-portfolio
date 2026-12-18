import { z } from "zod";

export const techniqueSchema = z.object({
  title: z.string().trim().min(2, "Technique title is required.").max(160),
  category: z.string().trim().min(1).max(60).default("execution"),
  strategy_id: z.string().uuid().optional().nullable().or(z.literal("")),
  status: z.enum(["active", "testing", "retired"]).default("active"),
  description: z.string().max(50000).default(""),
  is_public: z.boolean().default(false),
  display_order: z.coerce.number().int().min(0).default(0),
});

export type TechniqueInput = z.infer<typeof techniqueSchema>;
