import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const updatePasswordSchema = z
  .object({
    newPassword: z.string().min(8, "New password must be at least 8 characters."),
    confirmPassword: z.string().min(8, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  full_name: z.string().min(1, "Full name is required.").max(120),
  display_title: z.string().min(1, "Display title is required.").max(120),
  bio: z.string().max(1500).optional().nullable(),
  timezone: z.string().min(1).max(60),
  default_currency: z.string().min(3).max(6),
  account_starting_balance: z.coerce.number().min(0),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
