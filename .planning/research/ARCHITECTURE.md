# Architecture Research

**Domain:** AI-augmented financial data dashboard (Next.js App Router)
**Researched:** 2026-05-20
**Confidence:** HIGH — based on current Next.js 16.2.6 official docs and Anthropic SDK TypeScript docs

---

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                               │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────────────┐   │
│  │  SearchBar   │  │  HeroSection  │  │  AIAnalysisSection   │   │
│  │  (Client)    │  │  (Server)     │  │  (Client w/stream)   │   │
│  └──────┬───────┘  └───────┬───────┘  └──────────┬───────────┘   │
│         │                  │                     │               │
│  ┌──────┴───────────────────┴─────────────────────┴───────────┐   │
│  │               /dashboard/[ticker] page                      │   │
│  │               (Server Component, Suspense orchestrator)     │   │
│  └──────────────────────────────┬───────────────────────────── ┘   │
└─────────────────────────────────┼────────────────────────────────┘
                                  │ (client fetch on mount)
┌─────────────────────────────────┼────────────────────────────────┐
│                     API LAYER (Next.js Route Handlers)            │
│                                 │                                 │
│  ┌──────────────────────────────┴──────────────────────────────┐  │
│  │  POST /api/stock-data                                        │  │
│  │  Promise.all([quote, candles, profile, metrics, sentiment,   │  │
│  │               earnings, news]) → unified JSON response       │  │
│  └──────────────────────────────┬───────────────────────────── ┘  │
│                                 │                                  │
│  ┌──────────────────────────────┴──────────────────────────────┐  │
│  │  POST /api/ai-analysis                                       │  │
│  │  Accepts Finnhub JSON → calls Claude → streams text back     │  │
│  │  Response: ReadableStream (text/plain SSE-style chunks)      │  │
│  └──────────────────────────────┬───────────────────────────── ┘  │
└─────────────────────────────────┼────────────────────────────────┘
                                  │
┌─────────────────────────────────┼────────────────────────────────┐
│                     EXTERNAL SERVICES                              │
│                                 │                                  │
│  ┌───────────────────────┐      │     ┌────────────────────────┐  │
│  │  Finnhub API          │◄─────┘─────│  Anthropic Claude API  │  │
│  │  (7 endpoints, free   │            │  (claude-sonnet-4-6,   │  │
│  │   tier, 60 req/min)   │            │   streaming enabled)   │  │
│  └───────────────────────┘            └────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Implementation |
|-----------|----------------|----------------|
| `/dashboard/[ticker]/page.tsx` | Suspense orchestrator; validates ticker existence before streaming starts; passes data promises to children | Server Component; fires fast ticker-exists check before first `<Suspense>` boundary to allow real 404s |
| `HeroSection` | Company name, logo, price, change, market cap, exchange badge, timestamp | Server Component; awaits quote + profile from stock-data fetch |
| `PriceChart` | Historical candles, time range toggle (1W/1M/3M/6M/1Y), green/red gradient line | Client Component (`'use client'`); Recharts `LineChart`; receives pre-fetched candles |
| `MetricsGrid` | P/E, EPS, 52W high/low, beta, dividend, volume — each with plain-English tooltip | Server or Client Component; purely presentational from metrics payload |
| `AnalystSentiment` | Buy/hold/sell breakdown bar, plain-English summary | Client Component; Recharts `BarChart` |
| `EarningsSnapshot` | Last 4 quarters, expected vs actual EPS, beat/miss/met badges | Presentational; driven by earnings payload |
| `NewsFeed` | 5 headlines, source, date, AI summary, link | Presentational; driven by news payload |
| `AIAnalysisSection` | Bull case, bear case, synthesis verdict; streams from `/api/ai-analysis` | Client Component; fires `fetch()` after stock-data resolves; consumes `ReadableStream`; shows animated status messages during stream |
| `/api/stock-data` | Fires 7 Finnhub endpoints in parallel, shapes and returns unified JSON | Route Handler (POST); server-side only; Finnhub key never exposed |
| `/api/ai-analysis` | Receives Finnhub JSON, calls Claude with streaming, pipes stream to response | Route Handler (POST); returns `ReadableStream`; Anthropic key never exposed |
| `lib/finnhub.ts` | Typed wrappers for each Finnhub endpoint; error-tolerant (missing data returns null, not throw) | Pure fetch functions; used only inside `/api/stock-data` |
| `lib/anthropic.ts` | Claude client init, prompt builder | Used only inside `/api/ai-analysis`; builds structured prompt from Finnhub data |
| `types/stock.ts` | Shared TypeScript interfaces for Finnhub responses and unified payload | Imported by API routes and components |

