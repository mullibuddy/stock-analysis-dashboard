# Phase 1: Foundation - Research

**Researched:** 2026-05-21
**Domain:** Next.js 14 App Router scaffolding, Finnhub API typed client, data route architecture, environment variable security
**Confidence:** HIGH (stack versions verified live; Finnhub field shapes from official docs and verified community sources; Next.js patterns from official docs)

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| SETUP-01 | Project scaffolded with Next.js 14 App Router, TypeScript, Tailwind CSS v3, and all required dependencies | Exact scaffold command and dependency install sequence documented in Standard Stack section |
| SETUP-02 | Environment variables configured for FINNHUB_API_KEY and ANTHROPIC_API_KEY (server-side only, never exposed to client) | `.env.local` structure, naming convention, and bundle-leak verification method documented in Code Examples |
| SETUP-03 | TypeScript types defined for all Finnhub API responses and AI analysis output | Complete StockPayload shape with all 7 endpoint interfaces documented in Architecture Patterns |
| SETUP-04 | Finnhub API client library built with typed functions for all 7 endpoints | Typed fetch wrapper pattern, null/zero guards, and `Promise.allSettled` shape documented in Code Examples |
| SETUP-05 | Anthropic API client configured with claude-sonnet-4-6 | AI route stub pattern with correct model ID documented in Code Examples |
| DATA-01 | `/api/stock-data` route fetches all 7 Finnhub endpoints in parallel via `Promise.allSettled` and returns a unified typed payload | Route handler pattern, `Promise.allSettled` wrapper, and unified response shape documented in Architecture Patterns and Code Examples |
| DATA-02 | Ticker validation occurs before any data fetch — invalid tickers return a structured error, not a crash | Ticker validation strategy (regex pre-check + profile name guard) documented in Architecture Patterns |
| DATA-03 | All Finnhub responses handle null/zero values gracefully | Null/zero guard patterns for each endpoint documented in Code Examples; market-close zero detection explained in Common Pitfalls |
| DATA-04 | API route uses `cache: 'no-store'` to ensure fresh data on every request | Explicit `cache: 'no-store'` pattern on every fetch call; Next.js dynamic route verification via build output documented |
| DATA-05 | `/api/ai-analysis` route accepts the Finnhub payload and returns a streaming Claude response | AI route stub shape documented; full streaming implementation deferred to Phase 3, stub contract established now |
</phase_requirements>

---

## Summary

Phase 1 establishes the complete server-side data pipeline that every subsequent phase depends on. The primary deliverable is a single API route (`/api/stock-data`) that fires all 7 Finnhub endpoints in parallel, handles partial failures gracefully, validates tickers before any async work, and returns a clean unified TypeScript payload. The secondary deliverable is a typed AI route stub (`/api/ai-analysis`) that Phase 3 can swap in without changing any callers.

The critical architectural decision for this phase is using `Promise.allSettled` (not `Promise.all`) everywhere in the Finnhub fetch layer. Finnhub returns HTTP 200 with null/zero values for market-closed and premium-gated fields — it never returns 4xx for these cases. Any single endpoint failure via `Promise.all` would cause a total dashboard failure; `allSettled` lets each section degrade independently.

Tailwind v3 scaffolding requires a deliberate two-step: use `create-next-app@14` (which scaffolds Tailwind v3.4.x, not v4), then verify the resulting `tailwind.config.js` exists — its presence is proof v3 was installed. If the project ends up with v4 (identifiable by absence of `tailwind.config.js` and presence of `@tailwindcss/postcss`), remove Tailwind and reinstall with `npm install -D tailwindcss@^3 postcss autoprefixer` per official Next.js v3 guide.

