import { notFound } from "next/navigation";
import {
  getSameDayTradesForView,
  getTradeByIdWithRelations,
} from "@/lib/actions/trades";
import { TradeDetailView } from "@/components/journal/trade-detail-view";

export const dynamic = "force-dynamic";

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trade = await getTradeByIdWithRelations(id);

  if (!trade) {
    notFound();
  }

  const sameDayTrades = await getSameDayTradesForView(trade.trade_date);

  return <TradeDetailView trade={trade} sameDayTrades={sameDayTrades} />;
}
