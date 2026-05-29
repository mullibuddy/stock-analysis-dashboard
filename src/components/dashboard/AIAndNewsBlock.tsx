'use client'

import { useState } from 'react'
import type { ReactNode } from 'react'
import type { StockPayload } from '@/types/stock'
import AIAnalysisSection from './AIAnalysisSection'
import NewsFeed from './NewsFeed'

export default function AIAndNewsBlock({
  stockData,
  stockDataPromise,
  analystAndEarningsRow,
}: {
  stockData: StockPayload
  stockDataPromise: Promise<StockPayload>
  analystAndEarningsRow: ReactNode
}) {
  const [summaries, setSummaries] = useState<string[]>([])

  return (
    <>
      {/* Rows 3-4: AI Bull/Bear + Verdict */}
      <AIAnalysisSection
        stockData={stockData}
        onComplete={setSummaries}
      />
      {/* Row 5: Analyst Sentiment | Earnings Snapshot (server-rendered, passed as children) */}
      {analystAndEarningsRow}
      {/* Row 6: News Feed — receives AI summaries after stream completes */}
      <NewsFeed
        stockDataPromise={stockDataPromise}
        summaries={summaries}
      />
    </>
  )
}
