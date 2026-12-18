import { z } from "zod";
import { ALLOWED_UPLOAD_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES } from "@/lib/constants";

export const mediaFolderSchema = z.enum([
  "trades",
  "strategies",
  "techniques",
  "notes",
  "portfolio",
  "general",
]);

export const presignMediaSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
  sizeBytes: z
    .number()
    .int()
    .positive("File cannot be empty.")
    .max(MAX_UPLOAD_SIZE_BYTES, `Maximum file size is ${MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)} MB.`),
  folder: mediaFolderSchema.default("general"),
});

export const confirmMediaSchema = z.object({
  storagePath: z.string().trim().min(1).max(400),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
  sizeBytes: z.number().int().nonnegative().max(MAX_UPLOAD_SIZE_BYTES).optional(),
  folder: mediaFolderSchema.default("general"),
  isPublic: z.boolean().default(false),
  altText: z.string().max(240).optional().default(""),
});

export type PresignMediaInput = z.infer<typeof presignMediaSchema>;
export type ConfirmMediaInput = z.infer<typeof confirmMediaSchema>;