**Primary recommendation:** Build in strict order — types first (`types/stock.ts`), then library (`lib/finnhub.ts`), then route (`app/api/stock-data/route.ts`), then stub (`app/api/ai-analysis/route.ts`). Verify each layer with `curl` before proceeding to the next. TypeScript zero-error compilation is the gate for task completion.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 14.2.35 | Framework, App Router, API routes | Spec-mandated. Peerdeps require React 18 — do not upgrade to 15/16 in this phase |
| react | 18.3.1 | UI rendering | Required by Next.js 14. React 19 is NOT compatible with Next.js 14 peerdeps |
| typescript | latest (5.8+) | Type safety across all 7 Finnhub response shapes | Prevents bugs when mapping candle arrays, earnings objects, recommendation counts |
| tailwindcss | 3.4.19 | Utility CSS | Spec-mandated. v4 has breaking config changes — use v3 ONLY |
| @anthropic-ai/sdk | 0.97.1 | Claude API client | Official SDK; supports streaming; model `claude-sonnet-4-6` confirmed correct |
| finnhub | 2.0.14 | Finnhub market data client | Official JS SDK; typed methods for all 7 endpoints |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| recharts | 3.8.1 | SVG charts | Installed in Phase 1 scaffold; not used until Phase 2 |
| react-is | 18.3.1 | Recharts peer dep | Must match React version; install alongside recharts |
| clsx | 2.1.1 | Conditional className | Used in Phase 2+ components |
| tailwind-merge | 3.6.0 | Merge Tailwind classes | Used in Phase 2+ components |
| lucide-react | 1.16.0 | Icons | Used in Phase 2+ |
| date-fns | 4.2.1 | Date formatting for chart axes and timestamps | Used in Phase 2+ |
| zod | 4.4.3 | Runtime validation of Claude JSON response | Required by `@anthropic-ai/sdk` as peer dep; used in Phase 3 |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `finnhub` npm SDK | Raw `fetch` to Finnhub REST | Raw fetch is perfectly valid — the SDK is a thin wrapper. Either is fine; the SDK handles auth headers automatically |
| `@anthropic-ai/sdk` direct | Vercel AI SDK (`ai` + `@ai-sdk/anthropic`) | Use Vercel AI SDK only if you want `useChat` hooks. Direct SDK gives full streaming control at no extra complexity for this use case |
| `tailwindcss@^3` | `tailwindcss@^4` | v4 removes `tailwind.config.js`, changes PostCSS plugin. DO NOT use v4 for this project |

### Installation

```bash
# Step 1: Scaffold with create-next-app@14 (pins Tailwind v3)
npx create-next-app@14 stock-analysis-dashboard \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir=false \
  --import-alias "@/*"

cd stock-analysis-dashboard

# Step 2: Verify Tailwind v3 was scaffolded (v3 creates tailwind.config.js, v4 does not)
# If tailwind.config.js exists: good, v3 installed. If missing, run:
# npm install -D tailwindcss@^3 postcss autoprefixer && npx tailwindcss init -p

# Step 3: Core API + AI dependencies
npm install @anthropic-ai/sdk@0.97.1 finnhub@2.0.14 recharts@3.8.1 react-is@18.3.1

# Step 4: Supporting utilities (all needed by Phase 2+, install now to avoid mid-phase interruptions)
npm install clsx@2.1.1 tailwind-merge@3.6.0 lucide-react@1.16.0 date-fns@4.2.1 zod@4.4.3

# Step 5: Dev type definitions
npm install -D @types/node @types/react@18 @types/react-dom@18
```

**CRITICAL — Tailwind v3 check:** After scaffolding, run `ls tailwind.config.js`. If the file exists, Tailwind v3 was installed correctly. If missing, Tailwind v4 was installed and must be replaced.

---

## Architecture Patterns

### Recommended Project Structure

```
app/
├── page.tsx                    # Home: search/landing (Phase 2)
├── dashboard/
│   └── [ticker]/
│       └── page.tsx            # Dashboard page (Phase 2)
└── api/
    ├── stock-data/
    │   └── route.ts            # POST — 7 Finnhub calls in parallel (Phase 1)
    └── ai-analysis/
        └── route.ts            # POST — Claude streaming stub (Phase 1 stub, Phase 3 full)

lib/
├── finnhub.ts                  # Typed Finnhub fetch wrappers
├── anthropic.ts                # Claude client init (Phase 1 stub)
└── utils.ts                    # Shared formatters (formatPrice, formatPercent)

types/
└── stock.ts                    # All TypeScript interfaces for Finnhub + unified payload
```

### Pattern 1: Unified StockPayload Type Shape

**What:** A single TypeScript interface (`StockPayload`) that holds the results from all 7 Finnhub endpoints. Each field is nullable so partial results are valid — a failed endpoint returns `null` for that field, not a thrown exception.

**Why this matters:** Phase 2 components import `StockPayload` and render what's available. No defensive coding needed in UI code because nulls are typed explicitly.

**Complete type definitions** (write these in `types/stock.ts`):

