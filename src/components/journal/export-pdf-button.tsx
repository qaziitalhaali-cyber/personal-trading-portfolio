"use client";

import * as React from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { Trade } from "@/types/database";

interface ExportPdfButtonProps {
  trades: Trade[];
  fileName?: string;
  reportTitle?: string;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  disabled?: boolean;
}

export function ExportPdfButton({
  trades,
  fileName,
  reportTitle = "Trading Journal Report",
  label = "Export PDF",
  variant = "outline",
  size = "sm",
  disabled = false,
}: ExportPdfButtonProps) {
  const [generating, setGenerating] = React.useState(false);

  async function handleExport() {
    if (trades.length === 0) {
      toast.error("Select at least one trade to export.");
      return;
    }

    setGenerating(true);
    try {
      const [{ pdf }, { TradeReportDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/lib/pdf/trade-report-document"),
      ]);

      const blob = await pdf(
        <TradeReportDocument trades={trades} reportTitle={reportTitle} />
      ).toBlob();

      const downloadName =
        fileName ||
        (trades.length === 1
          ? `trade-${trades[0].symbol.toLowerCase()}-${trades[0].trade_date.slice(0, 10)}.pdf`
          : `trading-journal-${new Date().toISOString().slice(0, 10)}.pdf`);

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = downloadName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      toast.success(`Exported ${trades.length} ${trades.length === 1 ? "trade" : "trades"} to PDF.`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      toast.error("Failed to generate PDF report.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={disabled || generating || trades.length === 0}
      onClick={handleExport}
    >
      {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      {generating ? "Generating PDF..." : label}
    </Button>
  );
}