---

## Recommended Project Structure

```
src/
├── app/
│   ├── page.tsx                    # Home: search/landing, redirects to /dashboard/[ticker]
│   ├── dashboard/
│   │   └── [ticker]/
│   │       ├── page.tsx            # Suspense orchestrator, server component
│   │       ├── loading.tsx         # Full-page skeleton (fallback of last resort)
│   │       └── error.tsx           # Error boundary for the route segment
│   └── api/
│       ├── stock-data/
│       │   └── route.ts            # POST — 7 Finnhub calls in parallel
│       └── ai-analysis/
│           └── route.ts            # POST — Claude streaming
│
├── components/
│   ├── dashboard/
│   │   ├── HeroSection.tsx         # Price + company header
│   │   ├── PriceChart.tsx          # Recharts line chart (Client)
│   │   ├── MetricsGrid.tsx         # Key metric cards
│   │   ├── AnalystSentiment.tsx    # Buy/hold/sell bar (Client)
│   │   ├── EarningsSnapshot.tsx    # Quarterly earnings table
│   │   ├── NewsFeed.tsx            # Headlines list
│   │   └── AIAnalysisSection.tsx   # Streaming AI output (Client)
│   └── ui/
│       ├── SkeletonCard.tsx        # Reusable loading skeleton
│       ├── ErrorCard.tsx           # Section-level error state
│       └── StatusMessage.tsx       # Animated "Analyzing…" messages
│
├── lib/
│   ├── finnhub.ts                  # Typed Finnhub fetch wrappers
│   ├── anthropic.ts                # Claude client + prompt builder
│   └── utils.ts                    # formatPrice, formatPercent, etc.
│
└── types/
    └── stock.ts                    # StockPayload, FinnhubQuote, etc.
```

### Structure Rationale

- **`app/api/` co-location:** Route handlers live inside `app/` per App Router convention. Never import from `components/` here — API routes are a pure server boundary.
- **`components/dashboard/`:** All dashboard-specific components grouped together; `ui/` holds reusable primitives only.
- **`lib/finnhub.ts` isolation:** All Finnhub logic centralized. If Finnhub rate limits or endpoints change, one file changes.
- **`types/stock.ts` as shared contract:** API routes write to this shape; components read from it. No type guessing across the boundary.

---

## Architectural Patterns

### Pattern 1: Two-Tier Sequential Fetch (Finnhub First, Claude Second)

**What:** The client fires `/api/stock-data` first. Only after that resolves successfully does the client fire `/api/ai-analysis`, passing the Finnhub payload as the request body. Claude never makes its own Finnhub calls.

**When to use:** Always — this is the core data flow of the project. Avoids Claude needing internet access (lower latency), keeps Claude focused on analysis rather than data gathering, and ensures the Finnhub data Claude analyzes exactly matches what the UI displays.

**Trade-offs:** Serial dependency adds latency (stock-data must complete before AI starts). Acceptable here — sub-5s total is the target, and the UI can be showing Finnhub data while Claude streams.

**Example:**
```typescript
// AIAnalysisSection.tsx (Client Component)
'use client'

useEffect(() => {
  if (!stockData) return  // wait for Finnhub data

  const fetchAnalysis = async () => {
    setStatus('Analyzing market data...')
    const res = await fetch('/api/ai-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stockData }),
    })
    // consume ReadableStream
    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      setAnalysisText(prev => prev + decoder.decode(value))
    }
    setStatus('complete')
  }

  fetchAnalysis()
}, [stockData])
```

### Pattern 2: Granular Suspense Boundaries for Independent Sections

**What:** Each dashboard section gets its own `<Suspense>` boundary with a matching skeleton fallback. Sections that share the same fetch (hero + chart) can be inside the same boundary. The AI section is a Client Component managing its own loading state — it does not use Suspense.

**When to use:** Whenever sections have independent data dependencies. Avoids the entire page blocking on the slowest fetch.

**Trade-offs:** More boundaries = more skeleton components to build. Worth it: users see hero/price data immediately, then chart, then metrics — rather than waiting for everything.

