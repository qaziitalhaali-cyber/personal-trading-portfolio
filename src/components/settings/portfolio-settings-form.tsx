"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { savePortfolioSettingsAction } from "@/lib/actions/portfolio";
import { DEFAULT_SECTIONS_CONFIG } from "@/lib/constants";
import { SectionOrderManager } from "./section-order-manager";
import { JourneyHighlightsManager } from "./journey-highlights-manager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormField } from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EquityCurveMode, JourneyHighlight, PortfolioSettings } from "@/types/database";
import type { PortfolioSectionConfig, SocialLink } from "@/types/portfolio";

interface PortfolioSettingsFormProps {
  initialSettings: PortfolioSettings | null;
  highlights: JourneyHighlight[];
}

export function PortfolioSettingsForm({
  initialSettings,
  highlights,
}: PortfolioSettingsFormProps) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [siteTitle, setSiteTitle] = React.useState(initialSettings?.site_title ?? "Trading Journey");
  const [metaDesc, setMetaDesc] = React.useState(initialSettings?.meta_description ?? "");
  const [heroName, setHeroName] = React.useState(initialSettings?.hero_name ?? "Independent Trader");
  const [heroTitle, setHeroTitle] = React.useState(
    initialSettings?.hero_title ?? "Systematic & Discretionary Trader"
  );
  const [heroIntro, setHeroIntro] = React.useState(
    initialSettings?.hero_intro ??
    "Documenting my trading edge, risk management, and continuous growth."
  );
  const [heroCta, setHeroCta] = React.useState(
    initialSettings?.hero_cta_label ?? "Explore Performance"
  );
  const [aboutHeading, setAboutHeading] = React.useState(
    initialSettings?.about_heading ?? "About My Journey"
  );
  const [aboutContent, setAboutContent] = React.useState(initialSettings?.about_content ?? "");

  const [showDollarPnl, setShowDollarPnl] = React.useState(
    initialSettings?.show_dollar_pnl ?? false
  );
  const [showWinRate, setShowWinRate] = React.useState(initialSettings?.show_win_rate ?? true);
  const [showProfitFactor, setShowProfitFactor] = React.useState(
    initialSettings?.show_profit_factor ?? true
  );
  const [showTotalTrades, setShowTotalTrades] = React.useState(
    initialSettings?.show_total_trades ?? true
  );
  const [showAvgRr, setShowAvgRr] = React.useState(initialSettings?.show_avg_rr ?? true);
  const [showEquityCurve, setShowEquityCurve] = React.useState(
    initialSettings?.show_equity_curve ?? true
  );
  const [equityCurveMode, setEquityCurveMode] = React.useState<EquityCurveMode>(
    initialSettings?.equity_curve_mode ?? "percent"
  );

  const [sections, setSections] = React.useState<PortfolioSectionConfig[]>(
    initialSettings?.sections_config?.length
      ? initialSettings.sections_config
      : DEFAULT_SECTIONS_CONFIG
  );

  const [contactEmail, setContactEmail] = React.useState(initialSettings?.contact_email ?? "");
  const [footerText, setFooterText] = React.useState(
    initialSettings?.footer_text ?? "Built with discipline & strict risk management."
  );
  const [socialLinks, setSocialLinks] = React.useState<SocialLink[]>(
    initialSettings?.social_links ?? []
  );

  function addSocialLink() {
    setSocialLinks((prev) => [...prev, { label: "", url: "" }]);
  }

  function updateSocialLink(idx: number, patch: Partial<SocialLink>) {
    setSocialLinks((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function removeSocialLink(idx: number) {
    setSocialLinks((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedLinks = socialLinks.filter((l) => l.label.trim() && l.url.trim());
      const res = await savePortfolioSettingsAction({
        site_title: siteTitle,
        meta_description: metaDesc,
        hero_name: heroName,
        hero_title: heroTitle,
        hero_intro: heroIntro,
        hero_cta_label: heroCta,
        about_heading: aboutHeading,
        about_content: aboutContent,
        show_dollar_pnl: showDollarPnl,
        show_win_rate: showWinRate,
        show_profit_factor: showProfitFactor,
        show_total_trades: showTotalTrades,
        show_avg_rr: showAvgRr,
        show_equity_curve: showEquityCurve,
        equity_curve_mode: equityCurveMode,
        sections_config: sections.map((s) => ({ ...s, subtitle: s.subtitle ?? "" })),
        contact_email: contactEmail,
        social_links: cleanedLinks,
        footer_text: footerText,
      });

      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(res.message || "Portfolio updated live.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Public Portfolio Settings</h1>
          <p className="text-sm text-muted-foreground">
            Control every word, metric, section order, and visibility toggle on your live portfolio.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/" target="_blank">
            <ExternalLink className="h-4 w-4" /> Preview Live Site
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="content">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="content">Hero &amp; Content</TabsTrigger>
          <TabsTrigger value="metrics">Performance &amp; Privacy</TabsTrigger>
          <TabsTrigger value="sections">Sections &amp; Order</TabsTrigger>
          <TabsTrigger value="highlights">Journey Timeline ({highlights.length})</TabsTrigger>
        </TabsList>

        <form onSubmit={handleSave} className="space-y-6">
          <TabsContent value="content" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Hero &amp; Identity</CardTitle>
                <CardDescription>Displayed at the top of your single-page portfolio.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Site / Browser Title" required>
                    <Input value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} required />
                  </FormField>
                  <FormField label="Hero Name" required>
                    <Input value={heroName} onChange={(e) => setHeroName(e.target.value)} required />
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Hero Headline / Role" required>
                    <Input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} required />
                  </FormField>
                  <FormField label="Primary CTA Label">
                    <Input value={heroCta} onChange={(e) => setHeroCta(e.target.value)} />
                  </FormField>
                </div>

                <FormField label="Hero Intro Paragraph" required>
                  <Textarea
                    rows={3}
                    value={heroIntro}
                    onChange={(e) => setHeroIntro(e.target.value)}
                    required
                  />
                </FormField>

                <FormField label="SEO Meta Description">
                  <Input value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="About Heading">
                    <Input value={aboutHeading} onChange={(e) => setAboutHeading(e.target.value)} />
                  </FormField>
                  <FormField label="Contact Email">
                    <Input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="hello@yourdomain.com"
                    />
                  </FormField>
                </div>

                <FormField label="About Story (Optional)">
                  <Textarea
                    rows={3}
                    value={aboutContent}
                    onChange={(e) => setAboutContent(e.target.value)}
                  />
                </FormField>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Social / Profile Links</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addSocialLink}>
                      <Plus className="h-3.5 w-3.5" /> Add Link
                    </Button>
                  </div>
                  {socialLinks.map((link, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        placeholder="Label (X, TradingView, LinkedIn)"
                        value={link.label}
                        onChange={(e) => updateSocialLink(idx, { label: e.target.value })}
                        className="w-44"
                      />
                      <Input
                        placeholder="https://..."
                        value={link.url}
                        onChange={(e) => updateSocialLink(idx, { url: e.target.value })}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        onClick={() => removeSocialLink(idx)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <FormField label="Footer Tagline">
                  <Input value={footerText} onChange={(e) => setFooterText(e.target.value)} />
                </FormField>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="metrics" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Performance Visibility &amp; Privacy</CardTitle>
                <CardDescription>
                  Enforced directly in PostgreSQL RPCs — disabled metrics are never transmitted publicly.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 md:grid-cols-3 md:items-center">
                {[
                  { id: "win-rate", label: "Show Win Rate %", checked: showWinRate, set: setShowWinRate },
                  { id: "profit-factor", label: "Show Profit Factor", checked: showProfitFactor, set: setShowProfitFactor },
                  { id: "total-trades", label: "Show Total Trades & W/L/BE Split", checked: showTotalTrades, set: setShowTotalTrades },
                  { id: "avg-rr", label: "Show Average R-Multiple", checked: showAvgRr, set: setShowAvgRr },
                  { id: "dollar-pnl", label: "Show Raw Dollar P&L (Keep off for privacy)", checked: showDollarPnl, set: setShowDollarPnl },
                  { id: "eq-curve", label: "Show Interactive Equity Curve", checked: showEquityCurve, set: setShowEquityCurve },
                ].map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                    <Label htmlFor={item.id} className="cursor-pointer leading-snug">
                      {item.label}
                    </Label>
                    <Switch id={item.id} checked={item.checked} onCheckedChange={item.set} />
                  </div>
                ))}

                <FormField label="Equity Curve Unit" className="md:col-span-2">
                  <Select
                    value={equityCurveMode}
                    onValueChange={(v) => setEquityCurveMode(v as EquityCurveMode)}
                  >
                    <SelectTrigger className="w-60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">Cumulative Return (%)</SelectItem>
                      <SelectItem value="r_multiple">Cumulative R-Multiple (R)</SelectItem>
                      <SelectItem value="currency">Cumulative Currency ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sections" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Dynamic Section Order &amp; Visibility</CardTitle>
                <CardDescription>
                  Toggle any section on/off, customize its heading, and reorder how it renders on your public page.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SectionOrderManager sections={sections} onChange={setSections} />
              </CardContent>
            </Card>
          </TabsContent>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Publishing Changes..." : "Save & Publish Portfolio Settings"}
            </Button>
          </div>
        </form>

        <TabsContent value="highlights" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Trading Journey Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <JourneyHighlightsManager highlights={highlights} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
