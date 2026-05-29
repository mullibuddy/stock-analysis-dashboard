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

// Content-shaped skeleton loaders
function HeroSkeleton() {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 h-24 animate-pulse">
      <div className="flex items-center gap-3 h-full">
        <div className="w-10 h-10 rounded bg-neutral-200" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-neutral-200 rounded w-48" />
          <div className="h-3 bg-neutral-100 rounded w-32" />
        </div>
        <div className="space-y-2 text-right">
          <div className="h-8 bg-neutral-200 rounded w-24 ml-auto" />
          <div className="h-3 bg-neutral-100 rounded w-16 ml-auto" />
        </div>
      </div>
    </div>
  )
}

function ChartSkeleton() {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 h-80 animate-pulse">
      <div className="h-3 bg-neutral-200 rounded w-24 mb-4" />
      <div className="relative h-2 rounded-full bg-neutral-200 my-8 mx-4" />
      <div className="flex justify-between mt-10 mx-4">
        <div className="h-3 bg-neutral-100 rounded w-20" />
        <div className="h-3 bg-neutral-200 rounded w-16" />
        <div className="h-3 bg-neutral-100 rounded w-20" />
      </div>
    </div>
  )
}

function MetricsSkeleton() {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 h-80 animate-pulse">
      <div className="h-3 bg-neutral-200 rounded w-24 mb-4" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-14 bg-neutral-100 rounded" />
        ))}
      </div>
    </div>
  )
}

function BlockSkeleton({ height = 'h-48' }: { height?: string }) {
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

  // If invalid ticker, suppress AI+Analyst+Earnings+News rows entirely
  if (stockData.error) return null

  // UX-04: AIAnalysisSection handles its own error state with retry button.
  // The data sections (HeroSection, MetricsGrid, etc.) are always visible
  // regardless of AI analysis state — they are separate Suspense boundaries.

  // Row 5: Analyst + Earnings — server components rendered here, passed as ReactNode
  const analystAndEarningsRow = (
    <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-6">
      <Suspense fallback={<BlockSkeleton height="h-64" />}>
        <AnalystSentiment stockDataPromise={stockDataPromise} />
      </Suspense>
      <Suspense fallback={<BlockSkeleton height="h-64" />}>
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
      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection stockDataPromise={stockDataPromise} />
      </Suspense>

      {/* Row 2: Chart (60%) | Metrics (40%) */}
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6 items-start">
        <Suspense fallback={<ChartSkeleton />}>
          <PriceChart stockDataPromise={stockDataPromise} />
        </Suspense>
        <Suspense fallback={<MetricsSkeleton />}>
          <MetricsGrid stockDataPromise={stockDataPromise} />
        </Suspense>
      </div>

      {/* Rows 3-6: AI Analysis → Analyst+Earnings → News Feed
          AIAndNewsWrapper awaits stockData on the server, then renders the client
          AIAndNewsBlock which holds summaries state and places all three sections
          in the correct order per DASH-03 spec. */}
      <Suspense fallback={<BlockSkeleton height="h-96" />}>
        <AIAndNewsWrapper stockDataPromise={stockDataPromise} />
      </Suspense>
    </main>
  )
}
