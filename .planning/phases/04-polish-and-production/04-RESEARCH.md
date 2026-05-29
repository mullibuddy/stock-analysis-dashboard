# Phase 4: Polish & Production - Research

**Researched:** 2026-05-29
**Domain:** Next.js 14 App Router polish — progressive loading, CSS animations, error states, mobile layout, production build hardening
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Price chart panel LOCKED:** Replace with a 52-week price range bar visualization. Design is Option A — standalone range bar, no mention of free plan, no upgrade CTA.
- **Data available for range bar:** `metric['52WeekHigh']`, `metric['52WeekLow']`, `quote.c` — all already in StockPayload.
- **Range bar design spec:** Horizontal track; left anchor = 52W Low label; right anchor = 52W High label; filled portion = (current - low) / (high - low); current price dot/marker on track; percentage markers "X% from low" / "Y% from high" as secondary labels. Keep "Price Chart" card header.
- **Time-range toggle buttons (1W, 1M, 3M, 6M, 1Y) LOCKED:** Remove or hide — they serve no purpose without historical data.
- **Progressive loading LOCKED:** Sections fade in as data arrives. AI section fades in last (fetches separately after Finnhub resolves).
- **Invalid ticker error LOCKED:** Friendly message "We couldn't find data for ZZZZZ. Try a symbol like AAPL, TSLA, or NVDA." — no broken layout.
- **Mobile layout LOCKED:** 375px viewport, all sections stack single column, no horizontal scrolling, price chart full width immediately after hero bar.
- **Market-closed detection LOCKED:** When `quote.c === 0`, show last close (`quote.pc`) and a "Market Closed" badge — not "$0.00".

### Claude's Discretion

- Skeleton loader design (shimmer animation vs. simple gray block)
- Exact fade-in timing and easing
- Whether time-range buttons are hidden or removed from the DOM entirely
- Mobile breakpoint implementation (Tailwind `md:` prefix vs custom)

### Deferred Ideas (OUT OF SCOPE)

- Full historical chart (requires Finnhub paid plan)
- Additional time range data beyond 52W
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| UX-01 | Dashboard sections fade in progressively as data arrives — hero and chart first, AI analysis when ready | CSS animation + Tailwind `animate-` utilities; React state gating opacity |
| UX-02 | Skeleton loaders display for each section while data is loading | `animate-pulse` already in codebase; shimmer via CSS keyframe; SectionSkeleton stub already in page.tsx |
| UX-03 | Invalid ticker shows friendly error: "We couldn't find data for [ticker]. Try a symbol like AAPL, TSLA, or NVDA." | StockPayload.error already set for invalid tickers; HeroSection already renders partial error UI; needs full-page graceful layout |
| UX-04 | If Claude analysis fails, data dashboard remains functional with retry button for analysis only | AIAnalysisSection already has error state + retry button; needs fade-in isolation so rest of dashboard stays visible |
| UX-05 | Mobile layout: all sections single column at 375px; price chart full width after hero | Tailwind responsive prefixes (`md:grid-cols-...`); existing grid classes need mobile-first override |
| UX-06 | Market-closed state: zero price shows last close + "Market Closed" badge instead of $0.00 | `marketClosed` boolean already on StockPayload; `quote.pc` is previous close; HeroSection needs conditional display |
| UX-07 | Production build: Recharts pixel heights, all "use client" directives present | `next build` audit; Recharts width hardcoded at 800 (wrong — needs ResponsiveContainer or fixed width); "use client" audit done below |
</phase_requirements>

---

## Summary

Phase 4 is a polish and hardening phase on top of a functionally complete dashboard. Phases 1-3 are fully done. The codebase uses Next.js 14 App Router, TypeScript, Tailwind CSS v3, and Recharts v3. All server/client component boundaries are correctly established.

