import type { StockPayload } from '@/types/stock'

export default async function HeroSection({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise
  return (
    <div className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-400">
      Hero — {stockData.ticker}
    </div>
  )
}
