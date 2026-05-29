import { formatMetric } from '@/lib/utils'
import type { StockPayload } from '@/types/stock'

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
      <h2 className="text-sm font-medium text-neutral-700 mb-3">Key Metrics</h2>
      <div className="grid grid-cols-2 gap-3">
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
