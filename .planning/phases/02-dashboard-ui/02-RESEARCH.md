# Phase 2: Dashboard UI — Research

**Researched:** 2026-05-21
**Domain:** Next.js 14 App Router UI, Recharts 3, Tailwind CSS v3 layout, Finnhub StockPayload consumption
**Confidence:** HIGH — core findings verified against official Next.js docs (v16.2.6 current), React docs, and existing Phase 1 codebase

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DASH-01 | Landing page `/` renders ticker input form that navigates to `/dashboard/[ticker]` | Next.js App Router `page.tsx` with `<form>` + `useRouter` or server action redirect |
| DASH-02 | `/dashboard/[ticker]` validates ticker, renders full dashboard layout | Route level; use existing `isValidTickerFormat` + profile name check; `notFound()` before first Suspense |
| DASH-03 | Desktop layout: Hero (full width), Chart (60%) + Metrics (40%), etc. | Tailwind `grid-cols-[3fr_2fr]` or `grid-cols-5` pattern — see Layout section |
| DASH-04 | Finnhub data fetched as promise (not awaited) at page level, passed to Suspense-wrapped children | Confirmed: Next.js docs show exact pattern; child Server Components `await` or Client Components use `use()` hook |
| HERO-01 | Company logo, name, ticker, exchange badge, timestamp | `profile.logo`, `profile.name`, `profile.ticker`, `profile.exchange`, `payload.fetchedAt` from StockPayload |
| HERO-02 | Current price large and prominent with tabular figures | `quote.c` from StockPayload; use `font-variant-numeric: tabular-nums` via Tailwind `tabular-nums` class |
| HERO-03 | Day change in dollars and percent — green/red conditional | `quote.d` (dollars), `quote.dp` (percent); `clsx` for color classes |
| HERO-04 | Market cap in hero bar | `profile.marketCapitalization` (in millions); needs M/B formatting |
| CHART-01 | Recharts line chart with fixed pixel height | `height={300}` on AreaChart — NEVER `height="100%"` |
| CHART-02 | Default 1M view | Slice candle data to last ~22 trading days; or show placeholder if `candles === null` |
| CHART-03 | Time range toggle 1W/1M/3M/6M/1Y | Client state `timeRange`; since candles are null on free tier, toggle renders but chart shows placeholder |
| CHART-04 | Line green if price above period open, red if below | `candles.c[0]` vs `candles.c[last]` comparison; pass `isPositive: boolean` prop |
| CHART-05 | Gradient fill under chart line | `<defs><linearGradient>` inside AreaChart; `Area fill="url(#gradientId)"` |
| CHART-06 | Hover tooltip shows date and price | Recharts `<Tooltip content={<CustomTooltip />}>` |
| CHART-07 | 52W high/low reference lines | `<ReferenceLine y={metrics.metric['52WeekHigh']} />` from StockPayload metrics |
| CHART-08 | All Recharts files have `"use client"` | Required — Recharts uses browser SVG APIs, cannot run in Server Components |
| METR-01 | 8 metric cards: P/E, EPS, 52W High/Low, Beta, Dividend Yield, Day/Avg Volume | Fields: `metrics.metric.peTTM`, `epsBasicExclExtraItemsTTM`, `52WeekHigh`, `52WeekLow`, `beta`, `dividendYieldIndicatedAnnual`, `quote.v` (day vol — if present), `10DayAverageTradingVolume` |
| METR-02 | Each card has plain-English explanation | Static copy; computed `formatMetric` value interpolated into template string |
| METR-03 | Null values show as "—" | `formatMetric(value)` from `src/lib/utils.ts` — already built |
| SENT-01 | Analyst sentiment chart (donut or bar) using Recharts | `recommendations[0]` from StockPayload; PieChart with innerRadius for donut |
| SENT-02 | Color coded: green Buy, yellow Hold, red Sell | Recharts `Cell` with `fill` per slice; strongBuy+buy = green, hold = yellow, sell+strongSell = red |
| SENT-03 | Plain-English summary sentence | Derived from `recommendations[0]` counts |
| SENT-04 | Most recent month only | `recommendations[0]` — Finnhub sorts newest first |
| EARN-01 | Last 4 quarters: quarter label, expected EPS, actual EPS | `earnings` array (up to 4 items); `period`, `estimate`, `actual` fields |
| EARN-02 | Beat/Miss/Met badges | Compare `actual` vs `estimate`; threshold: beat if actual > estimate * 1.01, miss if < estimate * 0.99 |
| EARN-03 | "Earnings in X days" badge if within 30 days | Derive from `earnings[0].period` date — if future date within 30 days. NOTE: free-tier `/stock/earnings` returns historical data; period may be past dates only. See Pitfalls. |
| EARN-04 | Hide gracefully if no earnings data | `if (!earnings || earnings.length === 0) return null` |
| NEWS-01 | 5 most recent news items | `news.slice(0, 5)` from StockPayload |
| NEWS-02 | Headline (2 lines), source, date, AI summary placeholder | `item.headline`, `item.source`, `item.datetime`, placeholder text for Phase 2 |
| NEWS-03 | Links open in new tab | `<a href={item.url} target="_blank" rel="noopener noreferrer">` |
| NEWS-04 | Fewer than 5 articles degrades gracefully | `news?.slice(0, 5) ?? []` then show "No recent news" if empty |
| NEWS-05 | Summaries from AI call (not separate call) | Phase 2 shows placeholder; Phase 3 replaces with `aiAnalysis.newsSummaries[i]` |
</phase_requirements>

