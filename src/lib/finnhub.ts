// lib/finnhub.ts
import type {
  FinnhubQuote,
  FinnhubProfile,
  FinnhubCandles,
  FinnhubRecommendation,
  FinnhubNewsItem,
  FinnhubMetrics,
  FinnhubEarningsItem,
} from '@/types/stock'

const BASE = 'https://finnhub.io/api/v1'
const KEY = process.env.FINNHUB_API_KEY

if (!KEY) {
  throw new Error('FINNHUB_API_KEY environment variable is not set')
}

const TICKER_REGEX = /^[A-Z]{1,5}$/

export function isValidTickerFormat(ticker: string): boolean {
  return TICKER_REGEX.test(ticker)
}

function finnhubUrl(path: string, params: Record<string, string>): string {
  const query = new URLSearchParams({ ...params, token: KEY! })
  return `${BASE}${path}?${query}`
}

async function safeFetch<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    if (data?.error) return null
    return data as T
  } catch {
    return null
  }
}

export async function fetchQuote(ticker: string): Promise<FinnhubQuote | null> {
  return safeFetch<FinnhubQuote>(finnhubUrl('/quote', { symbol: ticker }))
}

export async function fetchProfile(ticker: string): Promise<FinnhubProfile | null> {
  return safeFetch<FinnhubProfile>(finnhubUrl('/stock/profile2', { symbol: ticker }))
}

export async function fetchCandles(
  ticker: string,
  from?: number,
  to?: number
): Promise<FinnhubCandles | null> {
  const now = to ?? Math.floor(Date.now() / 1000)
  const oneYearAgo = from ?? now - 365 * 24 * 60 * 60
  const result = await safeFetch<FinnhubCandles>(
    finnhubUrl('/stock/candle', {
      symbol: ticker,
      resolution: 'D',
      from: String(oneYearAgo),
      to: String(now),
    })
  )
  // Guard: Finnhub returns { s: 'no_data' } with no array fields when no data exists for the range.
  // Accessing result.c[0] on this shape throws "Cannot read property '0' of undefined".
  if (!result || result.s === 'no_data') return null
  return result
}

export async function fetchRecommendations(ticker: string): Promise<FinnhubRecommendation[] | null> {
  return safeFetch<FinnhubRecommendation[]>(finnhubUrl('/stock/recommendation', { symbol: ticker }))
}

export async function fetchNews(ticker: string): Promise<FinnhubNewsItem[] | null> {
  const toDate = new Date().toISOString().slice(0, 10)
  const fromDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return safeFetch<FinnhubNewsItem[]>(
    finnhubUrl('/company-news', { symbol: ticker, from: fromDate, to: toDate })
  )
}

export async function fetchMetrics(ticker: string): Promise<FinnhubMetrics | null> {
  return safeFetch<FinnhubMetrics>(finnhubUrl('/stock/metric', { symbol: ticker, metric: 'all' }))
}

export async function fetchEarnings(ticker: string): Promise<FinnhubEarningsItem[] | null> {
  return safeFetch<FinnhubEarningsItem[]>(finnhubUrl('/stock/earnings', { symbol: ticker, limit: '4' }))
}
