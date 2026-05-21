// app/api/stock-data/route.ts
import { NextRequest } from 'next/server'
import {
  isValidTickerFormat,
  fetchProfile,
  fetchQuote,
  fetchCandles,
  fetchRecommendations,
  fetchNews,
  fetchMetrics,
  fetchEarnings,
} from '@/lib/finnhub'
import type { StockPayload } from '@/types/stock'

// force-dynamic prevents Next.js from statically caching this route at build time.
// Without this, next build may treat the route as static and serve stale stock data forever.
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const rawTicker = searchParams.get('ticker') ?? ''
  const ticker = rawTicker.toUpperCase().trim()

  // Layer 1: Regex validation (sync, cheap — reject obviously malformed strings first)
  if (!ticker || !isValidTickerFormat(ticker)) {
    return Response.json(
      { error: `"${rawTicker}" is not a valid ticker format. Tickers are 1-5 uppercase letters (e.g., AAPL).` },
      { status: 400 }
    )
  }

  // Layer 2: Profile fetch (async, authoritative existence check)
  // Finnhub returns HTTP 200 with { name: "" } for unknown tickers — NOT a 404.
  // profile.name being empty string is the only reliable invalid-ticker signal.
  const profile = await fetchProfile(ticker)
  if (!profile?.name) {
    return Response.json(
      { error: `Ticker "${ticker}" not found. Try a symbol like AAPL, TSLA, or NVDA.` },
      { status: 404 }
    )
  }

  // Parallel fetch of remaining 6 endpoints.
  // Promise.allSettled (not Promise.all) — one failed endpoint produces null, not a total failure.
  const [quoteResult, candlesResult, recsResult, newsResult, metricsResult, earningsResult] =
    await Promise.allSettled([
      fetchQuote(ticker),
      fetchCandles(ticker),
      fetchRecommendations(ticker),
      fetchNews(ticker),
      fetchMetrics(ticker),
      fetchEarnings(ticker),
    ])

  // Extract value from PromiseSettledResult — null for rejected, value for fulfilled
  function extract<T>(result: PromiseSettledResult<T | null>): T | null {
    return result.status === 'fulfilled' ? result.value : null
  }

  const quote = extract(quoteResult)

  const payload: StockPayload = {
    ticker,
    quote,
    profile,  // Already fetched in the validation step — do not fetch again
    candles: extract(candlesResult),
    recommendations: extract(recsResult),
    news: extract(newsResult),
    metrics: extract(metricsResult),
    earnings: extract(earningsResult),
    fetchedAt: new Date().toISOString(),
    // marketClosed: Finnhub returns zeros (not errors) when market is closed.
    // quote.c === 0 is the canonical closed-market signal.
    marketClosed: !quote || quote.c === 0,
  }

  return Response.json(payload, {
    headers: { 'Cache-Control': 'no-store' },
  })
}
