---
phase: 01-foundation
plan: 03
subsystem: api
tags: [nextjs, finnhub, typescript, route-handler, promise-allsettled]

# Dependency graph
requires:
  - phase: 01-foundation/01-01
    provides: Next.js scaffold, tsconfig @/* alias, project structure
  - phase: 01-foundation/01-02
    provides: StockPayload types (src/types/stock.ts), all 7 fetch functions (src/lib/finnhub.ts)
provides:
  - GET /api/stock-data — unified stock data endpoint with 10-key StockPayload JSON response
  - Two-layer ticker validation (regex 400, Finnhub profile.name 404)
  - Promise.allSettled parallel fan-out for 6 endpoints with null-safe extraction
  - force-dynamic export and Cache-Control no-store preventing stale caching
affects: [02-ui-components, 03-ai-analysis, all Phase 2 components consuming /api/stock-data]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Promise.allSettled fan-out with extract<T> helper for null-safe result extraction
    - Two-layer ticker validation (cheap sync regex before expensive async Finnhub call)
    - Profile-fetch-once pattern (validate + reuse in payload, never fetch twice)
    - export const dynamic = 'force-dynamic' on all data API routes

key-files:
  created:
    - src/app/api/stock-data/route.ts
  modified: []

key-decisions:
  - "FAKEXXXX fails regex (8 chars > 5) so returns 400 not 404 — correct behavior; 404 path verified with FAKEX"
  - "Candles return null on free Finnhub tier — API returns error object; safeFetch returns null as designed"
  - "Both MEDIUM confidence field names confirmed: dividendYieldIndicatedAnnual and epsBasicExclExtraItemsTTM present in live AAPL response"
  - "133 total metric fields returned by Finnhub for AAPL — [key: string] index signature in FinnhubMetrics is correct"

patterns-established:
  - "Promise.allSettled + extract<T>: standard fan-out pattern for all multi-endpoint routes"
  - "Two-layer validation: always validate format (cheap) before network call (expensive)"
  - "force-dynamic on every data API route — no exceptions"

requirements-completed: [DATA-01, DATA-02, DATA-03, DATA-04]

# Metrics
duration: 3min
completed: 2026-05-21
---

# Phase 1 Plan 03: Stock Data API Route Summary

**Next.js App Router GET route at /api/stock-data with two-layer ticker validation, Promise.allSettled parallel fan-out across 7 Finnhub endpoints, and unified StockPayload JSON response**

## Performance

- **Duration:** 3 min
- **Started:** 2026-05-21T17:41:00Z
- **Completed:** 2026-05-21T17:44:12Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Implemented production-ready GET handler at src/app/api/stock-data/route.ts
- Two-layer ticker validation: regex rejects malformed strings (400), Finnhub profile.name=="" rejects unknown tickers (404)
- Promise.allSettled parallel fetch of 6 endpoints — single failure = null in payload, not a thrown exception
- Verified all 10 StockPayload keys present in live AAPL response
- Build shows route as `ƒ` (Dynamic/lambda) confirming force-dynamic works
- Zero API key leakage in .next/static/ build output

## Finnhub Metric Field Name Verification (AAPL, 2026-05-21)

**Status: BOTH medium-confidence field names CONFIRMED correct — no types/stock.ts changes needed.**

- `dividendYieldIndicatedAnnual`: present, value `0.35732` (AAPL dividend yield)
- `epsBasicExclExtraItemsTTM`: present, value `8.2666` (AAPL EPS TTM)
- `peTTM`: present, value `36.1843`
- `beta`: present, value `1.0743`
- Total metric keys returned: **133** (types use [key: string] index signature — correct)

First 25 metric keys observed: `10DayAverageTradingVolume`, `13WeekPriceReturnDaily`, `26WeekPriceReturnDaily`, `3MonthADReturnStd`, `3MonthAverageTradingVolume`, `52WeekHigh`, `52WeekHighDate`, `52WeekLow`, `52WeekLowDate`, `52WeekPriceReturnDaily`, `5DayPriceReturnDaily`, `assetTurnoverAnnual`, `assetTurnoverTTM`, `beta`, `bookValuePerShareAnnual`, `bookValuePerShareQuarterly`, `bookValueShareGrowth5Y`, `capexCagr5Y`, `cashFlowPerShareAnnual`, `cashFlowPerShareQuarterly`, `cashFlowPerShareTTM`, `cashPerSharePerShareAnnual`, `cashPerSharePerShareQuarterly`, `currentDividendYieldTTM`, `currentEv/freeCashFlowAnnual`

## Candles Depth Observation

Candles returned **null** for AAPL. Direct Finnhub API test confirmed the free tier does not support `/stock/candle` — returns `{"error":"You don't have access to this resource."}`. The `safeFetch` function correctly returns null on error responses. Candles data will not be available without a paid Finnhub plan.

## Task Commits

1. **Task 1: /api/stock-data GET route** - `c3f556d` (feat)

## Files Created/Modified
- `src/app/api/stock-data/route.ts` - GET handler with two-layer validation, Promise.allSettled fan-out, StockPayload response

## Decisions Made
- `FAKEXXXX` (8 chars) correctly returns 400 (fails regex layer 1) — the plan's curl test example uses an 8-char ticker that would be rejected by format validation before reaching the 404 Finnhub profile check. The 404 path is verified via `FAKEX` (5 chars, valid format, unknown ticker).
- Candles null is expected behavior on free Finnhub tier — not a bug; Phase 2 components must handle null candles gracefully.
- Both medium-confidence metric field names (`dividendYieldIndicatedAnnual`, `epsBasicExclExtraItemsTTM`) matched exactly — no type updates needed.

## Deviations from Plan

None — plan executed exactly as written. Route implementation matches the provided code template verbatim. All verification checks passed on first attempt.

## Issues Encountered
- Dev server needed restart after creating the route file mid-session (Next.js 14 doesn't hot-reload new API directories). Restarted and route resolved correctly.
- Candles endpoint returns null due to Finnhub free tier restriction — documented as expected behavior, not a code issue.

## User Setup Required

None — no external service configuration required beyond the FINNHUB_API_KEY already in .env.local.

## Next Phase Readiness
- /api/stock-data is the primary data contract for Phase 2 — all 10 StockPayload keys verified live
- Candles will be null on free Finnhub tier — Phase 2 price chart component must handle null gracefully
- marketClosed logic works correctly (quote.c > 0 for AAPL during market hours = marketClosed: false)
- Route shows as Dynamic (`ƒ`) in production build — no stale caching risk
- Both AI analysis stub (/api/ai-analysis) and stock data (/api/stock-data) show as Dynamic in build output

---
*Phase: 01-foundation*
*Completed: 2026-05-21*