```typescript
// Source: Finnhub API docs + verified community sources (finnhub-ts, robotwealth.com analysis)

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
  name: string          // Company name — empty string for invalid ticker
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
  s: 'ok' | 'no_data'  // Status — 'no_data' when range has no trading data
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
// Key metric object field names (verified from Finnhub docs + robotwealth.com sample output):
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
    epsBasicExclExtraItemsTTM: number | null       // EPS (TTM) — use this field
    peTTM: number | null                           // P/E ratio (TTM) — use this field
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
// Each field is null when the corresponding Finnhub endpoint failed or returned no data
export interface StockPayload {
  ticker: string
  quote: FinnhubQuote | null
  profile: FinnhubProfile | null
  candles: FinnhubCandles | null
  recommendations: FinnhubRecommendation[] | null  // Array; use [0] for most recent
  news: FinnhubNewsItem[] | null                   // Array of up to N items
  metrics: FinnhubMetrics | null
  earnings: FinnhubEarningsItem[] | null           // Array; use first 4 items
  fetchedAt: string   // ISO timestamp of fetch — used for "Last updated" display
  marketClosed: boolean  // true when quote.c === 0 and quote.t is stale
  error?: string      // Set when ticker is invalid; all other fields null
}

// --- AI analysis response shape (defined now so Phase 3 has a contract) ---
export interface AIAnalysis {
  bullCase: string[]       // 3 sentences
  bearCase: string[]       // 3 sentences
  verdict: string          // 1 paragraph synthesis
  newsSummaries: string[]  // One-sentence summary per news item
}
```

**MEDIUM confidence note on metric field names:** `dividendYieldIndicatedAnnual`, `epsBasicExclExtraItemsTTM`, and `peTTM` are the most commonly referenced exact keys in verified community sources. The Finnhub API docs page is not directly machine-readable. Verify these exact key names by logging `metrics.metric` for AAPL after the first successful API call in Phase 1 and adjusting the type if needed. The `[key: string]` index signature on the metric object provides a safety valve.

### Pattern 2: Ticker Validation — Two-Layer Approach

**What:** Ticker validation runs before any async Finnhub data fetch. Two layers are needed:

- **Layer 1 (sync, cheap):** Regex check — rejects clearly malformed strings before any network call
- **Layer 2 (async, authoritative):** Finnhub `companyProfile2` check — `profile.name` is empty string `""` for invalid tickers. This is the authoritative invalid-ticker signal because Finnhub does NOT return 4xx for unknown symbols; it returns 200 with an empty profile.

**Why regex alone is insufficient:** A regex only catches format errors (too long, special chars). A valid-format but non-existent ticker like `ZZZZ` passes the regex but returns an empty profile from Finnhub.

**Why profile.name alone is insufficient:** The profile fetch is async. Running it inline before `Promise.allSettled` adds one round-trip of latency (typically 200-400ms). The regex eliminates obviously invalid inputs before any network call.

**Implementation:**

```typescript
// lib/finnhub.ts
const TICKER_REGEX = /^[A-Z]{1,5}$/

export function isValidTickerFormat(ticker: string): boolean {
  return TICKER_REGEX.test(ticker.toUpperCase())
}

// In /api/stock-data/route.ts:
// Step 1: Regex check (sync, free)
const upper = ticker.toUpperCase()
if (!isValidTickerFormat(upper)) {
  return Response.json({ error: `"${ticker}" is not a valid ticker format` }, { status: 400 })
}

// Step 2: Profile check (async, authoritative)
const profileResult = await fetchProfile(upper)   // fast, single call
if (!profileResult || !profileResult.name) {
  return Response.json(
    { error: `Ticker "${upper}" not found. Try AAPL, TSLA, or NVDA.` },
    { status: 404 }
  )
}

// Step 3: Now fire all 7 endpoints in parallel
const results = await Promise.allSettled([...])
```

**Note:** The profile fetch in Step 2 is intentionally separate and awaited. The data returned is reused — `profileResult` becomes the `profile` field in `StockPayload`, so the fetch is not wasted.

### Pattern 3: Promise.allSettled Partial Failure Handling

**What:** All 7 Finnhub endpoints fire in parallel. Each settled result is mapped to either the typed data or `null`. The response always returns a valid `StockPayload` — never a thrown exception.

**Implementation pattern:**