The primary technical work falls into four categories: (1) replacing PriceChart with a pure-CSS/HTML 52-week range bar, (2) adding CSS fade-in animations gated by React state, (3) implementing mobile-responsive Tailwind grid overrides, and (4) hardening the production build. A significant known issue already exists in PriceChart: `AreaChart` uses a hardcoded `width={800}` which will render incorrectly at mobile sizes and may misbehave in production. Since the chart is being replaced entirely, this is a non-issue — the range bar replaces it.

The "use client" audit shows 9 files with the directive. The components that use Recharts (`PriceChart.tsx`, `AnalystSentiment.tsx`) both have it. `EarningsSnapshot.tsx` and `HeroSection.tsx` are server components (no hooks, no state). No missing directives were found in the current audit.

**Primary recommendation:** Build the 52-week range bar as a pure JSX/Tailwind component with no new dependencies. Use Tailwind's `transition-opacity duration-500` for fade-ins gated by section-ready state. Apply `md:` breakpoint overrides on existing grid layouts for mobile.

---

## Standard Stack

### Core (already installed)

| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| Next.js | 14.2.35 | App Router framework | Already configured |
| Tailwind CSS | 3.4.1 | Utility CSS | `animate-pulse` built-in; keyframe animations via `theme.extend.keyframes` |
| React | 18.x | Component model | `useState`, `useEffect` for fade-in gating |
| Recharts | 3.8.1 | Chart library | Only AnalystSentiment still uses it after PriceChart replacement |
| TypeScript | 5.x | Type safety | Existing types cover all Phase 4 data access patterns |
| vitest | 4.1.7 | Test runner | Configured with vmThreads pool, src/ include, `@/` alias |

### No New Dependencies Required

Phase 4 uses only existing libraries. The range bar, fade-ins, error states, and mobile layout are achievable with Tailwind utility classes and React state. No new npm installs needed.

---

## Architecture Patterns

### Recommended Project Structure (additions only)

```
src/
├── components/
│   └── dashboard/
│       ├── PriceChart.tsx          ← REPLACE entirely with 52W range bar
│       ├── HeroSection.tsx         ← ADD market-closed badge logic
│       └── [existing components]   ← ADD fade-in wrapper class where needed
├── app/
│   └── dashboard/
│       └── [ticker]/
│           ├── page.tsx            ← ADD mobile grid overrides, upgrade SectionSkeleton
│           └── loading.tsx         ← UPDATE to match mobile layout
└── __tests__/
    └── price-range-bar.test.ts    ← NEW: math helpers for range bar position
```

### Pattern 1: 52-Week Range Bar (pure HTML/CSS, no Recharts)

**What:** Replace PriceChart's AreaChart fallback with a range bar that shows where current price sits within the 52W range.
**When to use:** Always — candles data is null on Finnhub free tier, so the range bar is the primary display in all cases.

**Key math:**
```typescript
// Clamp position to 0–100% in case price is outside 52W range (rare but possible)
const clampedPosition = Math.max(0, Math.min(100, position))
const position = ((currentPrice - low52) / (high52 - low52)) * 100
const pctFromLow = (((currentPrice - low52) / low52) * 100).toFixed(1)
const pctFromHigh = (((high52 - currentPrice) / high52) * 100).toFixed(1)
```

