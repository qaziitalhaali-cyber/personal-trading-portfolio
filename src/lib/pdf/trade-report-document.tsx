import React from "react";
import { Document, Page, Text, View, Image } from "@react-pdf/renderer";
import { pdfStyles as s } from "./pdf-styles";
import { calculateJournalPerformance } from "@/lib/analytics";
import { formatCurrency, formatDate, formatPercent, formatRMultiple } from "@/lib/utils";
import type { Trade } from "@/types/database";

interface TradeReportDocumentProps {
  trades: Trade[];
  reportTitle?: string;
}

export function TradeReportDocument({
  trades,
  reportTitle = "Trading Journal Report",
}: TradeReportDocumentProps) {
  const summary = calculateJournalPerformance(trades);
  const generatedAt = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <Document title={reportTitle} author="Personal Trading Journey System">
      {/* Page 1: Summary & Table Overview (if multi-trade) or Detailed Single Trade */}
      {trades.length > 1 && (
        <Page size="A4" style={s.page}>
          <View style={s.header}>
            <View>
              <Text style={s.title}>{reportTitle}</Text>
              <Text style={s.subtitle}>
                {trades.length} trades exported &bull; Generated {generatedAt}
              </Text>
            </View>
            <Text style={s.subtitle}>Personal Trading OS</Text>
          </View>

          <View style={s.kpiRow}>
            <View style={s.kpiBox}>
              <Text style={s.kpiLabel}>Total Trades</Text>
              <Text style={s.kpiValue}>{summary.totalTrades}</Text>
            </View>
            <View style={s.kpiBox}>
              <Text style={s.kpiLabel}>Win Rate</Text>
              <Text style={s.kpiValue}>{summary.winRate.toFixed(1)}%</Text>
            </View>
            <View style={s.kpiBox}>
              <Text style={s.kpiLabel}>Profit Factor</Text>
              <Text style={s.kpiValue}>
                {summary.profitFactor !== null ? summary.profitFactor.toFixed(2) : "—"}
              </Text>
            </View>
            <View style={s.kpiBox}>
              <Text style={s.kpiLabel}>Net Return</Text>
              <Text style={s.kpiValue}>{formatPercent(summary.totalPnlPercent, true)}</Text>
            </View>
          </View>

          <Text style={s.sectionTitle}>Trades Summary</Text>
          <View style={s.tableHeader}>
            <Text style={{ width: "16%" }}>Date</Text>
            <Text style={{ width: "15%" }}>Symbol</Text>
            <Text style={{ width: "10%" }}>Dir</Text>
            <Text style={{ width: "14%" }}>Entry</Text>
            <Text style={{ width: "14%" }}>Exit</Text>
            <Text style={{ width: "10%" }}>Result</Text>
            <Text style={{ width: "11%" }}>P&amp;L %</Text>
            <Text style={{ width: "10%" }}>R-Mult</Text>
          </View>

          {trades.map((trade) => (
            <View key={trade.id} style={s.tableRow} wrap={false}>
              <Text style={{ width: "16%" }}>{formatDate(trade.trade_date)}</Text>
              <Text style={{ width: "15%", fontWeight: "bold" }}>{trade.symbol}</Text>
              <Text style={{ width: "10%" }}>{trade.direction.toUpperCase()}</Text>
              <Text style={{ width: "14%" }}>{trade.entry_price}</Text>
              <Text style={{ width: "14%" }}>{trade.exit_price ?? "—"}</Text>
              <Text style={{ width: "10%" }}>{trade.result.toUpperCase()}</Text>
              <Text style={{ width: "11%" }}>
                {formatPercent(trade.pnl_percent, true)}
              </Text>
              <Text style={{ width: "10%" }}>{formatRMultiple(trade.r_multiple)}</Text>
            </View>
          ))}

          <View style={s.footer} fixed>
            <Text>{reportTitle}</Text>
            <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
          </View>
        </Page>
      )}

      {/* Detailed Tear-Sheet Page Per Trade */}
      {trades.map((trade) => (
        <Page key={trade.id} size="A4" style={s.page}>
          <View style={s.header}>
            <View>
              <Text style={s.title}>
                {trade.symbol} &bull; {trade.direction.toUpperCase()} ({trade.result.toUpperCase()})
              </Text>
              <Text style={s.subtitle}>
                {formatDate(trade.trade_date)}
                {trade.strategy?.title ? ` • Strategy: ${trade.strategy.title}` : ""}
                {trade.session ? ` • ${trade.session}` : ""}
              </Text>
            </View>
            <Text style={s.subtitle}>Trade Tear-Sheet</Text>
          </View>

          <View style={s.grid2}>
            <View style={s.col}>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>Entry Price</Text>
                <Text style={s.fieldValue}>{trade.entry_price}</Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>Exit Price</Text>
                <Text style={s.fieldValue}>{trade.exit_price ?? "—"}</Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>Stop Loss</Text>
                <Text style={s.fieldValue}>{trade.stop_loss ?? "—"}</Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>Take Profit</Text>
                <Text style={s.fieldValue}>{trade.take_profit ?? "—"}</Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>Position Size</Text>
                <Text style={s.fieldValue}>{trade.position_size ?? "—"}</Text>
              </View>
            </View>

            <View style={s.col}>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>P&amp;L Amount</Text>
                <Text style={s.fieldValue}>{formatCurrency(trade.pnl_amount)}</Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>P&amp;L Percent</Text>
                <Text style={s.fieldValue}>{formatPercent(trade.pnl_percent, true)}</Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>R-Multiple</Text>
                <Text style={s.fieldValue}>{formatRMultiple(trade.r_multiple)}</Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>Risk Amount / %</Text>
                <Text style={s.fieldValue}>
                  {formatCurrency(trade.risk_amount)} / {formatPercent(trade.risk_percent)}
                </Text>
              </View>
              <View style={s.fieldRow}>
                <Text style={s.fieldLabel}>Psychology Rating</Text>
                <Text style={s.fieldValue}>
                  {trade.psychology_rating ? `${trade.psychology_rating} / 5` : "—"}
                </Text>
              </View>
            </View>
          </View>

          <Text style={s.sectionTitle}>Review &amp; Psychology</Text>
          {trade.emotions && (
            <View style={s.noteBox}>
              <Text style={s.noteTitle}>Emotions &amp; Mindset</Text>
              <Text style={s.noteText}>{trade.emotions}</Text>
            </View>
          )}
          {trade.what_went_well && (
            <View style={s.noteBox}>
              <Text style={s.noteTitle}>What Went Well</Text>
              <Text style={s.noteText}>{trade.what_went_well}</Text>
            </View>
          )}
          {trade.what_to_improve && (
            <View style={s.noteBox}>
              <Text style={s.noteTitle}>What To Improve</Text>
              <Text style={s.noteText}>{trade.what_to_improve}</Text>
            </View>
          )}
          {trade.notes && (
            <View style={s.noteBox}>
              <Text style={s.noteTitle}>Detailed Notes</Text>
              <Text style={s.noteText}>{trade.notes}</Text>
            </View>
          )}

          {trade.screenshots && trade.screenshots.length > 0 && (
            <View>
              <Text style={s.sectionTitle}>Attached Screenshots</Text>
              {trade.screenshots.map((shot) =>
                shot.media_file?.url && shot.media_file.mime_type.startsWith("image/") ? (
                  <View key={shot.id} style={s.screenshotWrap} wrap={false}>
                    {shot.label && <Text style={s.noteTitle}>{shot.label}</Text>}
                    {/* eslint-disable-next-line jsx-a11y/alt-text */}
                    <Image src={shot.media_file.url} style={s.screenshotImg} />
                  </View>
                ) : null
              )}
            </View>
          )}

          <View style={s.footer} fixed>
            <Text>
              {trade.symbol} &bull; {formatDate(trade.trade_date)}
            </Text>
            <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
          </View>
        </Page>
      ))}
    </Document>
  );
}
