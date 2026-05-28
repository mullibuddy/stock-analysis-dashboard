'use client'
import { use } from 'react'
import type { StockPayload } from '@/types/stock'

export default function AnalystSentiment({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = use(stockDataPromise)
  return (
    <div className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-400">
      Analyst Sentiment — {stockData.ticker}
    </div>
  )
}
