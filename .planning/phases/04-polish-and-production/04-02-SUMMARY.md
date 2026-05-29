---
phase: 04-polish-and-production
plan: 02
subsystem: dashboard-ui
tags: [error-states, market-closed, ux-polish, invalid-ticker, graceful-degradation]
dependency_graph:
  requires: [04-01]
  provides: [market-closed badge, invalid-ticker full-page error, AI section row suppression]
  affects: [HeroSection.tsx, page.tsx]
tech_stack:
  added: []
  patterns: [early-return null for invalid ticker, conditional price display via displayPrice variable]
key_files:
  created: []
  modified:
    - src/components/dashboard/HeroSection.tsx
    - src/app/dashboard/[ticker]/page.tsx
decisions:
  - "displayPrice variable declared after profile/quote destructure — switches between quote.pc (market closed) and quote.c (live) to eliminate $0.00 display"
  - "AIAndNewsWrapper early return null on stockData.error — suppresses rows 3-6 for invalid tickers without restructuring DashboardPage"
  - "UX-04 confirmed implemented in AIAnalysisSection — no new code needed; documented with comment in AIAndNewsWrapper"
metrics:
  duration: 1 min
  completed_date: "2026-05-29"
  tasks_completed: 2
  files_modified: 2
---

# Phase 4 Plan 2: Graceful Error States and Market-Closed Detection Summary

Market-closed badge with previous-close price display in HeroSection, friendly full-page error layout for invalid tickers, and AI/analyst/earnings/news row suppression via early return null in AIAndNewsWrapper.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Add market-closed badge and improved error layout to HeroSection | 0254a21 | src/components/dashboard/HeroSection.tsx |
| 2 | Suppress AI/analyst/earnings/news rows on invalid ticker in page.tsx | f5810f7 | src/app/dashboard/[ticker]/page.tsx |

## Test Results

```
Test Files  2 passed (2)
Tests       15 passed (15)
  - 8 range math tests: all passing
  - 7 existing parse-ai tests: all passing
```

## What Was Built

**HeroSection.tsx — Two changes:**

1. **Improved error layout (UX-03):** Replaced small red error box with neutral white card:
   - "We couldn't find data for [TICKER]." in `text-lg font-semibold text-neutral-900`
   - "Try a symbol like AAPL, TSLA, or NVDA." in `text-sm text-neutral-500`
   - `animate-fadeIn` preserved

2. **Market-closed price display:** Added `displayPrice` variable that selects `quote.pc` (previous close) when `stockData.marketClosed` is true, otherwise `quote.c` (current price). Price div now wraps in flex row with amber "Market Closed" badge rendered conditionally when `stockData.marketClosed`.

**page.tsx — AIAndNewsWrapper early return:**

- Added `if (stockData.error) return null` immediately after awaiting the promise
- On invalid ticker: HeroSection renders friendly error, Row 2 (PriceChart + MetricsGrid) shows graceful unavailable states, Rows 3-6 (AI + Analyst + Earnings + News) are fully suppressed
- Added UX-04 confirmation comment: AIAnalysisSection independently handles its own error state with retry button; data sections are always visible regardless of AI analysis state

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check

**Files modified:**
- [x] `src/components/dashboard/HeroSection.tsx` — FOUND
- [x] `src/app/dashboard/[ticker]/page.tsx` — FOUND

**Commits:**
- [x] 0254a21 — feat(04-02): add market-closed badge and improved error layout to HeroSection
- [x] f5810f7 — feat(04-02): suppress AI/analyst/earnings/news rows on invalid ticker

**Verification greps:**
- [x] "Market Closed" found in HeroSection.tsx line 65
- [x] "stockData.error" early return found in page.tsx line 124
- [x] "displayPrice" and "marketClosed" and "quote.pc" found in HeroSection.tsx lines 36, 61, 63

## Self-Check: PASSED