**Tailwind implementation pattern:**
```tsx
// Source: Tailwind CSS v3 docs — arbitrary value positioning
'use client'
import { use } from 'react'
import type { StockPayload } from '@/types/stock'

export default function PriceChart({ stockDataPromise }: { stockDataPromise: Promise<StockPayload> }) {
  const stockData = use(stockDataPromise)
  const high52 = stockData.metrics?.metric?.['52WeekHigh'] as number | null ?? null
  const low52  = stockData.metrics?.metric?.['52WeekLow']  as number | null ?? null
  const current = stockData.quote?.c ?? null

  if (!high52 || !low52 || !current) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <h2 className="text-sm font-medium text-neutral-700 mb-3">Price Chart</h2>
        <p className="text-sm text-neutral-400">Price range data unavailable.</p>
      </div>
    )
  }

  const position = Math.max(0, Math.min(100, ((current - low52) / (high52 - low52)) * 100))
  const pctFromLow  = (((current - low52) / low52) * 100).toFixed(1)
  const pctFromHigh = (((high52 - current) / high52) * 100).toFixed(1)

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-medium text-neutral-700 mb-4">Price Chart</h2>
      <div className="px-4">
        {/* Track */}
        <div className="relative h-2 rounded-full bg-neutral-100 my-6">
          {/* Filled portion from left to current position */}
          <div
            className="absolute h-full rounded-full bg-[#10B981]"
            style={{ width: `${position}%` }}
          />
          {/* Current price marker dot */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#10B981] border-2 border-white shadow-md -translate-x-1/2"
            style={{ left: `${position}%` }}
          />
          {/* Low label */}
          <span className="absolute -bottom-6 left-0 text-xs text-neutral-500 font-mono">
            ${low52.toFixed(2)}
          </span>
          {/* High label */}
          <span className="absolute -bottom-6 right-0 text-xs text-neutral-500 font-mono">
            ${high52.toFixed(2)}
          </span>
        </div>
        {/* Current price + percentage markers */}
        <div className="mt-10 flex justify-between text-xs text-neutral-500">
          <span>{pctFromLow}% from 52W low</span>
          <span className="font-semibold tabular-nums text-neutral-800">${current.toFixed(2)}</span>
          <span>{pctFromHigh}% from 52W high</span>
        </div>
      </div>
    </div>
  )
}
```

**Important:** Keep `'use client'` at top — component uses `use()` hook.

### Pattern 2: Fade-In Animations (Tailwind + CSS)

**What:** Sections animate from opacity-0 to opacity-100 as data resolves. Uses Tailwind's built-in transition utilities.
**When to use:** For sections whose loading state transitions from skeleton to content.

The existing architecture already achieves most of this via Suspense — sections appear when their data resolves. The "fade" just needs `transition-opacity duration-500` added to each section's outer div, combined with an `opacity-0`/`opacity-100` class toggle via React state, or simply use CSS animation on mount.

**Simplest approach — CSS animation on mount (no state needed):**
```tsx
// Source: Tailwind CSS v3 animate docs
// Add to each section's outermost div when it renders post-Suspense
<div className="animate-fadeIn rounded-lg border ...">
```

**Tailwind config addition (tailwind.config.js):**
```js
theme: {
  extend: {
    keyframes: {
      fadeIn: {
        '0%': { opacity: '0', transform: 'translateY(8px)' },
        '100%': { opacity: '1', transform: 'translateY(0)' },
      },
    },
    animation: {
      fadeIn: 'fadeIn 0.4s ease-out forwards',
    },
  },
},
```

**AI section fade-in:** AIAnalysisSection already has its own state machine. When it transitions to `complete`, the rendered output can include `animate-fadeIn`. The section itself acts as its own fade-in gate — no additional wrapper needed.

**Alternative (no config change needed):** Use inline Tailwind transitions:
```tsx
// Mount-time opacity animation without custom keyframe
<div className="opacity-0 animate-[fadeIn_0.4s_ease-out_forwards]">
```
But the config extension approach is cleaner and more readable.

### Pattern 3: Market-Closed Detection

**What:** `StockPayload.marketClosed` is already set to `true` when `quote.c === 0`. HeroSection already has partial error display. Need to add conditional price display.

**Pattern (in HeroSection.tsx):**
```tsx
// quote.c === 0 when market closed; quote.pc = previous close
const displayPrice = stockData.marketClosed ? stockData.quote?.pc : stockData.quote?.c
const priceLabel = stockData.marketClosed ? 'Last Close' : null

// In JSX:
<div className="text-3xl font-bold tabular-nums">
  ${displayPrice?.toFixed(2) ?? '—'}
</div>
{stockData.marketClosed && (
  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium ml-2">
    Market Closed
  </span>
)}
```

