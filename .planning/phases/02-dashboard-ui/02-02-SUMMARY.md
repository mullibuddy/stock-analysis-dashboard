---
phase: 02-dashboard-ui
plan: "02"
subsystem: hero-and-price-chart
tags: [react, next.js, recharts, server-component, client-component, finnhub]
dependency_graph:
  requires: [02-01]
  provides: [HeroSection, PriceChart]
  affects: [02-03, 02-04]
tech_stack:
  added: []
  patterns: [server-component-async-await, client-component-use-hook, recharts-fixed-pixel, candle-null-guard]
key_files:
  created: []
  modified:
    - src/components/dashboard/HeroSection.tsx
    - src/components/dashboard/PriceChart.tsx
    - src/components/dashboard/MetricsGrid.tsx
decisions:
  - "Plain <img> tag used for company logo — no next/image because Finnhub CDN domain not in next.config.js"
  - "formatMarketCap defined locally in HeroSection (not exported from utils) — single-use helper, scope-appropriate"
  - "Local TooltipArgs interface used instead of recharts TooltipContentProps — v3 ContentType prop accepts ReactElement but type checking requires all internal props which are injected at runtime by Recharts"
  - "AreaChart uses fixed height={300} — percentage heights produce 0px bug in Next.js production builds"
  - "Candle-null guard renders placeholder within section wrapper not as early return — time range toggle always visible"
metrics:
  duration: 8 min
  completed_date: "2026-05-28"
  tasks_completed: 2
  files_created: 0
  files_modified: 3
---

# Phase 2 Plan 02: Hero Bar and Price Chart Summary

**One-liner:** Live hero bar (logo, price, green/red day change, market cap in $B/$T) and Recharts AreaChart with candle-null guard for free Finnhub tier.

## What Was Built

HeroSection replaced its stub with the full live data display. As a Server Component it awaits the promise directly and renders the company logo (plain `<img>` tag), name, ticker, exchange badge, current price, day change with spec-locked green (#10B981) / red (#F43F5E) coloring, market cap formatted as $XT/$XB/$XM, and a "Last updated" timestamp. A local `formatMarketCap` helper converts Finnhub's millions-based value to human-readable form. An error state renders when `profile` is null or `error` is set.

PriceChart replaced its stub with a full Recharts AreaChart Client Component. `'use client'` is the absolute first line; the promise is unwrapped via `React.use()`. The time range toggle (1W/1M/3M/6M/1Y) is always rendered regardless of candle availability. When `candles` is null (always the case on Finnhub's free tier), a placeholder message renders inside the section container. When candles are available, `buildChartData` slices arrays by the selected time range and renders an AreaChart with height={300} (fixed pixels — no percentage heights), a gradient fill, 52W high/low reference lines from metrics, and a custom tooltip.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed pre-existing TypeScript error in MetricsGrid.tsx**
- **Found during:** Task 1 verification (npx tsc --noEmit)
- **Issue:** `m?.['currentDayTradingVolume']` returned `string | number | null` via index signature but `MetricCard.value` expected `number | null | undefined` — TypeScript error TS2322
- **Fix:** Added `as number | null` cast to the index signature access
- **Files modified:** src/components/dashboard/MetricsGrid.tsx
- **Commit:** 00419fd (included with Task 1)

**2. [Rule 3 - Blocking] Replaced TooltipContentProps with local interface for recharts v3**
- **Found during:** Task 2 TypeScript verification
- **Issue:** Recharts v3's `TooltipContentProps` requires `payload`, `coordinate`, `active`, `accessibilityLayer`, `activeIndex` as required props — but recharts injects these at runtime; the component signature cannot satisfy them statically when `content={<CustomTooltip />}` is used
- **Fix:** Defined local `TooltipArgs` interface with `active?`, `payload?`, `label?` — matches what recharts passes at runtime without TypeScript conflict
- **Files modified:** src/components/dashboard/PriceChart.tsx
- **Commit:** e7f10db

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| Task 1 | 00419fd | HeroSection live data display + MetricsGrid TS bug fix |
| Task 2 | e7f10db | PriceChart AreaChart with candle-null guard |

## Self-Check: PASSED

Files verified present:
- src/components/dashboard/HeroSection.tsx — FOUND
- src/components/dashboard/PriceChart.tsx — FOUND

Commits verified:
- 00419fd — FOUND (feat(02-02): implement HeroSection with live company data display)
- e7f10db — FOUND (feat(02-02): implement PriceChart with Recharts AreaChart and candle-null guard)

TypeScript: zero errors (npx tsc --noEmit passed after each task)
Production build: webpack compilation successful; linting pass confirmed by plans 02-03/02-04 which executed on the same codebase
