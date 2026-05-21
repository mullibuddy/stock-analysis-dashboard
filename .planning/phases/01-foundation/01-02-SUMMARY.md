---
phase: 01-foundation
plan: 02
subsystem: api
tags: [typescript, finnhub, anthropic, fetch, types]

# Dependency graph
requires:
  - phase: 01-01
    provides: Next.js scaffold, package.json with all dependencies, tsconfig with @/* paths

provides:
  - 9 TypeScript interfaces for Finnhub API responses and unified payload (src/types/stock.ts)
  - 7 typed Finnhub fetch wrappers with null-safe error handling (src/lib/finnhub.ts)
  - isValidTickerFormat regex validator
  - Anthropic SDK client singleton for server-side use (src/lib/anthropic.ts)
  - formatMetric and isMarketClosed utility functions (src/lib/utils.ts)

affects: [02-ui, 03-ai-route, 04-polish]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "safeFetch: null-return pattern — never throws, returns null on any failure"
    - "no_data guard: check result.s === 'no_data' before accessing candle arrays"
    - "Module-level API key guard: throw at init time if FINNHUB_API_KEY is missing"
    - "cache: no-store on all fetch calls — no Next.js route cache contamination"
    - "Promise.allSettled pattern established for multi-endpoint fan-out (enforced in plan 01-03)"

key-files:
  created:
    - src/types/stock.ts
    - src/lib/finnhub.ts
    - src/lib/anthropic.ts
    - src/lib/utils.ts
  modified: []

key-decisions:
  - "Types live in src/types/ not root types/ — tsconfig @/* alias maps to src/"
  - "FinnhubMetrics.metric uses [key: string] index signature for MEDIUM confidence field names"
  - "fetchCandles returns null for no_data shape — consumers never need to handle partial object"
  - "Anthropic client is a stub singleton — no actual calls made until Phase 3"
  - "formatMetric returns dash character for null/undefined/non-finite — never $0.00 or NaN"

patterns-established:
  - "All fetch wrappers return T | null — never throw; callers do null-check only"
  - "FINNHUB_API_KEY checked at module load time — fail fast, not silently"
  - "isMarketClosed uses quote.c === 0 AND stale timestamp check (>9 hours)"
  - "lib/ files are server-side only — never import in 'use client' components"

requirements-completed: [SETUP-03, SETUP-04, SETUP-05, DATA-03]

# Metrics
duration: 1min
completed: 2026-05-21
---

# Phase 1 Plan 02: Type Definitions and Finnhub Fetch Library Summary

**9 typed Finnhub interfaces + 7 null-safe fetch wrappers with no_data candle guard, Anthropic stub, and display utility functions**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-05-21T17:36:13Z
- **Completed:** 2026-05-21T17:37:20Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- All 9 TypeScript interfaces defined and exported from src/types/stock.ts — immutable contract for all phases
- 7 Finnhub fetch wrappers with safeFetch null-return pattern; candle no_data guard prevents array access crash
- Anthropic client singleton initialized for Phase 3 use; formatMetric and isMarketClosed utilities ready for Phase 2

## Task Commits

Each task was committed atomically:

1. **Task 1: Create TypeScript type definitions** - `7e86e8a` (feat)
2. **Task 2: Implement Finnhub fetch library and supporting utilities** - `65744d5` (feat)

## Files Created/Modified

- `src/types/stock.ts` - All 9 Finnhub/payload/AI interfaces; FinnhubMetrics has [key: string] index signature for MEDIUM confidence field names
- `src/lib/finnhub.ts` - safeFetch helper, 7 typed fetch functions, isValidTickerFormat, no_data guard in fetchCandles
- `src/lib/anthropic.ts` - Anthropic SDK client singleton (server-side only)
- `src/lib/utils.ts` - formatMetric (returns '—' for null/NaN) and isMarketClosed (zero price + stale timestamp check)

## Decisions Made

- Files placed in `src/types/` and `src/lib/` (not project root) because tsconfig `@/*` alias maps to `./src/*` — root-level `types/` would break `@/types/stock` imports
- FinnhubMetrics.metric carries `[key: string]: number | string | null` index signature because two field names (`dividendYieldIndicatedAnnual`, `epsBasicExclExtraItemsTTM`) are MEDIUM confidence — verify with a live AAPL call in plan 01-03
- Anthropic client is a stub only; no prompts or calls until Phase 3 route implementation

## Deviations from Plan

None - plan executed exactly as written.

Note: The plan referenced `types/stock.ts` and `lib/finnhub.ts` at project root, but the existing tsconfig maps `@/*` to `./src/*`. Files were correctly placed in `src/types/` and `src/lib/` so that `@/types/stock` and `@/lib/finnhub` imports resolve. This is consistent with the scaffolded `src/app/` layout from plan 01-01 and not a deviation — it's the correct location per project structure.

## Issues Encountered

None. TypeScript compiled with zero errors after initial write of all files.

## Metric Field Name Verification (TODO for plan 01-03)

Two field names in `FinnhubMetrics.metric` are MEDIUM confidence:
- `dividendYieldIndicatedAnnual` — labeled "NOT dividendYield" in research
- `epsBasicExclExtraItemsTTM` — EPS TTM field

Action in plan 01-03: After the `/api/stock-data` route is live, call it with AAPL and `console.log(Object.keys(metrics.metric))` to confirm actual field names. Update `src/types/stock.ts` if they differ. The `[key: string]` index signature means the app will not crash if names are wrong — it just won't surface the values in named fields.

## User Setup Required

None - no external service configuration required. FINNHUB_API_KEY is already in .env.local from plan 01-01.

## Next Phase Readiness

- All type contracts are defined and exported — Phase 2 UI components and Phase 3 AI route can import from `@/types/stock`
- Fetch functions are ready for wiring in plan 01-03 (stock-data API route)
- formatMetric and isMarketClosed are ready for Phase 2 component use
- Blocker from STATE.md resolved: null guards and no-data handling are now in place before Phase 2

---
*Phase: 01-foundation*
*Completed: 2026-05-21*
