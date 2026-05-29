import type { StockPayload } from '@/types/stock'
import { formatMetric } from '@/lib/utils'

function formatMarketCap(mcMillions: number | null): string {
  if (!mcMillions) return '—'
  const mc = mcMillions * 1_000_000
  if (mc >= 1e12) return `$${(mc / 1e12).toFixed(2)}T`
  if (mc >= 1e9) return `$${(mc / 1e9).toFixed(2)}B`
  return `$${(mc / 1e6).toFixed(2)}M`
}

export default async function HeroSection({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise

  if (!stockData.profile || stockData.error) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-6 animate-fadeIn">
        <p className="text-neutral-900 font-semibold text-lg">
          We couldn&apos;t find data for {stockData.ticker}.
        </p>
        <p className="text-neutral-500 text-sm mt-1">
          Try a symbol like AAPL, TSLA, or NVDA.
        </p>
      </div>
    )
  }

  const { profile, quote, fetchedAt } = stockData
  const changeColor = quote && quote.d >= 0 ? 'text-[#10B981]' : 'text-[#F43F5E]'

  // When market is closed: show previous close price; otherwise show current price
  const displayPrice = stockData.marketClosed ? quote?.pc : quote?.c

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 flex items-center justify-between animate-fadeIn">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={profile.logo}
          alt={profile.name}
          className="w-10 h-10 rounded object-contain"
        />
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-neutral-900">{profile.name}</span>
            <span className="text-neutral-500 text-sm font-mono">{profile.ticker}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 font-medium">
              {profile.exchange}
            </span>
          </div>
        </div>
      </div>

      <div className="text-right">
        <div className="flex items-center justify-end gap-2">
          <div className="text-3xl font-bold tabular-nums">
            {displayPrice != null ? `$${displayPrice.toFixed(2)}` : formatMetric(null, 'currency')}
          </div>
          {stockData.marketClosed && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
              Market Closed
            </span>
          )}
        </div>
        {quote && quote.d != null && quote.dp != null && (
          <div className={`text-sm font-medium tabular-nums ${changeColor}`}>
            {quote.d >= 0 ? '+' : ''}{quote.d.toFixed(2)}{' '}
            ({quote.dp >= 0 ? '+' : ''}{quote.dp.toFixed(2)}%)
          </div>
        )}
        <div className="text-xs text-neutral-500 mt-1">
          <span className="text-neutral-400">Mkt Cap </span>
          {formatMarketCap(profile.marketCapitalization)}
        </div>
        <div className="text-xs text-neutral-400">
          Last updated: {new Date(fetchedAt).toLocaleTimeString()}
        </div>
      </div>
    </div>
  )
}