---

## Summary

Phase 2 builds the entire visual layer of the dashboard on top of the Phase 1 data contract. The `StockPayload` shape in `src/types/stock.ts` is fully defined and immutable — Phase 2 consumes it, never re-fetches or redefines it. The critical architectural pattern is: the dashboard page starts a single fetch promise, passes it (un-awaited) to multiple Suspense-wrapped children, and each child resolves it independently. This enables streaming — hero and metrics appear as soon as the one stock-data fetch completes, with no per-section waterfall.

The single largest constraint is the Finnhub free-tier candle restriction: `candles` is always `null`. The price chart section MUST render a "Chart unavailable on free plan" placeholder instead of a crash or empty div. All other chart sections (analyst sentiment as PieChart/donut, earnings as a table) are unaffected — they use `recommendations` and `earnings` which ARE available on the free tier. Every Recharts component file must start with `"use client"` and use fixed pixel heights.

The recommended data-passing pattern for this stack (React 18 + Next.js 14 with canary React) is: Server Component page creates the promise, passes it as a prop; Server Component children `await` the prop directly; Client Component children (Recharts charts) use `React.use()` to unwrap the promise. Both patterns are confirmed working in Next.js 14 App Router.

**Primary recommendation:** Build in plan order — shell and routing first, then hero, then each chart/data section. Each plan produces a visually verifiable result before the next begins.

---

## Standard Stack

All packages are already installed from Phase 1. No new dependencies are needed for Phase 2.

### Core (already installed)
| Library | Version | Purpose | Phase 2 Use |
|---------|---------|---------|-------------|
| Next.js | 14.2.35 | Routing, Server/Client Components, Suspense | App Router pages, dynamic `[ticker]` route |
| React | 18.3.1 (+ canary) | UI, `use()` hook, Suspense | `use()` to unwrap promise in Client Components |
| Tailwind CSS | 3.4.19 | Layout and styling | Grid layout, color classes, responsive |
| Recharts | 3.8.1 | Charts | AreaChart (price), PieChart (sentiment) |
| clsx | 2.1.1 | Conditional class names | Green/red price change, beat/miss badges |
| tailwind-merge | 3.6.0 | Safe Tailwind class merging | Component variant composition |
| lucide-react | 1.16.0 | Icons | External link icon on news cards, trend arrows |
| date-fns | 4.2.1 | Date formatting | Chart x-axis, news timestamps, earnings labels |

### No New Installations Required
```bash
# All Phase 2 dependencies are already in package.json from Phase 1 scaffold.
# Verify: npm list recharts clsx date-fns lucide-react
```

---

## Architecture Patterns

### Recommended File Structure for Phase 2

```
src/
├── app/
│   ├── page.tsx                      # REPLACE default scaffold — ticker input form
│   └── dashboard/
│       └── [ticker]/
│           ├── page.tsx              # CREATE — Suspense orchestrator (Server Component)
│           └── loading.tsx           # CREATE — full-page skeleton fallback
│
├── components/
│   └── dashboard/                    # CREATE directory
│       ├── HeroSection.tsx           # Server Component — awaits promise, renders header
│       ├── PriceChart.tsx            # "use client" — AreaChart with candle-null guard
│       ├── MetricsGrid.tsx           # Server Component — 8 metric cards
│       ├── AnalystSentiment.tsx      # "use client" — PieChart donut
│       ├── EarningsSnapshot.tsx      # Server Component — earnings table
│       └── NewsFeed.tsx              # Server Component — news list
```

### Pattern 1: Promise Passing (DASH-04)

**Confirmed pattern from official Next.js 16.2.6 docs** (backward compatible with Next.js 14):

The page creates the promise without awaiting, passes it as a prop. Server Component children `await` it directly. Client Component children use `React.use()` which integrates with Suspense.

```typescript
// src/app/dashboard/[ticker]/page.tsx (Server Component)
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { isValidTickerFormat } from '@/lib/finnhub'
import HeroSection from '@/components/dashboard/HeroSection'
import PriceChart from '@/components/dashboard/PriceChart'
// ... other imports

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ ticker: string }>
}) {
  const { ticker } = await params
  const normalizedTicker = ticker.toUpperCase()

  // Ticker format validation — BEFORE any Suspense boundary
  // This allows a real 404 response; Suspense boundaries cannot change HTTP status mid-stream
  if (!isValidTickerFormat(normalizedTicker)) {
    notFound()
  }

  // Start the fetch — do NOT await
  // All Suspense-wrapped children share this same promise instance
  const stockDataPromise = fetch(
    `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/api/stock-data?ticker=${normalizedTicker}`,
    { cache: 'no-store' }
  ).then((res) => res.json()) as Promise<StockPayload>

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection stockDataPromise={stockDataPromise} />
      </Suspense>

      <div className="grid grid-cols-[3fr_2fr] gap-6">
        <Suspense fallback={<ChartSkeleton />}>
          <PriceChart stockDataPromise={stockDataPromise} />
        </Suspense>
        <Suspense fallback={<MetricsSkeleton />}>
          <MetricsGrid stockDataPromise={stockDataPromise} />
        </Suspense>
      </div>

      {/* ... remaining sections */}
    </main>
  )
}
```