**Example:**
```typescript
// app/dashboard/[ticker]/page.tsx (Server Component)
export default async function DashboardPage({ params }) {
  const { ticker } = await params

  // Fast existence check BEFORE any Suspense boundary
  // This allows a real 404 response before streaming starts
  const isValid = await validateTicker(ticker.toUpperCase())
  if (!isValid) notFound()

  // Fire the stock data fetch — don't await it
  const stockDataPromise = fetchStockData(ticker.toUpperCase())

  return (
    <div className="dashboard">
      {/* Hero and chart share a boundary — both need quote data */}
      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection dataPromise={stockDataPromise} />
      </Suspense>

      <Suspense fallback={<ChartSkeleton />}>
        <PriceChart dataPromise={stockDataPromise} />
      </Suspense>

      {/* Metrics, sentiment, earnings, news — each independent */}
      <Suspense fallback={<MetricsSkeleton />}>
        <MetricsGrid dataPromise={stockDataPromise} />
      </Suspense>

      <Suspense fallback={<SentimentSkeleton />}>
        <AnalystSentiment dataPromise={stockDataPromise} />
      </Suspense>

      <Suspense fallback={<EarningsSkeleton />}>
        <EarningsSnapshot dataPromise={stockDataPromise} />
      </Suspense>

      <Suspense fallback={<NewsSkeleton />}>
        <NewsFeed dataPromise={stockDataPromise} />
      </Suspense>

      {/* AI section is Client Component — manages its own loading state */}
      {/* Receives stockData only after the client-side fetch resolves */}
      <AIAnalysisSection ticker={ticker} />
    </div>
  )
}
```

### Pattern 3: Claude Response as ReadableStream (Not Buffered JSON)

**What:** `/api/ai-analysis` returns a `ReadableStream` using the Anthropic SDK's raw async iterator. The client reads chunks progressively and appends them to component state, creating the typewriter effect. The response is NOT buffered into a complete JSON object before returning.

**When to use:** Any AI-generated text that should appear progressively. The "money shot" of this project is watching the bull/bear analysis appear word by word — buffering destroys that UX.