**Note:** `HeroSection` is a server component (no hooks). It can access `stockData.marketClosed` directly after awaiting the promise.

### Pattern 4: Invalid Ticker Error State

**What:** `StockPayload.error` is set when profile.name is empty (invalid ticker). HeroSection currently shows a small red error box. UX-03 requires a full-page friendly message with no broken layout.

**Current state in HeroSection.tsx (line 19-24):** Already renders an error div. The issue is the rest of the grid (Row 2: Chart+Metrics, Row 3: AI) still renders with null data and may break.

**Best pattern:** Check `stockData.error` early in each section component and render null or a minimal empty state. The HeroSection error message is already good. The downstream sections (MetricsGrid, PriceChart replacement, AIAnalysisSection) all have null guards already. The main gap is AIAnalysisSection — it checks `!stockData.error` before firing, but if the page renders at all, the grid shell still shows.

**Cleanest approach:** In `DashboardPage`, after `stockDataPromise` resolves, check for error and short-circuit to an error layout. But because `stockDataPromise` is un-awaited (passed to Suspense children), this check happens inside each component. The HeroSection already handles it. For full-page graceful degradation, the correct place is a dedicated error component that wraps the whole dashboard content — or simply confirm that each section returns null on `stockData.error`. Audit needed.

### Pattern 5: Mobile Responsive Layout

**What:** Existing grid classes use fixed column splits that don't collapse on mobile. Need Tailwind responsive overrides.

**Existing classes to replace:**

| Current class | Mobile-first replacement |
|---------------|--------------------------|
| `grid-cols-[3fr_2fr]` (Chart/Metrics row) | `grid-cols-1 md:grid-cols-[3fr_2fr]` |
| `grid-cols-[2fr_3fr]` (Analyst/Earnings row) | `grid-cols-1 md:grid-cols-[2fr_3fr]` |
| `grid-cols-2` (AI Bull/Bear row) | `grid-cols-1 md:grid-cols-2` |

**Note:** The PriceChart replacement (range bar) is pure block-level content and will naturally be full width at mobile. No width constraint needed.

**Also check:** `loading.tsx` has the same fixed grid classes — update to match.

**Mobile order for Chart (UX-05):** "price chart full width immediately after hero bar" — this is naturally satisfied since the chart is in Row 2 position 1 when the two-column grid collapses to single column. In a single-column grid, the first item in Row 2 renders first. The `grid-cols-[3fr_2fr]` layout makes PriceChart the first child, so on mobile it renders before MetricsGrid. No order manipulation needed.

### Anti-Patterns to Avoid

- **Wrapping Recharts in ResponsiveContainer without a parent with defined height:** ResponsiveContainer requires a parent element with explicit height. If the parent is `h-0` or `auto`, the chart renders at 0px. Since we're replacing PriceChart entirely, this is moot — but AnalystSentiment still uses `PieChart width={200} height={200}` (fixed pixels) which is correct.
- **Using percentage heights on Recharts components:** Already documented in STATE.md as a known pitfall. `PieChart width={200} height={200}` in AnalystSentiment is already fixed. The PriceChart replacement uses no Recharts at all.
- **Relying on CSS transitions without triggering a class change:** `transition-opacity` alone does nothing without a state-driven class toggle. The mount animation approach (keyframe `fadeIn`) avoids this trap — it fires on component mount automatically.
- **Adding `'use client'` to server components:** HeroSection, MetricsGrid, EarningsSnapshot are server components. Adding `'use client'` would convert them to client components, breaking server-side data fetching. Don't add the directive there.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Shimmer skeleton animation | Custom shimmer CSS from scratch | Tailwind `animate-pulse` | Already in codebase, already in use in `SectionSkeleton` — just upgrade to content-shaped skeletons |
| Range bar position math | Complex clamp logic | Simple `Math.max(0, Math.min(100, ...))` + inline style | Linear interpolation is 2 lines; no library needed |
| Mobile breakpoints | Custom media queries in CSS modules | Tailwind `md:` prefix | Already configured; `md:` = 768px which covers tablet+desktop, leaving 375px mobile as default |
| Fade animations | React animation library (Framer Motion, etc.) | Tailwind keyframe extension | No new dependency; keyframe approach is < 10 lines in config |