```typescript
// Server Component child — awaits the promise directly
// src/components/dashboard/HeroSection.tsx
import type { StockPayload } from '@/types/stock'

export default async function HeroSection({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise
  // render with stockData...
}
```

```typescript
// Client Component child — uses React.use() to unwrap the promise
// "use client" at top; wrapped in Suspense by the parent page
// src/components/dashboard/PriceChart.tsx
'use client'
import { use } from 'react'
import type { StockPayload } from '@/types/stock'

export default function PriceChart({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = use(stockDataPromise)
  // render with stockData...
}
```

**Important:** `React.use()` for promises is available in React 18 when used within Next.js 14 (which ships with a React canary build that includes `use()`). It is not available in standalone React 18.

**Alternative for Server-only components:** Server Components can simply `await` the prop promise — no `use()` needed since they are already `async` functions.

### Pattern 2: Candle-Null Guard for Price Chart (CHART-01 through CHART-08)

`candles` is ALWAYS null on the Finnhub free tier. The chart component MUST check for null before rendering any Recharts component.

```typescript
'use client'
import { use } from 'react'
import type { StockPayload } from '@/types/stock'

export default function PriceChart({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = use(stockDataPromise)
  const [timeRange, setTimeRange] = useState<'1W' | '1M' | '3M' | '6M' | '1Y'>('1M')

  // CRITICAL: candles is null on Finnhub free tier
  if (!stockData.candles) {
    return (
      <div className="rounded-lg border border-neutral-200 p-6">
        {/* Still render the time range toggle for UI completeness */}
        <div className="flex gap-2 mb-4">
          {(['1W', '1M', '3M', '6M', '1Y'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={clsx(
                'px-3 py-1 text-sm rounded',
                timeRange === range ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'
              )}
            >
              {range}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-center h-[240px] text-neutral-400 text-sm">
          Historical chart unavailable on free plan
        </div>
      </div>
    )
  }

  // Full chart renders here when candles are available (paid tier)
  // ...AreaChart with gradient, tooltip, reference lines
}
```

### Pattern 3: Recharts AreaChart with Gradient Fill (CHART-05)

Verified pattern — `<defs>` with `<linearGradient>` inside the AreaChart container, referenced via `fill="url(#id)"`.