**Trade-offs:** Client must handle partial text (mid-stream it's not valid structured data). Use a sentinel pattern to mark section boundaries if you need to distinguish bull case from bear case in the stream. Alternatively, emit one structured JSON object at the end of the stream as a final chunk after all prose.

**Example:**
```typescript
// app/api/ai-analysis/route.ts
import Anthropic from '@anthropic-ai/sdk'

export async function POST(request: Request) {
  const { stockData } = await request.json()
  const client = new Anthropic()

  const stream = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    stream: true,
    messages: [{
      role: 'user',
      content: buildPrompt(stockData),
    }],
  })

  const readableStream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()
      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          controller.enqueue(encoder.encode(event.delta.text))
        }
      }
      controller.close()
    },
  })

  return new Response(readableStream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
```

### Pattern 4: Client-Side Loading State Machine for AI Section

**What:** `AIAnalysisSection` tracks a `status` value: `'idle' | 'fetching-stock' | 'analyzing' | 'streaming' | 'complete' | 'error'`. Animated status messages cycle through during `'analyzing'` and `'streaming'` phases to prevent the section from looking frozen.

**When to use:** Any section with a multi-second async operation where the user needs feedback. Especially important for the Claude call which may take 3-8 seconds before first token.

**Trade-offs:** A small amount of state management in a Client Component. Acceptable — this component owns its full lifecycle.

**Example status messages:**
```typescript
const STATUS_MESSAGES = {
  analyzing: [
    'Reading market data...',
    'Weighing bull case arguments...',
    'Considering risk factors...',
    'Synthesizing verdict...',
  ],
  streaming: 'Generating analysis...',
}
```

---

## Data Flow

### Full Request Flow: Ticker to Rendered Dashboard

```
User navigates to /dashboard/NVDA
        |
        v
page.tsx (Server Component)
  - await validateTicker('NVDA')     ← fast check, enables real 404
  - stockDataPromise = fetchStockData('NVDA')   ← starts, NOT awaited
  - Returns JSX with Suspense boundaries
        |
        v
Static shell streams immediately:
  - Page layout, nav, section skeletons
        |
        ↓ (parallel, in whatever order they resolve)
HeroSection resolves          PriceChart resolves         MetricsGrid resolves
  (streams into page)           (streams into page)         (streams into page)
        |
        v
Client hydration completes on resolved sections
        |
        v
AIAnalysisSection (Client Component) mounts
  - useEffect fires with stockData once it arrives
  - POST /api/stock-data (client fetch to get serialized payload)
        |
        v
/api/stock-data
  - Promise.all([7 Finnhub endpoints])
  - Returns unified StockPayload JSON
        |
        v
AIAnalysisSection receives stockData
  - Sets status = 'analyzing'
  - POST /api/ai-analysis with { stockData }
        |
        v
/api/ai-analysis
  - Builds prompt from stockData
  - Calls claude-sonnet-4-6 with stream: true
  - Pipes content_block_delta events → ReadableStream → Response
        |
        v
AIAnalysisSection reads stream chunks
  - Appends each decoded chunk to analysisText state
  - Component re-renders incrementally (typewriter effect)
  - Sets status = 'complete' when stream closes
```

### State Ownership

```
Server Components → read data, render HTML, no client state
Client Components:
  - PriceChart:         timeRange (string) — controls visible candle window
  - AIAnalysisSection:  status (enum), analysisText (string), error (string|null)
  - SearchBar:          inputValue (string)
No global state store needed — data flows down from page.tsx via props/promises
```

### Key Data Flows

1. **Stock data (Finnhub → UI):** Server fetches → props to Server Components → streamed HTML. No client fetch needed for the non-AI sections. NOTE: the AI section needs the data client-side to POST it to `/api/ai-analysis`, so it either receives it via serialized prop or re-fetches from `/api/stock-data` on mount.

2. **AI analysis (Claude → UI):** Client POST → Route Handler → Claude SDK stream → `ReadableStream` → `response.body.getReader()` → incremental state update → incremental render.

3. **Ticker validation:** Server Component checks existence before any Suspense boundary, enabling real HTTP 404 responses (not streamed soft-404s).

---

## Suggested Build Order

Build in this order — each step produces something visibly working and creates the foundation the next step needs.

| Step | What to Build | Why This Order |
|------|--------------|----------------|
| 1 | `types/stock.ts` — full TypeScript interfaces for Finnhub payloads and unified StockPayload | Everything else imports from here; define the contract first |
| 2 | `lib/finnhub.ts` — individual typed fetch wrappers for all 7 endpoints | Isolated, testable, no UI dependency |
| 3 | `/api/stock-data` route — Promise.all of all 7 Finnhub calls, returns StockPayload | Validates Finnhub integration; test with curl before touching UI |
| 4 | `/dashboard/[ticker]/page.tsx` skeleton + HeroSection | First visible UI from real data; validates the fetch pipeline end-to-end |
| 5 | PriceChart (Recharts candles + time range toggle) | Second-most visible section; validates Recharts setup |
| 6 | MetricsGrid, AnalystSentiment, EarningsSnapshot, NewsFeed | Purely presentational once StockPayload exists; build all at once |
| 7 | `lib/anthropic.ts` — Claude client + prompt builder | Isolate prompt logic; test prompt quality in Claude.ai first before wiring up |
| 8 | `/api/ai-analysis` — streaming Route Handler | Test with curl: `curl -N -X POST http://localhost:3000/api/ai-analysis -d '...'` |
| 9 | `AIAnalysisSection` — Client Component with stream reader | Final piece; entire Finnhub pipeline must be working first |
| 10 | Error states, skeletons, mobile responsive polish | Build after happy path is working |

---

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Personal tool (1-5 users) | Current architecture is correct — no changes needed |
| Demo/showcase (up to 500 req/day) | Add `export const revalidate = 60` to stock-data route to cache Finnhub responses for 60s per ticker — stays within free tier, reduces latency for repeated lookups |
| Public tool (1k+ users/day) | Finnhub free tier (60 req/min) becomes a hard limit; upgrade to paid plan or add Redis caching layer between stock-data route and Finnhub; Claude costs scale linearly |
| High traffic (10k+ users/day) | Introduce a cache layer (Redis or Vercel KV) for Finnhub payloads with 5-minute TTL; Claude API costs become meaningful at this scale |

### Scaling Priorities

1. **First bottleneck:** Finnhub free tier rate limit (60 req/min). A single power user repeatedly searching different tickers can hit this. Fix: add in-memory or Redis cache keyed by `ticker + endpoint + minute`.
2. **Second bottleneck:** Claude API latency and cost. Each analysis call is ~$0.01-0.05. Fix: cache analysis results by ticker + timestamp (stale after 30 min).

---

## Anti-Patterns

### Anti-Pattern 1: Awaiting Stock Data in the Page Server Component

**What people do:** `const stockData = await fetchStockData(ticker)` at the top of `page.tsx`, then pass `stockData` as a prop to all child components.

**Why it's wrong:** Blocks the entire page render until all 7 Finnhub calls complete. Nothing streams until every section's data is ready. The user stares at a blank page for 1-3 seconds.

**Do this instead:** Start the fetch without awaiting (`const stockDataPromise = fetchStockData(ticker)`), then pass the promise into `<Suspense>`-wrapped components. Each component resolves the promise independently when it renders.

### Anti-Pattern 2: Buffering the Claude Response Before Returning It

**What people do:** `const message = await anthropic.messages.create(...)` (no `stream: true`), then `return Response.json({ analysis: message.content })`.

**Why it's wrong:** The entire Claude response must complete before the first byte reaches the browser. For a 500-token response at ~50 tokens/sec, that's 10 seconds of blank AI section. Destroys the UX "money shot" of the progressive reveal.

**Do this instead:** Use `stream: true`, iterate over `content_block_delta` events, and pipe them into a `ReadableStream` response. The client sees the first words within 1-2 seconds.

### Anti-Pattern 3: Calling Finnhub from the AI Analysis Route

**What people do:** `/api/ai-analysis` takes a ticker, fetches Finnhub data itself, then calls Claude — treating it as an independent pipeline.

**Why it's wrong:** Doubles Finnhub API calls (once for display, once for analysis). The data Claude analyzes may differ from what the UI shows if called at a slightly different time. Adds latency.

**Do this instead:** `/api/ai-analysis` accepts the already-fetched `StockPayload` in the request body. The client fetches stock data once and passes it to both the UI and the AI route.

### Anti-Pattern 4: Exposing API Keys in Client Components

**What people do:** Call Finnhub or Anthropic APIs directly from a Client Component using keys stored in `NEXT_PUBLIC_` environment variables.

**Why it's wrong:** `NEXT_PUBLIC_` variables are embedded in the JavaScript bundle sent to every user's browser. API keys become public.

**Do this instead:** All external API calls go through Next.js Route Handlers (`app/api/`). Client Components call your own API routes, which call Finnhub/Anthropic server-side using keys from non-public environment variables.

### Anti-Pattern 5: Placing ticker Validation Inside a Suspense Boundary

**What people do:** Check if a ticker is valid inside a Server Component that's wrapped in `<Suspense>`, then call `notFound()` there.

**Why it's wrong:** Once any Suspense fallback renders, the HTTP response has already started streaming with `200 OK`. Calling `notFound()` mid-stream cannot change the status code to 404. The page returns a soft-404 (200 status with noindex meta) instead of a real 404.

**Do this instead:** Do the ticker existence check at the top of `page.tsx` before any `await` that could trigger a Suspense boundary. A fast `/api/stock-data?ticker=XXXX&validate=true` or just attempting the quote fetch before the Suspense boundary gives you a real `notFound()`.

---

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Finnhub API | Server-side fetch in `/api/stock-data` route; 7 calls via `Promise.all` | Free tier: 60 req/min. Key in `FINNHUB_API_KEY` env var. Handle nulls — some fields absent for small-cap stocks |
| Anthropic Claude API | Anthropic TypeScript SDK in `/api/ai-analysis` route; `messages.create({ stream: true })` | Key in `ANTHROPIC_API_KEY` env var. Model: `claude-sonnet-4-6`. Set `max_tokens: 1024` to cap response length and latency |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `page.tsx` → Server Components | Promise passed as prop; each component `use()`s or `await`s it | Next.js 15+ pattern: pass promise, don't await at top |
| Client Components → API Routes | `fetch()` POST with JSON body | All data fetching goes through Route Handlers, never direct to external APIs |
| `/api/stock-data` → `/api/ai-analysis` (via client) | `AIAnalysisSection` receives stockData, re-POSTs it to ai-analysis route | The client acts as the bridge between the two API routes |
| `lib/finnhub.ts` → `/api/stock-data` | Direct TypeScript function calls; no HTTP boundary | Stays server-side; never imported by Client Components |
| `lib/anthropic.ts` → `/api/ai-analysis` | Direct TypeScript function calls | Same constraint — server only |

---

## Sources

- Next.js 16.2.6 official docs — Streaming guide: https://nextjs.org/docs/app/guides/streaming (verified 2026-05-19)
- Next.js 16.2.6 official docs — loading.js reference: https://nextjs.org/docs/app/api-reference/file-conventions/loading (verified 2026-05-19)
- Next.js 16.2.6 official docs — Route Handler reference: https://nextjs.org/docs/app/api-reference/file-conventions/route (verified 2026-05-19)
- Anthropic TypeScript SDK — streaming helpers: https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md (HIGH confidence)
- Anthropic TypeScript SDK — streaming example: https://github.com/anthropics/anthropic-sdk-typescript/blob/main/examples/streaming.ts (HIGH confidence)

---

*Architecture research for: AI Stock Analysis Dashboard (Next.js App Router)*
*Researched: 2026-05-20*