**Key insight:** Every Phase 4 requirement is solvable with the existing stack (Tailwind + React state). The temptation to install an animation library is unnecessary overhead for 3 fade transitions.

---

## Common Pitfalls

### Pitfall 1: Recharts PieChart Still Uses `use()` Hook — Must Stay Client

**What goes wrong:** AnalystSentiment.tsx uses `use(stockDataPromise)` — a client-only hook. It has `'use client'` at the top, which is correct. If anyone removes it during cleanup, the build fails.
**Why it happens:** During an audit sweep, `'use client'` directives might get removed from components that look like they could be server components.
**How to avoid:** AnalystSentiment, NewsFeed, PriceChart (replacement), AIAndNewsBlock — all use `use()` or `useState` and must keep `'use client'`.

### Pitfall 2: Position Percentage on Range Bar Goes Out of 0–100 Range

**What goes wrong:** If current price is slightly outside the 52W range (can happen intraday near high/low), the marker dot appears outside the track bounds.
**Why it happens:** `quote.c` can exceed `52WeekHigh` (new 52W high being set today) or drop below `52WeekLow`.
**How to avoid:** Always clamp: `Math.max(0, Math.min(100, position))`. Apply to both the filled bar width and the marker left position.

### Pitfall 3: `next build` Fails on Missing `"use client"` for `use()` Hook

**What goes wrong:** `use(promise)` is a client-only hook. If a component uses `use(stockDataPromise)` but lacks `'use client'`, the production build throws: "You're importing a component that needs `use client`."
**Why it happens:** Works fine in `next dev` (more lenient), fails in `next build`.
**How to avoid:** Current audit shows all `use()` components already have `'use client'`. The new PriceChart replacement also uses `use()` and MUST have it.

### Pitfall 4: Tailwind Custom Keyframes Not Available Until Config is Extended

**What goes wrong:** `animate-fadeIn` class does nothing if `tailwind.config.js` doesn't define the keyframe.
**Why it happens:** Tailwind only generates CSS for defined utilities.
**How to avoid:** Define `keyframes.fadeIn` and `animation.fadeIn` in `tailwind.config.js` before using `animate-fadeIn` in components.

### Pitfall 5: HeroSection Showing $0.00 When Market is Closed

**What goes wrong:** Current HeroSection renders `${quote.c.toFixed(2)}` which will show `$0.00` when `quote.c === 0`.
**Why it happens:** No market-closed conditional exists yet in HeroSection.
**How to avoid:** Check `stockData.marketClosed` (already computed in `buildStockPayload` as `!quote || quote.c === 0`) and display `quote.pc` instead.

### Pitfall 6: `loading.tsx` Not Updated for Mobile

**What goes wrong:** `loading.tsx` has `grid-cols-[3fr_2fr]` and `grid-cols-[2fr_3fr]` hardcoded. On mobile, it still shows broken two-column skeleton.
**Why it happens:** Skeleton file mirrors the layout file but isn't updated when the real layout gets responsive classes.
**How to avoid:** Update `loading.tsx` with the same `grid-cols-1 md:grid-cols-[...]` patterns added to `page.tsx`.

---

## Code Examples

### 52-Week Range Position Calculation (verified math)