```typescript
'use client'
// Source: https://leanylabs.com/blog/awesome-react-charts-tips/ + Recharts official examples
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, defs
} from 'recharts'

const gradientId = 'priceGradient'
const lineColor = isPositive ? '#10B981' : '#F43F5E'  // spec green/red

// height MUST be fixed pixels — never "100%" (renders 0px in production build)
<AreaChart data={chartData} height={300} width="100%">
  <defs>
    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
      <stop offset="5%" stopColor={lineColor} stopOpacity={0.3} />
      <stop offset="95%" stopColor={lineColor} stopOpacity={0} />
    </linearGradient>
  </defs>
  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
  <Tooltip content={<CustomTooltip />} />
  {/* 52W reference lines — y value is in the chart's data domain */}
  <ReferenceLine
    y={weekHigh52}
    stroke="#6B7280"
    strokeDasharray="4 4"
    label={{ value: '52W H', position: 'right', fontSize: 10 }}
  />
  <ReferenceLine
    y={weekLow52}
    stroke="#6B7280"
    strokeDasharray="4 4"
    label={{ value: '52W L', position: 'right', fontSize: 10 }}
  />
  <Area
    type="monotone"
    dataKey="close"
    stroke={lineColor}
    strokeWidth={2}
    fill={`url(#${gradientId})`}
    fillOpacity={1}
    dot={false}
  />
</AreaChart>
```

**Note:** Use `AreaChart` (not `LineChart`) for gradient fill. The `Area` component provides both the line (via `stroke`) and the gradient fill (via `fill="url(#id)"`). No need for `ComposedChart` + `LineChart` + `Area` stacking.

**Note on ResponsiveContainer:** `ResponsiveContainer` requires a parent with a defined height for SSR. In production Next.js builds, wrapping `AreaChart` directly with a fixed `height={300}` pixel value (without `ResponsiveContainer`) is the safest approach for this project. If you use `ResponsiveContainer`, its parent div must have `style={{ height: 300 }}`, not a Tailwind `h-` class alone.

### Pattern 4: Recharts Custom Tooltip (CHART-06)

```typescript
// Source: https://github.com/recharts/recharts/discussions/3677
import { TooltipProps } from 'recharts'
import { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import { format } from 'date-fns'

function CustomTooltip({ active, payload, label }: TooltipProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-neutral-200 rounded px-3 py-2 text-sm shadow-sm">
      <p className="text-neutral-500">{label}</p>
      <p className="font-medium tabular-nums">${Number(payload[0].value).toFixed(2)}</p>
    </div>
  )
}
```

### Pattern 5: Recharts PieChart Donut for Analyst Sentiment (SENT-01 through SENT-04)

```typescript
'use client'
// Source: Recharts API docs https://recharts.github.io/en-US/api/PieChart
import { PieChart, Pie, Cell, Tooltip } from 'recharts'
import type { FinnhubRecommendation } from '@/types/stock'

// Aggregate strongBuy+buy, hold, strongSell+sell from most recent month
function buildSentimentData(rec: FinnhubRecommendation) {
  return [
    { name: 'Buy', value: rec.strongBuy + rec.buy, color: '#10B981' },
    { name: 'Hold', value: rec.hold, color: '#F59E0B' },
    { name: 'Sell', value: rec.strongSell + rec.sell, color: '#F43F5E' },
  ].filter(d => d.value > 0)
}

// Donut: innerRadius creates the hole; outerRadius controls the ring thickness
// height MUST be fixed pixels
<PieChart width={200} height={200}>
  <Pie
    data={sentimentData}
    dataKey="value"
    innerRadius={55}
    outerRadius={90}
    paddingAngle={2}
  >
    {sentimentData.map((entry, index) => (
      <Cell key={index} fill={entry.color} />
    ))}
  </Pie>
  <Tooltip formatter={(value, name) => [`${value} analysts`, name]} />
</PieChart>
```

### Pattern 6: Landing Page — Ticker Input Form (DASH-01)

The `/` page is a pure Server Component wrapper with a Client Component form. Navigation on submit uses `router.push`.

```typescript
// src/app/page.tsx — replace default Next.js scaffold entirely
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const [ticker, setTicker] = useState('')
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const normalized = ticker.trim().toUpperCase()
    if (normalized) router.push(`/dashboard/${normalized}`)
  }

  return (
    <main className="min-h-screen flex items-center justify-center">
      <form onSubmit={handleSubmit} className="flex gap-3">
        <input
          value={ticker}
          onChange={(e) => setTicker(e.target.value.toUpperCase())}
          placeholder="Enter ticker (e.g. AAPL)"
          className="border rounded px-4 py-2 text-sm uppercase"
          maxLength={5}
        />
        <button type="submit" className="bg-neutral-900 text-white px-4 py-2 rounded text-sm">
          Analyze
        </button>
      </form>
    </main>
  )
}
```

**Note:** The page.tsx file currently contains the default Next.js scaffold (verified — reads from `src/app/page.tsx`). It must be replaced entirely in plan 02-01.

---

## Desktop Layout Specification (DASH-03)

The spec calls for this desktop row structure:
1. Hero — full width
2. Chart (60%) | Metrics (40%)
3. AI Bull (50%) | AI Bear (50%) — Phase 3
4. AI Verdict — full width — Phase 3
5. Analyst (40%) | Earnings (60%)
6. News — full width

### Tailwind Grid Classes

For the 60/40 and 40/60 splits, use Tailwind v3's arbitrary value syntax or add 5-column grid to tailwind.config.js:

**Option A — Arbitrary values (no config change needed):**
```html
<!-- 60/40 split (Chart + Metrics) -->
<div class="grid grid-cols-[3fr_2fr] gap-6">
  <PriceChart />    <!-- 3/5 = 60% -->
  <MetricsGrid />   <!-- 2/5 = 40% -->
</div>

<!-- 40/60 split (Analyst Sentiment + Earnings) -->
<div class="grid grid-cols-[2fr_3fr] gap-6">
  <AnalystSentiment />  <!-- 2/5 = 40% -->
  <EarningsSnapshot />  <!-- 3/5 = 60% -->
</div>

<!-- 50/50 split (AI Bull + AI Bear) — Phase 3 -->
<div class="grid grid-cols-2 gap-6">
  <!-- ... -->
