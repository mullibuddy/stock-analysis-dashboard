'use client'
import { use, useState } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts'
import type { StockPayload, FinnhubCandles } from '@/types/stock'

type TimeRange = '1W' | '1M' | '3M' | '6M' | '1Y'

const TIME_RANGES: readonly TimeRange[] = ['1W', '1M', '3M', '6M', '1Y']

const RANGE_DAYS: Record<TimeRange, number> = {
  '1W': 7,
  '1M': 22,
  '3M': 66,
  '6M': 130,
  '1Y': 365,
}

function buildChartData(candles: FinnhubCandles, range: TimeRange) {
  const days = RANGE_DAYS[range]
  const sliced = {
    c: candles.c.slice(-days),
    t: candles.t.slice(-days),
  }
  return sliced.t.map((timestamp, i) => ({
    date: new Date(timestamp * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    close: sliced.c[i],
  }))
}

interface TooltipArgs {
  active?: boolean
  payload?: Array<{ value?: number | string }>
  label?: string
}

function CustomTooltip({ active, payload, label }: TooltipArgs) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-neutral-200 rounded px-3 py-2 text-xs shadow-sm">
      <p className="text-neutral-500">{label}</p>
      <p className="font-semibold tabular-nums">${Number(payload[0].value).toFixed(2)}</p>
    </div>
  )
}

export default function PriceChart({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = use(stockDataPromise)
  const [timeRange, setTimeRange] = useState<TimeRange>('1M')

  const weekHigh52 = stockData.metrics?.metric?.['52WeekHigh'] as number | null ?? null
  const weekLow52 = stockData.metrics?.metric?.['52WeekLow'] as number | null ?? null

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-medium text-neutral-700 mb-3">Price Chart</h2>

      {/* Time range toggle — always visible */}
      <div className="flex gap-1 mb-4">
        {TIME_RANGES.map((range) => (
          <button
            key={range}
            onClick={() => setTimeRange(range)}
            className={`px-3 py-1 text-xs rounded font-medium transition-colors ${
              timeRange === range
                ? 'bg-neutral-900 text-white'
                : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
            }`}
          >
            {range}
          </button>
        ))}
      </div>

      {/* Chart or placeholder */}
      {!stockData.candles ? (
        <div className="flex items-center justify-center h-[240px] text-neutral-400 text-sm border-t border-neutral-100 mt-4">
          Historical price chart unavailable on free plan
        </div>
      ) : (
        (() => {
          const chartData = buildChartData(stockData.candles, timeRange)
          const isPositive =
            (chartData[chartData.length - 1]?.close ?? 0) >= (chartData[0]?.close ?? 0)
          const lineColor = isPositive ? '#10B981' : '#F43F5E'

          return (
            <AreaChart
              data={chartData}
              height={300}
              width={800}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={lineColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={lineColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10 }}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fontSize: 10 }}
                width={60}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip content={<CustomTooltip />} />
              {weekHigh52 && (
                <ReferenceLine
                  y={weekHigh52}
                  stroke="#9CA3AF"
                  strokeDasharray="4 4"
                  label={{
                    value: '52W H',
                    position: 'insideTopRight',
                    fontSize: 10,
                    fill: '#9CA3AF',
                  }}
                />
              )}
              {weekLow52 && (
                <ReferenceLine
                  y={weekLow52}
                  stroke="#9CA3AF"
                  strokeDasharray="4 4"
                  label={{
                    value: '52W L',
                    position: 'insideBottomRight',
                    fontSize: 10,
                    fill: '#9CA3AF',
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey="close"
                stroke={lineColor}
                strokeWidth={2}
                fill="url(#priceGradient)"
                fillOpacity={1}
                dot={false}
              />
            </AreaChart>
          )
        })()
      )}
    </div>
  )
}