```typescript
// app/api/stock-data/route.ts
import { NextRequest } from 'next/server'
import {
  fetchQuote, fetchCandles, fetchRecommendations,
  fetchNews, fetchMetrics, fetchEarnings
} from '@/lib/finnhub'
import type { StockPayload } from '@/types/stock'

export const dynamic = 'force-dynamic'   // Ensures Next.js never statically caches this route

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const ticker = searchParams.get('ticker')?.toUpperCase() ?? ''

  // Layer 1: Regex validation
  if (!ticker || !/^[A-Z]{1,5}$/.test(ticker)) {
    return Response.json({ error: `Invalid ticker format: "${ticker}"` }, { status: 400 })
  }

  // Layer 2: Profile check (authoritative existence check)
  const profile = await fetchProfile(ticker)
  if (!profile?.name) {
    return Response.json(
      { error: `Ticker "${ticker}" not found. Try AAPL, TSLA, or NVDA.` },
      { status: 404 }
    )
  }

  // Parallel fetch of remaining 6 endpoints
  const [quoteResult, candlesResult, recsResult, newsResult, metricsResult, earningsResult] =
    await Promise.allSettled([
      fetchQuote(ticker),
      fetchCandles(ticker),          // Fetches 1Y of daily candles
      fetchRecommendations(ticker),
      fetchNews(ticker),
      fetchMetrics(ticker),
      fetchEarnings(ticker),
    ])

  const extract = <T>(result: PromiseSettledResult<T>): T | null =>
    result.status === 'fulfilled' ? result.value : null

  const quote = extract(quoteResult)

  const payload: StockPayload = {
    ticker,
    quote,
    profile,   // Already fetched in validation step
    candles: extract(candlesResult),
    recommendations: extract(recsResult),
    news: extract(newsResult),
    metrics: extract(metricsResult),
    earnings: extract(earningsResult),
    fetchedAt: new Date().toISOString(),
    marketClosed: !quote || quote.c === 0,
  }

  return Response.json(payload, {
    headers: { 'Cache-Control': 'no-store' },
  })
}
```

**`export const dynamic = 'force-dynamic'`:** This is the App Router equivalent of `cache: 'no-store'` at the route level. It prevents Next.js from statically rendering the route at build time. Also add `cache: 'no-store'` to every individual `fetch()` call inside `lib/finnhub.ts` as a belt-and-suspenders measure.

### Pattern 4: Typed Finnhub Fetch Wrapper

**What:** Each of the 7 endpoints gets its own typed function in `lib/finnhub.ts`. Each function uses the raw Finnhub REST API via `fetch` (not the npm SDK) for readability and explicit control over `cache: 'no-store'`. Functions return `null` on any failure — they never throw.

```typescript
// lib/finnhub.ts
const BASE = 'https://finnhub.io/api/v1'
const KEY = process.env.FINNHUB_API_KEY   // Never add NEXT_PUBLIC_ prefix

function finnhubUrl(path: string, params: Record<string, string>): string {
  const query = new URLSearchParams({ ...params, token: KEY! })
  return `${BASE}${path}?${query}`
}

async function safeFetch<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    // Finnhub returns {"error": "..."} bodies with HTTP 200 on some failures
    if (data?.error) return null
    return data as T
  } catch {
    return null
  }
}

export async function fetchQuote(ticker: string): Promise<FinnhubQuote | null> {
  return safeFetch(finnhubUrl('/quote', { symbol: ticker }))
}

export async function fetchProfile(ticker: string): Promise<FinnhubProfile | null> {
  return safeFetch(finnhubUrl('/stock/profile2', { symbol: ticker }))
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
  // Finnhub returns { s: 'no_data' } (no arrays) when no candles exist
  if (!result || result.s === 'no_data') return null
  return result
}

export async function fetchRecommendations(ticker: string): Promise<FinnhubRecommendation[] | null> {
  return safeFetch(finnhubUrl('/stock/recommendation', { symbol: ticker }))
}

export async function fetchNews(ticker: string): Promise<FinnhubNewsItem[] | null> {
  const to = new Date().toISOString().slice(0, 10)
  const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return safeFetch(finnhubUrl('/company-news', { symbol: ticker, from, to }))
}

export async function fetchMetrics(ticker: string): Promise<FinnhubMetrics | null> {
  return safeFetch(finnhubUrl('/stock/metric', { symbol: ticker, metric: 'all' }))
}

export async function fetchEarnings(ticker: string): Promise<FinnhubEarningsItem[] | null> {
  return safeFetch(finnhubUrl('/stock/earnings', { symbol: ticker, limit: '4' }))
}
```

### Pattern 5: AI Route Stub

**What:** The `/api/ai-analysis` route is a stub in Phase 1. It validates the request shape, returns a hardcoded placeholder JSON response, and has the exact signature Phase 3 will replace. Callers built in Phase 2 never need to change.

**Why stub it now:** Phase 2 components need to wire the `fetch('/api/ai-analysis', ...)` call against a real endpoint URL. A stub returning a predictable payload lets Phase 2 build and test the AI section layout before Phase 3 wires in real Claude streaming.