</div>
```

**Option B — Extend tailwind.config.js with named grid:**
```js
// tailwind.config.js (already exists at project root)
module.exports = {
  theme: {
    extend: {
      gridTemplateColumns: {
        'dashboard-60-40': '3fr 2fr',
        'dashboard-40-60': '2fr 3fr',
      }
    }
  }
}
// Usage: className="grid grid-cols-dashboard-60-40 gap-6"
```

Recommendation: Use Option A (arbitrary values) — no config change required, readable, Tailwind v3 supports it natively.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Conditional Tailwind classes (green/red price) | String concatenation with ternaries | `clsx()` from `clsx` package | Prevents string bugs, handles falsy values correctly |
| Date formatting for chart x-axis | Manual date math + string building | `format()` from `date-fns` | Handles locale, edge cases, month boundaries |
| Chart gradient fill | Custom SVG | Recharts `<defs><linearGradient>` | Built-in SVG defs support in Recharts |
| Null metric display | `value ?? '—'` checks everywhere | `formatMetric()` from `src/lib/utils.ts` | Already built, handles null/undefined/NaN/Infinity uniformly |
| Market-closed detection | Custom time checks | `isMarketClosed()` from `src/lib/utils.ts` | Already built, handles zero-price and stale-timestamp cases |
| TypeScript types for StockPayload | Redefine interfaces | Import from `@/types/stock` | Already defined and verified in Phase 1 |

**Key insight:** The entire data contract and null-safety layer was built in Phase 1. Phase 2 is UI-only — consume the payload, never redefine the types or add defensive fetching.

---

## Common Pitfalls

### Pitfall 1: Recharts Height as Percentage
**What goes wrong:** `height="100%"` or `height={undefined}` on `AreaChart`/`PieChart` renders as 0px in the Next.js production build. The chart appears during dev but disappears after `next build`.
**Why it happens:** `ResponsiveContainer` or `AreaChart` with percentage height requires a DOM measurement call that doesn't run on the server. The SSR output has no height, and the hydration doesn't fix it.
**How to avoid:** Always use `height={300}` (or any fixed integer) on the chart container. If using `ResponsiveContainer`, its parent div must have `style={{ height: 300 }}` in addition.
**Warning signs:** Chart renders in dev, blank in `npm run build && npm start`.

### Pitfall 2: Missing "use client" on Recharts Files
**What goes wrong:** TypeScript compiles, but Next.js throws "Super expression must either be null or a function" or a hydration error at runtime.
**Why it happens:** Recharts uses browser-only SVG APIs and class-based component patterns incompatible with Server Component rendering.
**How to avoid:** First line of EVERY file that imports from `recharts` must be `'use client'`. This includes `PriceChart.tsx` and `AnalystSentiment.tsx`.
**Warning signs:** Build-time error referencing Recharts class internals; runtime hydration mismatch.

### Pitfall 3: Awaiting the Promise at Page Level
**What goes wrong:** Entire page blocks until all 7 Finnhub endpoints resolve (~1-2s). Nothing streams. Users see blank page.
**Why it happens:** `const stockData = await fetchStockData(ticker)` at the top of `page.tsx` before any JSX blocks React's streaming.
**How to avoid:** `const stockDataPromise = fetchStockData(ticker)` — no `await`. Pass the promise as a prop to Suspense-wrapped children. Each child resolves it independently.
**Warning signs:** Entire page appears all at once with no progressive loading.

### Pitfall 4: Calling notFound() Inside a Suspense Boundary
**What goes wrong:** HTTP response starts streaming with `200 OK` before the inner component resolves. `notFound()` inside a Suspense boundary produces a soft-404 (200 status with error UI) instead of a real 404.
**Why it happens:** Once Suspense fallback streams to the client, the HTTP status code is committed.
**How to avoid:** Ticker validation MUST happen before the first `return` in `page.tsx`, before any `<Suspense>` is returned. Use `isValidTickerFormat` (sync, cheap) at minimum; profile check (async) can also happen here.
**Warning signs:** Invalid ticker shows error page but browser DevTools shows `200` status.

### Pitfall 5: Candle Data Access Without Null Guard
**What goes wrong:** `candles.c[0]` throws `TypeError: Cannot read property '0' of null` because `candles` is always null on the free tier.
**Why it happens:** Finnhub free tier returns `{"error":"You don't have access to this resource."}` for `/stock/candle`, which `safeFetch` correctly converts to `null`.
**How to avoid:** `if (!stockData.candles)` guard before ANY candle array access. Show the placeholder UI when null.
**Warning signs:** Dashboard crashes on chart section; error logged referencing `candles.c`.

### Pitfall 6: Earnings "in X Days" Badge — Period is Historical
**What goes wrong:** The EARN-03 requirement says "if earnings within 30 days, show badge." But `fetchEarnings` uses `/stock/earnings` (EPS surprises), which returns historical past earnings only. Period dates like `"2024-09-30"` are always in the past.
**Why it happens:** The `/stock/earnings` endpoint is for historical EPS actuals/estimates, not the upcoming earnings calendar. The `/earnings-calendar` endpoint (separate Finnhub endpoint) provides future dates — but it is NOT in the Phase 1 StockPayload and is NOT fetched.
**How to avoid two approaches:**
  - **Option A (recommended for Phase 2):** Check if `earnings[0].period` is within 30 days in the FUTURE. Since all current data is historical, this badge will never trigger with existing data — that's acceptable behavior. When it does fire (e.g., Q4 period ending Dec 31 fetched in early January), it works correctly.
  - **Option B:** Skip EARN-03 entirely in Phase 2 and note "earnings-calendar endpoint not in StockPayload; badge deferred to v2."
**Warning signs:** Badge never appears; or badge always appears due to incorrect date comparison direction.

### Pitfall 7: Logo Image Domain Not Configured
**What goes wrong:** Finnhub `profile.logo` is a URL (e.g., `https://static.finnhub.io/logo/...`). Using Next.js `<Image>` with an external URL requires the domain to be listed in `next.config.js`.
**Why it happens:** Next.js Image Optimization blocks external domains by default for security.
**How to avoid:** Either configure `images.domains` in `next.config.js` for the Finnhub logo CDN, or use a plain `<img>` tag for the logo. Plain `<img>` is simpler and correct here — logos are small decorative images, not content images.
**Warning signs:** Next.js throws "Invalid src prop" at runtime when using `<Image>` with the logo URL.

