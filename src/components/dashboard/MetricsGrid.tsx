import { formatMetric } from '@/lib/utils'
import type { StockPayload } from '@/types/stock'
import { computeRangePosition, computePctFromLow, computePctFromHigh } from '@/lib/range-utils'

type MetricFormat = 'currency' | 'percent' | 'number'

interface MetricCard {
  label: string
  value: number | null | undefined
  format: MetricFormat
  explain: (formatted: string) => string
}

export default async function MetricsGrid({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise
  const m = stockData.metrics?.metric

  const high52  = m?.['52WeekHigh'] as number | null ?? null
  const low52   = m?.['52WeekLow']  as number | null ?? null
  const current = stockData.quote?.c ?? null
  const hasRange = !!(high52 && low52 && current)
  const rangePosition = hasRange ? computeRangePosition(current!, low52!, high52!) : 50
  const pctFromLow    = hasRange ? computePctFromLow(current!, low52!) : null
  const pctFromHigh   = hasRange ? computePctFromHigh(current!, high52!) : null

  const cards: MetricCard[] = [
    {
      label: 'P/E Ratio',
      value: m?.peTTM ?? null,
      format: 'number',
      explain: (v) => v === '—' ? 'Not available' : `Investors pay $${v} for every $1 of earnings`,
    },
    {
      label: 'EPS (TTM)',
      value: m?.epsBasicExclExtraItemsTTM ?? null,
      format: 'currency',
      explain: (v) => v === '—' ? 'Not available' : `Company earned ${v} per share over the last 12 months`,
    },
    {
      label: '52W High',
      value: m?.['52WeekHigh'] ?? null,
      format: 'currency',
      explain: (v) => v === '—' ? 'Not available' : `Highest price in the past 52 weeks: ${v}`,
    },
    {
      label: '52W Low',
      value: m?.['52WeekLow'] ?? null,
      format: 'currency',
      explain: (v) => v === '—' ? 'Not available' : `Lowest price in the past 52 weeks: ${v}`,
    },
    {
      label: 'Beta',
      value: m?.beta ?? null,
      format: 'number',
      explain: (v) => v === '—' ? 'Not available' : `${v} beta — ${parseFloat(v) > 1 ? 'more volatile' : 'less volatile'} than the market`,
    },
    {
      label: 'Dividend Yield',
      value: m?.dividendYieldIndicatedAnnual ?? null,
      format: 'percent',
      explain: (v) => v === '—' ? 'Does not pay a dividend' : `Returns ${v} of the stock price annually as dividends`,
    },
    {
      label: 'Day Volume',
      value: (m?.['currentDayTradingVolume'] as number | null) ?? null,
      format: 'number',
      explain: (v) => v === '—' ? 'Not available' : `${v} shares traded today`,
    },
    {
      label: 'Avg Volume (10D)',
      value: m?.['10DayAverageTradingVolume'] != null ? (m['10DayAverageTradingVolume'] as number) * 1_000_000 : null,
      format: 'number',
      explain: (v) => v === '—' ? 'Not available' : `Average of ${v} shares traded per day (10-day)`,
    },
  ]

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 animate-fadeIn">
      {/* 52-Week Range Bar */}
      <h2 className="text-sm font-medium text-neutral-700 mb-4">52-Week Range</h2>
      {hasRange ? (
        <div className="px-2 mb-5">
          <div className="relative h-2 rounded-full bg-neutral-100 my-5">
            <div className="absolute h-full rounded-full bg-emerald-500" style={{ width: `${rangePosition}%` }} />
            <div className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-md -translate-x-1/2" style={{ left: `${rangePosition}%` }} />
            <span className="absolute -bottom-5 left-0 text-xs text-neutral-500 font-mono">${low52!.toFixed(2)}</span>
            <span className="absolute -bottom-5 right-0 text-xs text-neutral-500 font-mono">${high52!.toFixed(2)}</span>
          </div>
          <div className="mt-8 flex justify-between text-xs text-neutral-500">
            <span>{pctFromLow}% from 52W low</span>
            <span className="font-semibold tabular-nums text-neutral-800">${current!.toFixed(2)}</span>
            <span>{pctFromHigh}% from 52W high</span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-neutral-400 mb-5">Price range data unavailable.</p>
      )}

      <hr className="border-neutral-100 mb-4" />

      {/* Key Metrics Grid */}
      <h2 className="text-sm font-medium text-neutral-700 mb-3">Key Metrics</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map((card) => {
          const formatted = formatMetric(card.value, card.format)
          return (
            <div key={card.label} className="rounded-md bg-neutral-50 p-3">
              <p className="text-xs text-neutral-500 mb-1">{card.label}</p>
              <p className="text-lg font-semibold tabular-nums text-neutral-900">{formatted}</p>
              <p className="text-xs text-neutral-400 mt-1 leading-snug">{card.explain(formatted)}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
