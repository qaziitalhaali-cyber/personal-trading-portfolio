"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteTradeAction } from "@/lib/actions/trades";
import { useUIStore } from "@/store/use-ui-store";
import { ExportPdfButton } from "./export-pdf-button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataPaginationBar } from "@/components/shared/data-pagination-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate, formatPercent, formatRMultiple } from "@/lib/utils";
import type { Trade } from "@/types/database";

interface TradeTableProps {
  trades: Trade[];
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
}

export function TradeTable({
  trades,
  page,
  pageSize,
  totalPages,
  totalCount,
}: TradeTableProps) {
  const router = useRouter();
  const {
    selectedTradeIds,
    toggleTradeSelection,
    selectAllTrades,
    clearTradeSelection,
  } = useUIStore();
  const [deleteTarget, setDeleteTarget] = React.useState<Trade | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const selectedTrades = trades.filter((t) => selectedTradeIds.includes(t.id));
  const allVisibleSelected =
    trades.length > 0 && trades.every((t) => selectedTradeIds.includes(t.id));

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteTradeAction(deleteTarget.id);
    setDeleting(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    toast.success("Trade deleted.");
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <>
      {/* Single unified container: Data details row + Scrollable rows + Pinned bottom pagination */}
      <div className="flex flex-1 min-h-0 flex-col rounded border bg-card overflow-hidden">
        {/* Top Data Details Row */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2.5">
          <p className="text-xs text-muted-foreground">
            <strong className="font-mono text-foreground">{totalCount}</strong> total{" "}
            {totalCount === 1 ? "trade" : "trades"}
            {selectedTrades.length > 0 && (
              <span className="ml-2 font-medium text-primary">
                ({selectedTrades.length} selected)
              </span>
            )}
          </p>

          <div className="flex items-center gap-2">
            {selectedTrades.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearTradeSelection}>
                Clear selection
              </Button>
            )}
            <ExportPdfButton
              trades={selectedTrades.length > 0 ? selectedTrades : trades}
              label={
                selectedTrades.length > 0
                  ? `Export Selected (${selectedTrades.length}) PDF`
                  : "Export Page PDF"
              }
            />
          </div>
        </div>

        {/* Internally Scrollable Table Rows */}
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="sticky top-0 z-10 bg-muted/95 border-b">
              <tr>
                <th className="h-10 w-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  <input
                    type="checkbox"
                    aria-label="Select all visible trades"
                    checked={allVisibleSelected}
                    onChange={() =>
                      allVisibleSelected
                        ? clearTradeSelection()
                        : selectAllTrades(trades.map((t) => t.id))
                    }
                    className="h-4 w-4 rounded-sm border-input accent-primary cursor-pointer"
                  />
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Date
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Symbol
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Side
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Strategy
                </th>
                <th className="h-10 px-3 text-left align-middle font-medium text-muted-foreground">
                  Result
                </th>
                <th className="h-10 px-3 text-right align-middle font-medium text-muted-foreground">
                  P&amp;L %
                </th>
                <th className="h-10 px-3 text-right align-middle font-medium text-muted-foreground">
                  P&amp;L $
                </th>
                <th className="h-10 px-3 text-right align-middle font-medium text-muted-foreground">
                  R-Mult
                </th>
                <th className="h-10 px-3 text-right align-middle font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="[&_tr:last-child]:border-0">
              {trades.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-muted-foreground">
                    No trades found matching your filters.
                  </td>
                </tr>
              ) : (
                trades.map((trade) => {
                  const isSelected = selectedTradeIds.includes(trade.id);
                  return (
                    <tr
                      key={trade.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="border-b transition-colors hover:bg-muted/40 data-[state=selected]:bg-muted"
                    >
                      <td className="p-3 align-middle">
                        <input
                          type="checkbox"
                          aria-label={`Select trade ${trade.symbol}`}
                          checked={isSelected}
                          onChange={() => toggleTradeSelection(trade.id)}
                          className="h-4 w-4 rounded-sm border-input accent-primary cursor-pointer"
                        />
                      </td>
                      <td className="p-3 align-middle whitespace-nowrap text-xs text-muted-foreground">
                        {formatDate(trade.trade_date)}
                      </td>
                      <td className="p-3 align-middle">
                        <Link
                          href={`/dashboard/journal/${trade.id}`}
                          prefetch={false}
                          className="font-mono font-semibold hover:text-primary hover:underline"
                        >
                          {trade.symbol}
                        </Link>
                      </td>
                      <td className="p-3 align-middle">
                        <Badge
                          variant={trade.direction === "long" ? "success" : "destructive"}
                          className="uppercase text-[10px]"
                        >
                          {trade.direction}
                        </Badge>
                      </td>
                      <td className="p-3 align-middle max-w-[160px] truncate text-xs text-muted-foreground">
                        {trade.strategy?.title || "—"}
                      </td>
                      <td className="p-3 align-middle">
                        <Badge
                          variant={
                            trade.result === "win"
                              ? "success"
                              : trade.result === "loss"
                                ? "destructive"
                                : trade.result === "be"
                                  ? "warning"
                                  : "secondary"
                          }
                          className="uppercase text-[10px]"
                        >
                          {trade.result}
                        </Badge>
                      </td>
                      <td
                        className={`p-3 align-middle text-right font-mono text-xs font-medium ${
                          (trade.pnl_percent ?? 0) > 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : (trade.pnl_percent ?? 0) < 0
                              ? "text-destructive"
                              : ""
                        }`}
                      >
                        {formatPercent(trade.pnl_percent, true)}
                      </td>
                      <td className="p-3 align-middle text-right font-mono text-xs">
                        {formatCurrency(trade.pnl_amount)}
                      </td>
                      <td className="p-3 align-middle text-right font-mono text-xs">
                        {formatRMultiple(trade.r_multiple)}
                      </td>
                      <td className="p-3 align-middle text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link
                              href={`/dashboard/journal/${trade.id}`}
                              prefetch={false}
                              title="View trade"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link
                              href={`/dashboard/journal/${trade.id}/edit`}
                              prefetch={false}
                              title="Edit trade"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(trade)}
                            title="Delete trade"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pinned Bottom Pagination Bar */}
        <DataPaginationBar
          basePath="/dashboard/journal"
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          totalPages={totalPages}
          itemLabel="trades"
        />
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Trade?"
        description={`Delete ${deleteTarget?.symbol} trade logged on ${formatDate(deleteTarget?.trade_date)}?`}
        confirmLabel="Delete Trade"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </>
  );
}