---

## Code Examples

### Earnings Beat/Miss/Met Badge Logic
```typescript
// Source: derived from StockPayload FinnhubEarningsItem type (src/types/stock.ts)
function getEarningsBadge(actual: number | null, estimate: number | null) {
  if (actual === null || estimate === null) return { label: '—', color: 'bg-neutral-100 text-neutral-500' }
  if (actual > estimate * 1.01) return { label: 'Beat', color: 'bg-emerald-100 text-emerald-700' }
  if (actual < estimate * 0.99) return { label: 'Miss', color: 'bg-red-100 text-red-700' }
  return { label: 'Met', color: 'bg-neutral-200 text-neutral-600' }
}
```

### Market Cap Formatting
```typescript
// profile.marketCapitalization is in MILLIONS from Finnhub
// e.g., AAPL = ~3,400,000 (means $3.4 trillion)
function formatMarketCap(mcMillions: number | null): string {
  if (!mcMillions) return '—'
  const mc = mcMillions * 1_000_000  // convert to actual dollars
  if (mc >= 1e12) return `$${(mc / 1e12).toFixed(2)}T`
  if (mc >= 1e9) return `$${(mc / 1e9).toFixed(2)}B`
  return `$${(mc / 1e6).toFixed(2)}M`
}
```

### 8 Metric Card Definitions
```typescript
// Source: StockPayload fields confirmed in Phase 1 verification (01-VERIFICATION.md)
// dividendYieldIndicatedAnnual and epsBasicExclExtraItemsTTM confirmed present in live AAPL response
const METRIC_CARDS = [
  {
    label: 'P/E Ratio',
    value: metrics?.metric?.peTTM ?? null,
    format: 'number' as const,
    explain: (v: string) => v === '—' ? 'Not available' : `Investors pay $${v} for every $1 of earnings`,
  },
  {
    label: 'EPS (TTM)',
    value: metrics?.metric?.epsBasicExclExtraItemsTTM ?? null,
    format: 'currency' as const,
    explain: (v: string) => v === '—' ? 'Not available' : `Company earned ${v} per share over the last 12 months`,
  },
  {
    label: '52W High',
    value: metrics?.metric?.['52WeekHigh'] ?? null,
    format: 'currency' as const,
    explain: (v: string) => v === '—' ? 'Not available' : `Highest price in the past 52 weeks: ${v}`,
  },
  {
    label: '52W Low',
    value: metrics?.metric?.['52WeekLow'] ?? null,
    format: 'currency' as const,
    explain: (v: string) => v === '—' ? 'Not available' : `Lowest price in the past 52 weeks: ${v}`,
  },
  {
    label: 'Beta',
    value: metrics?.metric?.beta ?? null,
    format: 'number' as const,
    explain: (v: string) => v === '—' ? 'Not available' : `${v} beta — ${Number(v) > 1 ? 'more volatile' : 'less volatile'} than the market`,
  },
  {
    label: 'Dividend Yield',
    value: metrics?.metric?.dividendYieldIndicatedAnnual ?? null,
    format: 'percent' as const,
    explain: (v: string) => v === '—' ? 'Does not pay a dividend' : `Returns ${v} of the stock price annually as dividends`,
  },
  {
    label: 'Day Volume',
    value: quote?.v ?? null,  // Note: FinnhubQuote does not have a 'v' field — see note below
    format: 'number' as const,
    explain: (v: string) => v === '—' ? 'Not available' : `${v} shares traded today`,
  },
  {
    label: 'Avg Volume',
    value: metrics?.metric?.['10DayAverageTradingVolume'] ? metrics.metric['10DayAverageTradingVolume'] * 1_000_000 : null,
    format: 'number' as const,
    explain: (v: string) => v === '—' ? 'Not available' : `Average of ${v} shares traded per day (10-day)`,
  },
]
```

**IMPORTANT NOTE on Day Volume:** `FinnhubQuote` does NOT have a `v` (volume) field in the current type definition (`src/types/stock.ts`). The Finnhub `/quote` endpoint does return a volume field. Either: (a) add `v?: number` to `FinnhubQuote` in `stock.ts` if the live API returns it, or (b) use `metrics.metric?.['currentDayTradingVolume']` if available, or (c) show "—" for Day Volume. Verify `Object.keys(quote)` in dev console on first load.