```typescript
// Source: linear interpolation — standard financial range positioning
function computeRangePosition(current: number, low: number, high: number): number {
  if (high === low) return 50 // Guard against division by zero
  return Math.max(0, Math.min(100, ((current - low) / (high - low)) * 100))
}

function computePctFromLow(current: number, low: number): string {
  return (((current - low) / low) * 100).toFixed(1)
}

function computePctFromHigh(current: number, high: number): string {
  return (((high - current) / high) * 100).toFixed(1)
}
```

### Tailwind Config Extension for Fade Animation

```js
// tailwind.config.js — add to theme.extend
keyframes: {
  fadeIn: {
    '0%':   { opacity: '0', transform: 'translateY(8px)' },
    '100%': { opacity: '1', transform: 'translateY(0)' },
  },
},
animation: {
  fadeIn: 'fadeIn 0.4s ease-out forwards',
},
```

### Market-Closed Badge in HeroSection

```tsx
// Source: existing StockPayload.marketClosed field (set in buildStockPayload)
// HeroSection is a server component — no hooks, direct await pattern
const displayPrice = stockData.marketClosed ? stockData.quote?.pc : stockData.quote?.c

// In render:
<div className="text-3xl font-bold tabular-nums">
  {displayPrice != null ? `$${displayPrice.toFixed(2)}` : '—'}
</div>
{stockData.marketClosed && (
  <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
    Market Closed
  </span>
)}
```

### Mobile Grid Override Pattern

```tsx
// In page.tsx — Row 2: Chart (60%) | Metrics (40%)
// Before: className="grid grid-cols-[3fr_2fr] gap-6"
// After:
<div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">

// Row 5: Analyst (40%) | Earnings (60%) — in AIAndNewsWrapper
// Before: className="grid grid-cols-[2fr_3fr] gap-6"
// After:
<div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-6">

// Row 3: AI Bull | AI Bear — in AIAnalysisSection
// Before: className="grid grid-cols-2 gap-6"
// After:
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
```

---

## "Use Client" Audit Results

Current status (verified by grep):

| File | Has `'use client'` | Needs It | Reason |
|------|--------------------|----------|--------|
| `src/app/page.tsx` | YES | YES | Uses `useState` (ticker input) |
| `PriceChart.tsx` | YES | YES | Uses `use()` hook |
| `AnalystSentiment.tsx` | YES | YES | Uses `use()` hook, Recharts |
| `NewsFeed.tsx` | YES | YES | Uses `use()` hook |
| `AIAnalysisSection.tsx` | YES | YES | Uses `useState`, `useEffect`, `useCallback` |
| `AIBullCase.tsx` | YES | YES | Client component |
| `AIBearCase.tsx` | YES | YES | Client component |
| `AIVerdict.tsx` | YES | YES | Client component |
| `AIAndNewsBlock.tsx` | YES | YES | Uses `useState` |
| `HeroSection.tsx` | NO | NO | Server component — `async function` |
| `MetricsGrid.tsx` | NO | NO | Server component — `async function` |
| `EarningsSnapshot.tsx` | NO | NO | Server component — `async function` |
| `loading.tsx` | NO | NO | Server component — pure JSX |

**New PriceChart replacement** will use `use()` hook — MUST have `'use client'`.

**Finding:** No missing directives in current code. Audit passes. The only required action for UX-07 is confirming the replacement PriceChart has the directive and running `next build`.

---

## Recharts Height Audit

| Component | Height Spec | Status |
|-----------|-------------|--------|
| `PriceChart.tsx` — AreaChart | `height={300}` (fixed pixel) | Being replaced — non-issue |
| `AnalystSentiment.tsx` — PieChart | `width={200} height={200}` (fixed pixel) | CORRECT |

**Finding:** After PriceChart replacement, no Recharts components use percentage heights. UX-07 production build concern is already addressed.

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Recharts `AreaChart` with hardcoded `width={800}` | Pure HTML/CSS range bar | Responsive at any viewport width |
| Time-range toggle buttons present but non-functional | Remove entirely | Cleaner UI, no confusing dead buttons |
| `SectionSkeleton` in page.tsx is a single gray block | Upgrade to content-shaped skeletons | Better perceived loading |

