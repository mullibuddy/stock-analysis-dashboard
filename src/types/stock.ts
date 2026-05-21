// types/stock.ts
// Source: Finnhub API docs + verified community sources
// MEDIUM confidence: dividendYieldIndicatedAnnual, epsBasicExclExtraItemsTTM — verify by
// console.log(metrics.metric) for AAPL on first successful API call and adjust if needed.
// The [key: string] index signature prevents TypeScript errors during field name discovery.

// --- Endpoint 1: /quote ---
export interface FinnhubQuote {
  c: number    // Current price
  d: number    // Change (absolute, dollars)
  dp: number   // Change (percent)
  h: number    // Day high
  l: number    // Day low
  o: number    // Day open
  pc: number   // Previous close
  t: number    // Timestamp (Unix seconds)
}

// --- Endpoint 2: /stock/profile2 ---
export interface FinnhubProfile {
  country: string
  currency: string
  exchange: string
  finnhubIndustry: string
  ipo: string
  logo: string          // URL to company logo
  marketCapitalization: number
  name: string          // Empty string for invalid ticker — this is how we detect invalid tickers
  phone: string
  shareOutstanding: number
  ticker: string
  weburl: string
}

// --- Endpoint 3: /stock/candle ---
export interface FinnhubCandles {
  c: number[]   // Close prices
  h: number[]   // High prices
  l: number[]   // Low prices
  o: number[]   // Open prices
  v: number[]   // Volume data
  t: number[]   // Timestamps (Unix seconds)
  s: 'ok' | 'no_data'  // Status — 'no_data' when range has no trading data; arrays absent in this case
}

// --- Endpoint 4: /stock/recommendation ---
export interface FinnhubRecommendation {
  buy: number
  hold: number
  period: string   // e.g. "2025-03-01"
  sell: number
  strongBuy: number
  strongSell: number
  symbol: string
}

// --- Endpoint 5: /company-news ---
export interface FinnhubNewsItem {
  category: string
  datetime: number   // Unix timestamp
  headline: string
  id: number
  image: string      // Thumbnail URL
  related: string
  source: string
  summary: string
  url: string
}

// --- Endpoint 6: /stock/metric (companyBasicFinancials) ---
// The response is { metric: Record<string, number | null>, series: object, symbol: string }
// MEDIUM confidence field names: dividendYieldIndicatedAnnual, epsBasicExclExtraItemsTTM
// Verify by logging Object.keys(metrics.metric) for AAPL on first successful call.
export interface FinnhubMetrics {
  metric: {
    '52WeekHigh': number | null
    '52WeekHighDate': string | null
    '52WeekLow': number | null
    '52WeekLowDate': string | null
    '10DayAverageTradingVolume': number | null
    '3MonthAverageTradingVolume': number | null
    beta: number | null
    dividendYieldIndicatedAnnual: number | null   // Dividend yield — NOT "dividendYield"
    epsBasicExclExtraItemsTTM: number | null       // EPS (TTM) — verify field name in Phase 1
    peTTM: number | null                           // P/E ratio (TTM)
    marketCapitalization: number | null
    [key: string]: number | string | null          // ~117 total fields; index signature for safety
  }
  metricType: string
  symbol: string
}

// --- Endpoint 7: /stock/earnings (companyEarnings) ---
export interface FinnhubEarningsItem {
  actual: number | null
  estimate: number | null
  period: string     // e.g. "2024-09-30"
  quarter: number
  surprise: number | null
  surprisePercent: number | null
  symbol: string
  year: number
}

// --- Unified payload returned by /api/stock-data ---
// Each endpoint field is null when that Finnhub call failed or returned no data.
// Phase 2 components import this type and render what's available — no defensive casting needed.
export interface StockPayload {
  ticker: string
  quote: FinnhubQuote | null
  profile: FinnhubProfile | null
  candles: FinnhubCandles | null
  recommendations: FinnhubRecommendation[] | null  // Array; use [0] for most recent month
  news: FinnhubNewsItem[] | null                   // Array; use first 5 items for news feed
  metrics: FinnhubMetrics | null
  earnings: FinnhubEarningsItem[] | null           // Array; use first 4 items for earnings snapshot
  fetchedAt: string      // ISO 8601 timestamp of fetch — used for "Last updated" display
  marketClosed: boolean  // true when quote.c === 0 (Finnhub returns zeros on market close, not errors)
  error?: string         // Set when ticker is invalid — all other fields are null when error is set
}

// --- AI analysis response shape ---
// Defined in Phase 1 so Phase 2 and Phase 3 have an immutable contract.
// Phase 3 /api/ai-analysis route produces this shape; Phase 2 AI section consumes it.
export interface AIAnalysis {
  bullCase: string[]       // Exactly 3 specific, punchy sentences — green styling in Phase 2
  bearCase: string[]       // Exactly 3 specific, punchy sentences — red styling in Phase 2
  verdict: string          // 1 paragraph synthesis
  newsSummaries: string[]  // One-sentence summary per news item (up to 5)
}
