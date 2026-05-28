import type { StockPayload } from '@/types/stock'

export default async function EarningsSnapshot({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise
  return (
    <div className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-400">
      Earnings Snapshot — {stockData.ticker}
    </div>
  )
}
