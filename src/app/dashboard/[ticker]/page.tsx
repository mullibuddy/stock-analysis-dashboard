import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import {
  isValidTickerFormat,
  fetchQuote,
  fetchProfile,
  fetchCandles,
  fetchRecommendations,
  fetchNews,
  fetchMetrics,
  fetchEarnings,
} from '@/lib/finnhub'
import type { StockPayload } from '@/types/stock'
import HeroSection from '@/components/dashboard/HeroSection'
import PriceChart from '@/components/dashboard/PriceChart'
import MetricsGrid from '@/components/dashboard/MetricsGrid'
import AnalystSentiment from '@/components/dashboard/AnalystSentiment'
import EarningsSnapshot from '@/components/dashboard/EarningsSnapshot'
import AIAndNewsBlock from '@/components/dashboard/AIAndNewsBlock'

function buildStockPayload(ticker: string): Promise<StockPayload> {
  return Promise.all([
    fetchQuote(ticker),
    fetchProfile(ticker),
    fetchCandles(ticker),
    fetchRecommendations(ticker),
    fetchNews(ticker),
    fetchMetrics(ticker),
    fetchEarnings(ticker),
  ]).then(([quote, profile, candles, recommendations, news, metrics, earnings]) => {
    const isInvalid = !profile || profile.name === ''
    if (isInvalid) {
      return {
        ticker,
        quote: null,
        profile: null,
        candles: null,
        recommendations: null,
        news: null,
        metrics: null,
        earnings: null,
        fetchedAt: new Date().toISOString(),
        marketClosed: true,
        error: `No data found for ticker ${ticker}`,
      } satisfies StockPayload
    }
    return {
      ticker,
      quote,
      profile,
      candles,
      recommendations,
      news,
      metrics,
      earnings,
      fetchedAt: new Date().toISOString(),
      marketClosed: !quote || quote.c === 0,
    } satisfies StockPayload
  })
}

// Skeleton fallbacks (inline — replaced by real skeletons in Phase 4)
function SectionSkeleton({ height = 'h-32' }: { height?: string }) {
  return <div className={`${height} rounded-lg bg-neutral-100 animate-pulse`} />
}

// Server wrapper: awaits stockDataPromise then renders client AIAndNewsBlock.
// Passes the analyst+earnings row as a prop so the client component can place it
// in the correct position (between AI rows and news feed) without breaking server
// component isolation.
async function AIAndNewsWrapper({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise

  // Row 5: Analyst + Earnings — server components rendered here, passed as ReactNode
  const analystAndEarningsRow = (
    <div className="grid grid-cols-[2fr_3fr] gap-6">
      <Suspense fallback={<SectionSkeleton height="h-64" />}>
        <AnalystSentiment stockDataPromise={stockDataPromise} />
      </Suspense>
      <Suspense fallback={<SectionSkeleton height="h-64" />}>
        <EarningsSnapshot stockDataPromise={stockDataPromise} />
      </Suspense>
    </div>
  )

  return (
    <AIAndNewsBlock
      stockData={stockData}
      stockDataPromise={stockDataPromise}
      analystAndEarningsRow={analystAndEarningsRow}
    />
  )
}

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ ticker: string }>
}) {
  const { ticker } = await params
  const normalizedTicker = ticker.toUpperCase()

  // MUST happen before any Suspense boundary — ensures real 404 HTTP status
  if (!isValidTickerFormat(normalizedTicker)) {
    notFound()
  }

  // Start the fetch WITHOUT await — promise is passed to Suspense children
  const stockDataPromise = buildStockPayload(normalizedTicker)

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Row 1: Hero — full width */}
      <Suspense fallback={<SectionSkeleton height="h-24" />}>
        <HeroSection stockDataPromise={stockDataPromise} />
      </Suspense>

      {/* Row 2: Chart (60%) | Metrics (40%) */}
      <div className="grid grid-cols-[3fr_2fr] gap-6">
        <Suspense fallback={<SectionSkeleton height="h-80" />}>
          <PriceChart stockDataPromise={stockDataPromise} />
        </Suspense>
        <Suspense fallback={<SectionSkeleton height="h-80" />}>
          <MetricsGrid stockDataPromise={stockDataPromise} />
        </Suspense>
      </div>

      {/* Rows 3-6: AI Analysis → Analyst+Earnings → News Feed
          AIAndNewsWrapper awaits stockData on the server, then renders the client
          AIAndNewsBlock which holds summaries state and places all three sections
          in the correct order per DASH-03 spec. */}
      <Suspense fallback={<SectionSkeleton height="h-96" />}>
        <AIAndNewsWrapper stockDataPromise={stockDataPromise} />
      </Suspense>
    </main>
  )
}
