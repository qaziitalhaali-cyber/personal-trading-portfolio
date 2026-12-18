import { z } from "zod";

export const portfolioSectionSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    "hero",
    "performance",
    "equity_curve",
    "strategies",
    "techniques",
    "journey",
    "learning",
    "contact",
  ]),
  enabled: z.boolean(),
  order: z.number().int().min(0),
  title: z.string().max(120),
  subtitle: z.string().max(300).optional().default(""),
});

export const socialLinkSchema = z.object({
  label: z.string().trim().min(1, "Label is required.").max(60),
  url: z.string().trim().url("Must be a valid URL."),
});

export const portfolioSettingsSchema = z.object({
  site_title: z.string().trim().min(2).max(120),
  meta_description: z.string().max(320).optional().default(""),
  hero_name: z.string().trim().min(1).max(120),
  hero_title: z.string().trim().min(1).max(180),
  hero_intro: z.string().trim().min(1).max(1000),
  hero_cta_label: z.string().max(60).optional().default("Explore Performance"),
  about_heading: z.string().max(120).optional().default("About My Journey"),
  about_content: z.string().max(5000).optional().default(""),
  show_dollar_pnl: z.boolean().default(false),
  show_win_rate: z.boolean().default(true),
  show_profit_factor: z.boolean().default(true),
  show_total_trades: z.boolean().default(true),
  show_avg_rr: z.boolean().default(true),
  show_equity_curve: z.boolean().default(true),
  equity_curve_mode: z.enum(["percent", "r_multiple", "currency"]).default("percent"),
  sections_config: z.array(portfolioSectionSchema).min(1),
  contact_email: z
    .string()
    .trim()
    .email("Must be a valid email.")
    .optional()
    .or(z.literal("")),
  social_links: z.array(socialLinkSchema).default([]),
  footer_text: z.string().max(240).optional().default(""),
});

export const journeyHighlightSchema = z.object({
  milestone_date: z.string().min(1, "Milestone date is required."),
  title: z.string().trim().min(2, "Title is required.").max(140),
  description: z.string().max(1500).optional().default(""),
  badge: z.string().max(40).optional().default(""),
  is_public: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).default(0),
});

export type PortfolioSettingsInput = z.infer<typeof portfolioSettingsSchema>;
export type JourneyHighlightInput = z.infer<typeof journeyHighlightSchema>;
