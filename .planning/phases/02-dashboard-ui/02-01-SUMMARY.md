---
phase: 02-dashboard-ui
plan: "01"
subsystem: routing-and-layout
tags: [next.js, routing, suspense, dashboard, layout]
dependency_graph:
  requires: [01-03, 01-04]
  provides: [dashboard-shell, landing-page, stub-components]
  affects: [02-02, 02-03, 02-04]
tech_stack:
  added: []
  patterns: [suspense-orchestration, promise-passing, server-components, client-components, use-hook]
key_files:
  created:
    - src/app/page.tsx
    - src/app/dashboard/[ticker]/page.tsx
    - src/app/dashboard/[ticker]/loading.tsx
    - src/components/dashboard/HeroSection.tsx
    - src/components/dashboard/PriceChart.tsx
    - src/components/dashboard/MetricsGrid.tsx
    - src/components/dashboard/AnalystSentiment.tsx
    - src/components/dashboard/EarningsSnapshot.tsx
    - src/components/dashboard/NewsFeed.tsx
  modified: []
decisions:
  - "Promise passed un-awaited from page to Suspense children — enables parallel streaming without waterfall"
  - "isValidTickerFormat check is synchronous and before JSX return — ensures real 404 HTTP status not soft-404"
  - "Server components use async/await on promise; client components use React use() hook"
  - "buildStockPayload uses Promise.all (not allSettled) — each fetch* already returns null on failure"
metrics:
  duration: 4 min
  completed_date: "2026-05-28"
  tasks_completed: 2
  files_created: 9
  files_modified: 0
---

# Phase 2 Plan 01: Dashboard Shell and Routing Summary

**One-liner:** Next.js App Router dashboard shell with Suspense orchestration — promise created at page level, passed to 6 stub components in a 4-row grid layout.

## What Was Built

Landing page at `/` replaced the Next.js default scaffold with a clean ticker input form. The form captures a stock ticker, forces uppercase, and navigates to `/dashboard/[TICKER]` on submit.

Dashboard route at `/dashboard/[ticker]` validates the ticker format synchronously before rendering any JSX (ensuring real 404 HTTP status for invalid formats), then builds a `StockPayload` promise via `Promise.all` across all 7 Finnhub fetch functions and passes the un-awaited promise to every section component wrapped in Suspense.

Six stub components were created — each accepts `stockDataPromise: Promise<StockPayload>` and renders a placeholder div. Server components (`HeroSection`, `MetricsGrid`, `EarningsSnapshot`, `NewsFeed`) use `async/await`. Client components (`PriceChart`, `AnalystSentiment`) use React's `use()` hook. Plans 02-02 through 02-04 replace these stubs.

A `loading.tsx` full-page skeleton provides the initial fallback while Next.js streaming resolves.

## Grid Layout

```
[Hero — full width]
[PriceChart 3fr] [MetricsGrid 2fr]
[AnalystSentiment 2fr] [EarningsSnapshot 3fr]
[NewsFeed — full width]
```

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| Task 1 | 4697b92 | Landing page ticker input form |
| Task 2 | 878739c | Dashboard shell, grid layout, stub components |

## Deviations from Plan

None — plan executed exactly as written.

## Self-Check: PASSED

Files verified present:
- src/app/page.tsx — FOUND
- src/app/dashboard/[ticker]/page.tsx — FOUND
- src/app/dashboard/[ticker]/loading.tsx — FOUND
- src/components/dashboard/HeroSection.tsx — FOUND
- src/components/dashboard/PriceChart.tsx — FOUND
- src/components/dashboard/MetricsGrid.tsx — FOUND
- src/components/dashboard/AnalystSentiment.tsx — FOUND
- src/components/dashboard/EarningsSnapshot.tsx — FOUND
- src/components/dashboard/NewsFeed.tsx — FOUND

Commits verified:
- 4697b92 — FOUND
- 878739c — FOUND

TypeScript: zero errors (npx tsc --noEmit passed after each task)
