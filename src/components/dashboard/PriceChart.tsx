'use client'
import { use } from 'react'
import type { StockPayload } from '@/types/stock'

export function computeRangePosition(current: number, low: number, high: number): number {
  if (high === low) return 50
  return Math.max(0, Math.min(100, ((current - low) / (high - low)) * 100))
}

export function computePctFromLow(current: number, low: number): string {
  return (((current - low) / low) * 100).toFixed(1)
}

export function computePctFromHigh(current: number, high: number): string {
  return (((high - current) / high) * 100).toFixed(1)
}

export default function PriceChart({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = use(stockDataPromise)
  const high52 = stockData.metrics?.metric?.['52WeekHigh'] as number | null ?? null
  const low52  = stockData.metrics?.metric?.['52WeekLow']  as number | null ?? null
  const current = stockData.quote?.c ?? null

  if (!high52 || !low52 || !current) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4 animate-fadeIn">
        <h2 className="text-sm font-medium text-neutral-700 mb-3">52-Week Range</h2>
        <p className="text-sm text-neutral-400">Price range data unavailable.</p>
      </div>
    )
  }

  const position = computeRangePosition(current, low52, high52)
  const pctFromLow  = computePctFromLow(current, low52)
  const pctFromHigh = computePctFromHigh(current, high52)

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 animate-fadeIn">
      <h2 className="text-sm font-medium text-neutral-700 mb-4">52-Week Range</h2>
      <div className="px-4">
        {/* Track */}
        <div className="relative h-2 rounded-full bg-neutral-100 my-6">
          {/* Filled bar from left edge to current price position */}
          <div
            className="absolute h-full rounded-full bg-[#10B981]"
            style={{ width: `${position}%` }}
          />
          {/* Current price dot marker */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#10B981] border-2 border-white shadow-md -translate-x-1/2"
            style={{ left: `${position}%` }}
          />
          {/* 52W Low label */}
          <span className="absolute -bottom-6 left-0 text-xs text-neutral-500 font-mono">
            ${low52.toFixed(2)}
          </span>
          {/* 52W High label */}
          <span className="absolute -bottom-6 right-0 text-xs text-neutral-500 font-mono">
            ${high52.toFixed(2)}
          </span>
        </div>
        {/* Current price and percentage markers */}
        <div className="mt-10 flex justify-between text-xs text-neutral-500">
          <span>{pctFromLow}% from 52W low</span>
          <span className="font-semibold tabular-nums text-neutral-800">${current.toFixed(2)}</span>
          <span>{pctFromHigh}% from 52W high</span>
        </div>
      </div>
    </div>
  )
}