```typescript
// app/api/ai-analysis/route.ts
// Phase 1 stub — Phase 3 replaces the body; the signature stays identical
import { NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { stockData } = body

  // Validate that a stockData payload was provided
  if (!stockData?.ticker) {
    return Response.json({ error: 'stockData with ticker is required' }, { status: 400 })
  }

  // Phase 1 stub: return a placeholder that matches the final AIAnalysis shape
  // Phase 3 replaces this block with real Claude streaming
  const placeholder = {
    bullCase: [
      'AI analysis not yet available — Phase 3 will wire Claude here.',
      'This placeholder confirms the route contract is correct.',
      'The response shape matches the final AIAnalysis interface.',
    ],
    bearCase: [
      'Stub response — no real analysis in Phase 1.',
      'Phase 3 will call Claude with the Finnhub payload.',
      'Bearer token and streaming headers added in Phase 3.',
    ],
    verdict: 'This is a Phase 1 stub. Real AI analysis arrives in Phase 3.',
    newsSummaries: (stockData.news ?? []).slice(0, 5).map(() => 'News summary placeholder.'),
  }

  return Response.json(placeholder)
}
```

### Anti-Patterns to Avoid

- **`Promise.all` for Finnhub fetches:** One failing endpoint kills the entire dashboard. Use `Promise.allSettled` from day one — retrofitting costs a full data layer rewrite.
- **Awaiting all data in the route before returning:** The route already aggregates all 7 calls. Return as soon as all settled — do not add artificial delays or extra processing before the response.
- **`NEXT_PUBLIC_FINNHUB_API_KEY` prefix:** Never add `NEXT_PUBLIC_` to API keys. This embeds the key in the client bundle. Server-only env vars have no prefix.
- **`export const dynamic = 'auto'` (default):** Next.js may statically optimize the route at build time and cache the first response forever. Use `'force-dynamic'` on both API routes.
- **Throwing in Finnhub fetch wrappers:** Every fetch wrapper must return `null` on failure, never throw. Throwing inside `Promise.allSettled` items still marks them as `rejected` — return null instead so the payload has a clean typed structure.
- **Skipping the profile validation step:** Finnhub returns HTTP 200 with `{ name: "" }` for unknown tickers. Checking `profile?.name` is the only reliable invalid-ticker signal.
- **Fetching candles without checking `s: 'no_data'`:** The candles endpoint returns `{ s: 'no_data' }` with no array fields when no data exists for the range. Accessing `result.c[0]` on this response throws `Cannot read property '0' of undefined`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTTP + auth headers for Finnhub | Custom request class | `fetch()` with `token` query param in URL | Finnhub uses query-param auth, not header auth — it is one line |
| Retry logic on API failures | Retry wrapper | Return `null` from `safeFetch` + `Promise.allSettled` | For a research tool, graceful degradation beats retry complexity |
| Response caching | In-memory cache | `export const dynamic = 'force-dynamic'` + `cache: 'no-store'` | This project is always-fresh; caching is a Phase 2+ optimization |
| Type validation of API responses | Custom type guard | TypeScript interfaces + Zod in Phase 3 | Phase 1 types are hand-written and sufficient; Zod for Claude JSON in Phase 3 |
| Claude streaming infrastructure | Custom SSE server | `ReadableStream` + Anthropic SDK `.stream()` | Anthropic SDK provides the async iterator; a `ReadableStream` wrapper is 10 lines |

**Key insight:** The Finnhub API is simple REST with query-param auth. There is no session management, no OAuth, no pagination for Phase 1 endpoints. Every endpoint is a single `fetch()` call. The complexity is entirely in handling null/zero values gracefully, not in the HTTP layer.

---

## Common Pitfalls

### Pitfall 1: Tailwind v4 Installed Instead of v3

**What goes wrong:** `create-next-app@latest` now defaults to Tailwind v4. Using `create-next-app@14` should produce v3, but this must be verified. Tailwind v4 removes `tailwind.config.js` and uses a CSS-based config — all v3 ecosystem examples and patterns break silently.

**Why it happens:** The version boundaries shifted; `create-next-app@14` scaffolded v3 as of testing but this behavior may drift.

**How to avoid:** After scaffolding, check for `tailwind.config.js` presence. If missing, remove Tailwind and manually install v3: `npm install -D tailwindcss@^3 postcss autoprefixer && npx tailwindcss init -p`.

**Warning signs:** No `tailwind.config.js` in project root after `create-next-app`.

### Pitfall 2: Finnhub Returns `{ s: 'no_data' }` for Candles

**What goes wrong:** The candles endpoint returns `{ s: 'no_data' }` with no array fields when no trading data exists for the requested range. Accessing `.c`, `.t`, `.o` etc. on this response throws immediately.

