'use client'
import { use } from 'react'
import { PieChart, Pie, Cell, Tooltip } from 'recharts'
import type { StockPayload, FinnhubRecommendation } from '@/types/stock'

function buildSentimentData(rec: FinnhubRecommendation) {
  const buys = rec.strongBuy + rec.buy
  const holds = rec.hold
  const sells = rec.sell + rec.strongSell
  return [
    { name: 'Buy', value: buys, color: '#10B981' },
    { name: 'Hold', value: holds, color: '#F59E0B' },
    { name: 'Sell', value: sells, color: '#F43F5E' },
  ].filter(d => d.value > 0)
}

function buildSentimentSummary(rec: FinnhubRecommendation): string {
  const total = rec.strongBuy + rec.buy + rec.hold + rec.sell + rec.strongSell
  const buys = rec.strongBuy + rec.buy
  const holds = rec.hold
  const sells = rec.sell + rec.strongSell
  return `Of ${total} analysts covering this stock, ${buys} say Buy, ${holds} say Hold, and ${sells} say Sell.`
}

export default function AnalystSentiment({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = use(stockDataPromise)

  if (!stockData.recommendations || stockData.recommendations.length === 0) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4 animate-fadeIn">
        <h2 className="text-sm font-medium text-neutral-700 mb-3">Analyst Sentiment</h2>
        <p className="text-sm text-neutral-400">No analyst data available.</p>
      </div>
    )
  }

  const rec = stockData.recommendations[0]
  const sentimentData = buildSentimentData(rec)
  const summaryText = buildSentimentSummary(rec)

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-medium text-neutral-700 mb-3">Analyst Sentiment</h2>
      <div className="flex flex-col items-center">
        <PieChart width={200} height={200}>
          <Pie
            data={sentimentData}
            dataKey="value"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={2}
            startAngle={90}
            endAngle={-270}
          >
            {sentimentData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value, name) => [`${value} analysts`, name as string]} />
        </PieChart>
        <div className="flex gap-4 mt-2">
          {sentimentData.map(d => (
            <div key={d.name} className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: d.color }} />
              <span className="text-xs text-neutral-600">{d.name}: {d.value}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-neutral-500 mt-3 text-center leading-relaxed max-w-[200px]">
          {summaryText}
        </p>
      </div>
    </div>
  )
}