### Analyst Sentiment Plain-English Summary
```typescript
// Source: StockPayload recommendations field (src/types/stock.ts)
function buildSentimentSummary(rec: FinnhubRecommendation): string {
  const total = rec.strongBuy + rec.buy + rec.hold + rec.sell + rec.strongSell
  const buys = rec.strongBuy + rec.buy
  const holds = rec.hold
  const sells = rec.sell + rec.strongSell
  return `Of ${total} analysts covering this stock, ${buys} say Buy, ${holds} say Hold, and ${sells} say Sell.`
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `getServerSideProps` with `await` | Server Components that `await` child promises | Next.js 13+ App Router | Granular streaming per section; no page-level blocking |
| `LineChart` with `Area` overlay for gradient | `AreaChart` with `defs/linearGradient` | Recharts ~2.x | Simpler — one chart component, not two |
| `PieChart` with `Pie` for solid segments | `Pie` with `innerRadius > 0` for donut | Recharts all versions | Same API; innerRadius=0 is pie, innerRadius>0 is donut |
| `use()` experimental (standalone React 18) | `use()` stable via Next.js 14 React canary | Next.js 14 | Can safely use `use()` in Next.js 14 client components |

**Deprecated/outdated:**
- `pages/` Router data patterns (`getServerSideProps`, `getStaticProps`): Not applicable in App Router
- `react-is` manual import: Already in `package.json`, no action needed

---

## Open Questions

1. **Day Volume field in FinnhubQuote**
   - What we know: `FinnhubQuote` interface in `stock.ts` has `c, d, dp, h, l, o, pc, t` — no `v` field
   - What's unclear: Does the Finnhub `/quote` endpoint actually return a volume field? Phase 1 verification confirmed other field names but did not mention volume.
   - Recommendation: In plan 02-03, check `Object.keys(await fetchQuote('AAPL'))` or review a live API response. If `v` is present, add `v?: number` to `FinnhubQuote`. If not, use `10DayAverageTradingVolume` from metrics for both volume cards, or label the second card "10-Day Avg Volume."

2. **EARN-03 "Earnings in X Days" Badge**
   - What we know: `/stock/earnings` returns historical EPS data with past `period` dates. No future earnings date is in the current `StockPayload`.
   - What's unclear: Whether to implement this badge (which will never fire with current data) or to omit it.
   - Recommendation: Implement the date comparison logic correctly (period date > today AND within 30 days). The badge simply won't render with historical-only data. Document this as expected behavior. Do not add a new `/earnings-calendar` endpoint call — it is out of Phase 2 scope.

3. **Next.js base URL for internal API fetch in Server Component**
   - What we know: Server Components can call internal API routes via `fetch('http://localhost:3000/api/...')` in development, but this requires a known base URL.
   - What's unclear: The architecture doc shows `fetchStockData` as a direct lib call, not a fetch to the API route. The pattern of calling `lib/finnhub.ts` functions directly from the page (rather than calling `/api/stock-data`) is cleaner and avoids the base-URL problem.
   - Recommendation: In `page.tsx`, call the Finnhub lib functions directly (as the API route does), NOT via `fetch('/api/stock-data')`. This avoids the self-calling server-to-server fetch pattern and the base URL configuration problem. The API route remains available for client-side use (AI section will use it). See plan 02-01 for implementation.

---

## Validation Architecture

Phase 2 has no automated test framework configured. Validation is browser-based manual verification plus build checks. The following checklist covers all Phase 2 requirements.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None configured — manual browser + build verification |
| Config file | N/A |
| Quick run command | `npm run dev` + browser at `http://localhost:3000` |
| Full suite command | `npx tsc --noEmit && npm run build` |

### Phase 2 Requirement Validation Map

| Req ID | Behavior to Verify | Test Type | Command / Action |
|--------|-------------------|-----------|-----------------|
| DASH-01 | `/` renders input form; typing "NVDA" + submit navigates to `/dashboard/NVDA` | Manual | Browser: navigate to `http://localhost:3000`, submit ticker |
| DASH-02 | `/dashboard/NVDA` renders dashboard; `/dashboard/FAKEXX` returns 404 page | Manual | Browser: test both URLs |
| DASH-03 | Desktop layout has correct column proportions (Hero full width, Chart+Metrics in 60/40) | Manual | Browser at >1024px viewport; inspect layout with DevTools |
| DASH-04 | Sections stream in progressively (not all at once) | Manual | Browser DevTools Network: throttle to Slow 3G, observe progressive rendering |
| HERO-01 | Logo, name, ticker, exchange badge, timestamp all visible | Manual | Browser: verify NVDA hero bar |
| HERO-02 | Price displayed large with tabular-nums styling | Manual | Browser: price should not jitter width when updating |
| HERO-03 | Green if positive day change, red if negative | Manual | Test with stock that had positive day (AAPL) and one with negative |
| HERO-04 | Market cap formatted as $XB or $XT | Manual | Browser: NVDA market cap should show in trillions |
| CHART-01 | Chart renders with fixed pixel height, visible in production build | Build | `npm run build && npm start`, navigate to dashboard |
| CHART-02 | Default view is 1M (or placeholder shown) | Manual | Browser: default tab should be active on "1M" |
| CHART-03 | Time range toggle buttons render and are clickable | Manual | Browser: click each toggle; no crash |
| CHART-04 | Line color matches direction | Manual | Only verifiable with paid Finnhub tier; confirm placeholder shows on free |
| CHART-05 | Gradient fill visible under line | Manual | Visual inspection; gradient visible when candle data present |
| CHART-06 | Tooltip shows date and price on hover | Manual | Hover over chart line |
| CHART-07 | 52W reference lines visible | Manual | Horizontal dashed lines at high/low values |
| CHART-08 | `"use client"` in all Recharts files | Build | `npx tsc --noEmit` + `grep -r "use client" src/components/dashboard/PriceChart.tsx src/components/dashboard/AnalystSentiment.tsx` |
| METR-01 | All 8 metric cards present | Manual | Browser: count cards in metrics grid |
| METR-02 | Each card has explanation text below value | Manual | Visual inspection; text present under each number |
| METR-03 | Null metrics show "—" not 0 or blank | Manual | Check Dividend Yield for non-dividend stock (e.g., GOOG) — should show "—" |
| SENT-01 | Sentiment donut chart renders | Manual | Browser: analyst sentiment section visible |
| SENT-02 | Buy=green, Hold=yellow, Sell=red | Visual | Color inspection of donut segments |
| SENT-03 | Plain-English summary sentence present | Manual | "Of N analysts..." text below chart |
| SENT-04 | Most recent month only | Manual | Check `recommendations[0].period` matches displayed data |
| EARN-01 | 4 quarters shown with labels and EPS values | Manual | Earnings snapshot section visible |
| EARN-02 | Beat/Miss/Met badges correct colors | Manual | Cross-reference actual vs estimate values from API response |
| EARN-03 | "Earnings in X days" badge — may never fire on free tier | Manual | Check: badge absent for historical data is CORRECT behavior |
| EARN-04 | No earnings data → section hidden, no broken layout | Manual | Test with a ticker that has no earnings data (e.g., some ETFs) |
| NEWS-01 | 5 news items displayed | Manual | Count news cards |
| NEWS-02 | Headline truncated to 2 lines, source, date visible | Visual | `line-clamp-2` Tailwind class on headline |
| NEWS-03 | Each link opens in new tab | Manual | Click article link; browser opens new tab |
| NEWS-04 | Fewer than 5 articles → no broken layout | Manual | Test with less-covered ticker |
| NEWS-05 | AI summary placeholder text visible | Manual | Each news card shows placeholder text like "AI summary coming..." |