**Why it happens:** This is documented Finnhub behavior, but developers expect either an empty array or a 404. The object shape with no arrays is non-obvious.

**How to avoid:** Always check `result.s === 'no_data'` before accessing candle arrays. The `fetchCandles` wrapper above handles this.

**Warning signs:** `TypeError: Cannot read properties of undefined (reading '0')` when accessing candle data.

### Pitfall 3: Finnhub Returns HTTP 200 + `{"error":"..."}` Body for Rate Limits and Access Errors

**What goes wrong:** When the free tier rate limit is hit (60 req/min) or a premium endpoint is accessed, Finnhub returns HTTP 200 with a JSON body like `{"error": "You don't have access to this resource."}`. Code that only checks `response.ok` (which is true for 200) will parse this as successful data and crash when accessing typed fields.

**Why it happens:** Non-standard error handling — the HTTP status is always 200.

**How to avoid:** The `safeFetch` wrapper checks for a `data?.error` field before returning data. This is already handled in the pattern above.

**Warning signs:** TypeScript errors accessing fields on what should be valid data; metrics showing `undefined` for AAPL on a valid free-tier key.

### Pitfall 4: API Keys Leak Into the Client Bundle

**What goes wrong:** Adding `NEXT_PUBLIC_` prefix to `FINNHUB_API_KEY` or `ANTHROPIC_API_KEY` embeds the key in the compiled JavaScript bundle served to every user.

**Why it happens:** Developers add `NEXT_PUBLIC_` to "make it work" when a key is undefined at runtime, not realizing the error means the code is running client-side (which is wrong).

**How to avoid:** Keys have no prefix. Only reference them in Route Handlers (`app/api/`) and Server Components. Verify with `grep -r "FINNHUB_API_KEY" .next/static/` after `next build` — must return empty.

**Warning signs:** Environment variable referenced in a `"use client"` component; TypeScript shows the variable as `string | undefined` in a client file.

### Pitfall 5: Next.js Statically Caches the API Route

**What goes wrong:** Without `export const dynamic = 'force-dynamic'`, Next.js may determine the route is static at build time and cache the first response permanently. All users see the same stale stock data.

**Why it happens:** Next.js App Router aggressively optimizes for static output. API routes with no dynamic parameters can be treated as static.

**How to avoid:** Add `export const dynamic = 'force-dynamic'` to both route files. Verify by running `next build` and checking the output — the route should show `λ` (dynamic), not `○` (static).

**Warning signs:** Stock prices don't change on refresh; `next build` output shows `○` for the stock-data route.

### Pitfall 6: Finnhub Free Tier Candle History May Be Limited

**What goes wrong:** The additional_context notes that "Finnhub free tier may have limited 1Y candle history — test in Phase 1." The free tier gives 1 year of daily OHLC, but some community reports suggest the actual available history for some tickers may be shorter.

**How to avoid:** After setting up the data route, test `/api/stock-data?ticker=AAPL` and check the length of `candles.t` in the response. If fewer than ~250 data points (trading days), the 1Y request is being truncated. Log the actual range returned. Phase 2 chart logic should handle any array length gracefully, not assume exactly 365 points.

**Warning signs:** `candles.t.length` is unexpectedly low (< 100) for major tickers like AAPL.

---

## Code Examples

### `.env.local` Structure

```bash
# .env.local — never commit this file; already in .gitignore from create-next-app
FINNHUB_API_KEY=your_finnhub_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# DO NOT add NEXT_PUBLIC_ prefix — these must stay server-side only
```

**Verify no key leakage after `next build`:**

```bash
next build
grep -r "your_finnhub_api_key_here" .next/static/
# Must return NO output. Any output means the key leaked into the client bundle.
```

In practice, test with the actual key value or a known substring. The grep confirms the compiled static chunks do not contain the key string.

### Environment Variable Access Pattern

```typescript
// In lib/finnhub.ts (server-side only — never import in a "use client" file)
const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY
if (!FINNHUB_API_KEY) {
  throw new Error('FINNHUB_API_KEY environment variable is not set')
}

// In lib/anthropic.ts (server-side only)
import Anthropic from '@anthropic-ai/sdk'
// The SDK automatically reads process.env.ANTHROPIC_API_KEY if no apiKey option is passed
export const anthropic = new Anthropic()
// Or explicitly: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
```

### Null Guard Patterns for Phase 2

These patterns are defined in Phase 1 types but consumed in Phase 2 display components. Document them here so Phase 2 tasks can reference back:

