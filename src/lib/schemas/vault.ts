import { z } from "zod";

export const vaultEntrySchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(120),
  category: z.string().trim().min(1).max(40).default("broker"),
  username: z.string().trim().max(180).default(""),
  password: z.string().min(1, "Password is required.").max(1000),
  url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      "URL must start with http:// or https://"
    ),
  notes: z.string().max(4000).optional().nullable(),
});

export type VaultEntryInput = z.infer<typeof vaultEntrySchema>;