### Wave 0 Gaps (Files to Create Before Implementation)

- [ ] `src/app/dashboard/[ticker]/page.tsx` — dashboard route (does not exist yet)
- [ ] `src/app/dashboard/[ticker]/loading.tsx` — full-page loading skeleton
- [ ] `src/components/dashboard/HeroSection.tsx`
- [ ] `src/components/dashboard/PriceChart.tsx`
- [ ] `src/components/dashboard/MetricsGrid.tsx`
- [ ] `src/components/dashboard/AnalystSentiment.tsx`
- [ ] `src/components/dashboard/EarningsSnapshot.tsx`
- [ ] `src/components/dashboard/NewsFeed.tsx`

Existing file to replace:
- [ ] `src/app/page.tsx` — currently contains default Next.js scaffold; must be replaced with ticker input form

---

## Sources

### Primary (HIGH confidence)
- Next.js 16.2.6 official docs — Fetching Data (Streaming, `use()` hook, Suspense pattern): https://nextjs.org/docs/app/getting-started/fetching-data (verified 2026-05-21)
- React official docs — `use()` hook: https://react.dev/reference/react/use (verified 2026-05-21)
- Recharts API docs — ReferenceLine: https://recharts.github.io/en-US/api/ReferenceLine (verified 2026-05-21)
- Recharts API docs — PieChart: https://recharts.github.io/en-US/api/PieChart (verified 2026-05-21)
- `src/types/stock.ts` — all StockPayload field names (Phase 1 verified, ground truth)
- `src/lib/utils.ts` — `formatMetric`, `isMarketClosed` signatures (Phase 1 verified)
- `01-VERIFICATION.md` — Phase 1 verification confirming candles=null on free tier, field name confirmations

### Secondary (MEDIUM confidence)
- Recharts gradient pattern from https://leanylabs.com/blog/awesome-react-charts-tips/ — consistent with official Recharts examples
- Recharts `CustomTooltip` TypeScript pattern from GitHub Discussions #3677 — consistent with `TooltipProps` type in recharts package
- Tailwind v3 arbitrary grid values `grid-cols-[3fr_2fr]` — verified against https://v3.tailwindcss.com/docs/grid-template-columns

### Tertiary (LOW confidence — for validation only)
- Finnhub `/stock/earnings` returning historical-only data: inferred from Phase 1 verification + type definitions; EARN-03 behavior deduced from data shape

---

## Metadata

**Confidence breakdown:**
- Standard Stack: HIGH — all packages already installed and verified in Phase 1
- Architecture (promise passing, Suspense): HIGH — confirmed from official Next.js docs
- Recharts API (gradient, donut, tooltip, reference lines): MEDIUM-HIGH — verified against official Recharts API docs and confirmed working patterns
- Layout (Tailwind grid): HIGH — verified against Tailwind v3 official docs
- Pitfalls: HIGH — candle null confirmed by Phase 1 verification; height bug is a documented known issue; others derived from official docs
- EARN-03 behavior: LOW — behavior deduced from data shape, not directly confirmed

**Research date:** 2026-05-21
**Valid until:** 2026-08-21 (stable libraries; Recharts and Tailwind v3 are not fast-moving)