```typescript
// Metric value display — never show $0.00 or NaN for financial data
export function formatMetric(value: number | null | undefined, format: 'currency' | 'percent' | 'number' = 'number'): string {
  if (value === null || value === undefined || !isFinite(value)) return '—'
  if (format === 'currency') return `$${value.toFixed(2)}`
  if (format === 'percent') return `${value.toFixed(2)}%`
  return value.toLocaleString()
}

// Market-closed detection
export function isMarketClosed(quote: FinnhubQuote | null): boolean {
  if (!quote) return true
  if (quote.c === 0) return true
  // If timestamp is more than 9 hours old (conservative — handles pre-market + weekends)
  const nineHoursAgo = Date.now() / 1000 - 9 * 60 * 60
  return quote.t < nineHoursAgo
}
```

### TypeScript Compilation Verification

```bash
# Run after completing each task in Phase 1 — zero errors is the gate
npx tsc --noEmit
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `Promise.all` for parallel fetches | `Promise.allSettled` for resilient parallel fetches | ES2020 (stable) | Partial failures degrade gracefully; no total dashboard failure |
| `create-next-app@latest --tailwind` for v3 | Must use `create-next-app@14` or manual v3 install | Next.js 15.2 (March 2025) | `@latest` now installs Tailwind v4 — must pin to v14 scaffold |
| Next.js `pages/api/` for route handlers | `app/api/[route]/route.ts` App Router convention | Next.js 13 (stable in 14) | All server-side logic in `app/api/`; `pages/` not used in this project |
| Anthropic SDK `messages.create()` (buffered) | `messages.stream()` + `ReadableStream` (streaming) | SDK 0.x (stable) | Progressive token delivery — used in Phase 3; stub in Phase 1 |

**Deprecated/outdated:**
- `claude-sonnet-4-20250514`: The original spec had this model ID — it is incorrect. Use `claude-sonnet-4-6`.
- `height="100%"` on Recharts `ResponsiveContainer`: Always use explicit pixel height like `height={300}`. Percentage heights produce 0px in Next.js production builds. (Phase 2 concern — noted here for awareness.)

---

## Open Questions

1. **Exact `dividendYieldIndicatedAnnual` field name in Finnhub metrics**
   - What we know: The metric object contains ~117 fields. Community sources confirm `beta`, `52WeekHigh`, `52WeekLow`, `peTTM`, and `10DayAverageTradingVolume` as exact field names. The dividend yield field name appears to be `dividendYieldIndicatedAnnual` based on robotwealth.com analysis.
   - What's unclear: The Finnhub docs page is not machine-readable; exact field names for dividend yield, EPS, and P/E could differ from expected.
   - Recommendation: In Phase 1 task 01-02, after wiring the metrics endpoint, `console.log(metrics.metric)` for AAPL and print all keys. Update the TypeScript interface to match reality. The `[key: string]` index signature prevents TypeScript errors during this discovery.

2. **Candle data depth on Finnhub free tier**
   - What we know: Free tier documentation states 1 year of daily data. Community issues report `{ s: 'no_data' }` unexpectedly.
   - What's unclear: Whether the 1Y depth is consistently available for all US equities, or only for major-cap stocks.
   - Recommendation: Test in task 01-02 with AAPL (should work), TSLA (should work), and a small-cap ticker. If depth is less than ~200 data points for large-caps, the Phase 2 chart time-range logic will need to handle shorter windows.

3. **`create-next-app@14` Tailwind version behavior**
   - What we know: As of Next.js 15.2 (March 2025), `create-next-app@latest` defaults to Tailwind v4. Using `@14` should still produce v3 since v14 predates v4 scaffolding support.
   - What's unclear: Whether any patch to the `14.x` channel updated the Tailwind scaffolding template.
   - Recommendation: Verify immediately after scaffold by checking for `tailwind.config.js`. If missing, use the manual v3 install command from the Standard Stack section.

---

## Validation Architecture

Phase 1 has no automated test suite — validation is manual curl + TypeScript compilation. The deliverables are server-side API routes, not React components, so there is no browser rendering to test in this phase. The validation plan below is thorough and fast (under 5 minutes total).

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None (manual curl + TypeScript compiler — no Jest/Vitest in Phase 1) |
| Config file | N/A |
| Quick run command | `npx tsc --noEmit` |
| Full suite command | `npx tsc --noEmit && npm run build` |

### Phase Requirements Validation Map

| Req ID | What to Verify | How to Verify | Pass Criteria |
|--------|---------------|---------------|---------------|
| SETUP-01 | Project scaffolded correctly | `ls tailwind.config.js && ls app/ && ls tsconfig.json` | All files exist; `package.json` shows `"next": "14.x"` |
| SETUP-02 | API keys server-side only | `next build && grep -r "FINNHUB" .next/static/` | Zero grep results after build |
| SETUP-03 | TypeScript types compile | `npx tsc --noEmit` | Zero TypeScript errors |
| SETUP-04 | Finnhub library returns data | `curl "http://localhost:3000/api/stock-data?ticker=AAPL"` | JSON response with `ticker: "AAPL"` and non-null `quote.c` |
| SETUP-05 | Anthropic client configured | AI route stub returns 200 | See DATA-05 check below |
| DATA-01 | All 7 endpoints fetched in parallel | Inspect response JSON from `/api/stock-data?ticker=AAPL` | Response contains non-null `quote`, `profile`, `candles`, `recommendations`, `news`, `metrics`, `earnings` |
| DATA-02 | Invalid ticker returns structured error | `curl "http://localhost:3000/api/stock-data?ticker=FAKEXXXX"` | Returns `{ error: "Ticker \"FAKEXXXX\" not found..." }` with status 404; no stack trace in response |
| DATA-03 | Null/zero handled gracefully | `curl` response for AAPL on a weekend | `marketClosed: true` when `quote.c === 0`; metric fields are `null` not `0` when absent |
| DATA-04 | No caching | `curl` twice 30 seconds apart during market hours | `fetchedAt` timestamps differ; `next build` shows route as `λ` not `○` |
| DATA-05 | AI stub returns correct shape | `curl -X POST http://localhost:3000/api/ai-analysis -H "Content-Type: application/json" -d '{"stockData":{"ticker":"AAPL"}}'` | Returns JSON with `bullCase` array, `bearCase` array, `verdict` string, `newsSummaries` array |