---

## Open Questions

1. **Should AIAnalysisSection still trigger when `stockData.error` is set?**
   - What we know: `runAnalysis()` already checks `!stockData.error` before firing (line 66 of AIAnalysisSection.tsx)
   - What's unclear: If error state exists, the AIAnalysisSection renders `null` in `idle` state — currently it returns null at the top when idle. So on an invalid ticker, the AI section correctly shows nothing. This is fine.
   - Recommendation: No change needed — confirm behavior during testing.

2. **Mobile order of AnalystSentiment vs EarningsSnapshot when stacked**
   - What we know: In `AIAndNewsWrapper`, the row is `grid-cols-[2fr_3fr]` — Analyst first, Earnings second. On mobile single-column, Analyst renders above Earnings.
   - What's unclear: Whether this order makes sense on mobile. Earnings snapshot may be more visually important.
   - Recommendation: Acceptable either way — keep as-is to minimize change scope.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | vitest 4.1.7 |
| Config file | `vitest.config.ts` at project root |
| Quick run command | `npm test` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| UX-01 | Fade-in CSS classes are applied | visual / manual | Manual — CSS animation; no automated test | Manual only |
| UX-02 | Skeleton pulse classes render during Suspense | visual / manual | Manual — requires browser render | Manual only |
| UX-03 | Invalid ticker shows friendly message | unit (helper math) + manual | Manual — requires browser navigation | Manual only |
| UX-04 | Claude error leaves data dashboard visible | manual | Manual — requires API failure simulation | Manual only |
| UX-05 | Mobile layout single column | visual / manual | Manual — requires 375px viewport | Manual only |
| UX-06 | Market-closed shows `quote.pc` + badge | unit | `npm test -- --testNamePattern "market.closed"` | ❌ Wave 0 |
| UX-07 | `next build` completes zero errors | build smoke | `npm run build` | ❌ (just run it) |
| range-math | `computeRangePosition` clamps correctly | unit | `npm test -- --testNamePattern "range"` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `npm test`
- **Per wave merge:** `npm test && npm run build`
- **Phase gate:** `npm test` green + `next build` zero errors before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/__tests__/price-range-bar.test.ts` — covers range position math (clamping, zero-division guard, pct-from-low/high) and market-closed price display logic
- [ ] No framework install needed — vitest already configured

---

## Sources

### Primary (HIGH confidence)

- Codebase direct inspection — all component files read in full; findings verified against source
- `tailwind.config.js` — confirmed v3 with `theme.extend` pattern
- `package.json` — confirmed exact versions: Next.js 14.2.35, Tailwind 3.4.1, Recharts 3.8.1, vitest 4.1.7
- `vitest.config.ts` — confirmed vmThreads pool, src/ include, `@/` alias

### Secondary (MEDIUM confidence)

- Tailwind CSS v3 responsive prefix docs — `md:` = 768px, `sm:` = 640px; mobile-first approach
- Tailwind CSS v3 animation/keyframe extension — `theme.extend.keyframes` pattern is standard and well-documented

### Tertiary (LOW confidence — verify if deviating)

- Recharts v3 AreaChart behavior with `width` prop — assumed fixed pixel works for production; confirmed AnalystSentiment uses fixed pixels correctly

---

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — all versions confirmed from package.json; no new dependencies needed
- Architecture: HIGH — all components read in full; patterns derived from actual code, not assumptions
- Pitfalls: HIGH — most identified from existing STATE.md decisions + direct code audit
- Range bar math: HIGH — linear interpolation; standard pattern

**Research date:** 2026-05-29
**Valid until:** 2026-06-28 (stable stack; no fast-moving dependencies)