### Sampling Rate

- **Per task:** `npx tsc --noEmit` — must be zero errors before moving to next task
- **After task 01-03:** Full curl test suite above (5 checks, ~2 minutes)
- **Phase gate:** All 5 curl checks pass + `npm run build` completes with zero errors + `next build` output shows both API routes as `λ` (dynamic)

### Wave 0 Gaps

None — Phase 1 uses manual curl validation only. No test infrastructure needs to be created before implementation begins.

---

## Sources

### Primary (HIGH confidence)

- Next.js 16.2.6 official docs — Tailwind CSS v3 guide: https://nextjs.org/docs/app/guides/tailwind-v3-css (verified 2026-05-21)
- Next.js GitHub discussion on Tailwind v4 default: https://github.com/vercel/next.js/discussions/75320 (confirmed `create-next-app` defaulted to v4 as of Next.js 15.2)
- `STACK.md` in `.planning/research/` — all package versions verified live against npm registry 2026-05-20
- `ARCHITECTURE.md` in `.planning/research/` — Next.js App Router patterns from official docs
- `PITFALLS.md` in `.planning/research/` — Finnhub/Next.js/Recharts pitfalls documented

### Secondary (MEDIUM confidence)

- Finnhub candle endpoint `s: 'no_data'` behavior: https://github.com/finnhubio/Finnhub-API/issues/420 (community issue, verified behavior)
- Finnhub recommendation trends fields (buy/hold/sell/strongBuy/strongSell/period): https://finnhub.io/docs/api/recommendation-trends (official docs page, content partially accessible)
- Finnhub news endpoint fields (headline/source/url/summary/datetime/image): community sources + official docs page
- Finnhub basicFinancials metric field names (52WeekHigh, beta, peTTM, 10DayAverageTradingVolume): https://robotwealth.com/finnhub-api/ (sample output from live API call)

### Tertiary (LOW confidence — verify in Phase 1)

- `dividendYieldIndicatedAnnual` as exact field name for dividend yield in metrics object: derived from robotwealth.com sample and common Finnhub community usage — verify by logging `metrics.metric` keys in Phase 1 task 01-02
- `epsBasicExclExtraItemsTTM` as EPS (TTM) field: derived from Finnhub naming conventions — verify same way

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified live against npm registry 2026-05-20
- Architecture patterns: HIGH — based on existing `.planning/research/ARCHITECTURE.md` which used official Next.js docs
- Finnhub field shapes: MEDIUM — quote/candles/recommendations/news shapes verified from multiple sources; metric object field names for dividend yield and EPS are LOW and must be verified in Phase 1
- Pitfalls: HIGH for structural pitfalls (Promise.allSettled, cache, Tailwind v3); MEDIUM for Finnhub free tier behavior

**Research date:** 2026-05-21
**Valid until:** 2026-06-21 (stable stack — versions pinned; Finnhub API behavior could change on free tier)
