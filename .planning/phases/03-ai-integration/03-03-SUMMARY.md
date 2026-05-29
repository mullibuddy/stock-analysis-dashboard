---
phase: 03-ai-integration
plan: "03"
subsystem: dashboard-wiring
tags: [ai-integration, dashboard, news-feed, client-components, streaming]

dependency_graph:
  requires:
    - 03-01 (streaming route and parse-ai module)
    - 03-02 (AIAnalysisSection state machine and display components)
  provides:
    - End-to-end Phase 3 experience: AI section in correct layout, news summaries injected
    - NewsFeed accepting optional summaries prop from AI stream
    - AIAndNewsBlock client wrapper managing summaries state across server/client boundary
  affects:
    - src/app/dashboard/[ticker]/page.tsx (6-row layout with AI rows inserted)
    - src/components/dashboard/NewsFeed.tsx (converted to client component)
    - src/app/api/ai-analysis/route.ts (SSE framing bug fix)

tech_stack:
  added: []
  patterns:
    - Server-to-client boundary: AIAndNewsWrapper (server, awaits stockData) -> AIAndNewsBlock (client, holds summaries state)
    - React use() hook in NewsFeed for stockDataPromise (consistent with PriceChart / AnalystSentiment)
    - onComplete callback from AIAnalysisSection -> setSummaries -> summaries prop to NewsFeed

key_files:
  created:
    - src/components/dashboard/AIAndNewsBlock.tsx
  modified:
    - src/components/dashboard/NewsFeed.tsx
    - src/app/dashboard/[ticker]/page.tsx
    - src/app/api/ai-analysis/route.ts

decisions:
  - "AIAndNewsWrapper server component awaits stockData before rendering AIAndNewsBlock client component — ensures AIAnalysisSection receives resolved data, not a Promise"
  - "analystAndEarningsRow rendered as ReactNode on server and passed into AIAndNewsBlock to preserve server/client boundary for AnalystSentiment and EarningsSnapshot"
  - "toReadableStream() removed from ai-analysis route — replaced with finalText() to avoid SSE framing issues; client receives plain assembled text"

metrics:
  duration: "~40 min (including human verification)"
  completed: "2026-05-29"
  tasks: 3
  files_changed: 4
---

# Phase 3 Plan 03: Dashboard Wiring and News Summary Injection Summary

**One-liner:** Wired AIAnalysisSection into the 6-row dashboard layout via a server/client wrapper pattern and converted NewsFeed to accept Claude-generated summaries via an onComplete callback.

## What Was Built

Full Phase 3 end-to-end integration: the AI analysis section (bull/bear panels + verdict) now appears between the chart row and the analyst/earnings row in the correct layout position. News feed cards update from empty state to real Claude-generated one-sentence summaries after the stream completes.

### Key components wired

**AIAndNewsBlock** (`src/components/dashboard/AIAndNewsBlock.tsx`) — New "use client" component that holds `summaries` state, renders `AIAnalysisSection` with an `onComplete` callback to capture summaries, then renders `AnalystSentiment + EarningsSnapshot` row, then `NewsFeed` with the summaries prop.

**AIAndNewsWrapper** (inline in `page.tsx`) — Server component that awaits `stockDataPromise` before rendering `AIAndNewsBlock`, ensuring the client component receives resolved `StockPayload` (not a Promise).

**NewsFeed** (`src/components/dashboard/NewsFeed.tsx`) — Converted from `async` server component to `"use client"` component using the `use()` hook for `stockDataPromise`. Added optional `summaries?: string[]` prop. Renders `summaries[i]` per article when available; renders nothing for that slot otherwise (clean empty state, no stale placeholder).

### Dashboard layout (final, 6 rows)

1. HeroSection (full width)
2. PriceChart (3fr) | MetricsGrid (2fr)
3. AIBullCase (1fr) | AIBearCase (1fr) — via AIAnalysisSection inside AIAndNewsBlock
4. AIVerdict (full width) — via AIAnalysisSection
5. AnalystSentiment (2fr) | EarningsSnapshot (3fr)
6. NewsFeed (full width, summaries injected after stream)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed SSE framing causing JSON parse failures in stream consumer**
- **Found during:** Human verification (post-checkpoint fix by user/agent)
- **Issue:** `stream.toReadableStream()` in `/api/ai-analysis/route.ts` emits SSE-framed events (`data: ...` prefixed lines). The client concatenates the raw stream body and attempts `JSON.parse()` on the full blob, which fails at the second event boundary because SSE framing produces invalid JSON.
- **Fix:** Replaced `toReadableStream()` with `await stream.finalText()` to return the fully assembled plain-text response directly. Client receives valid JSON string without SSE framing noise.
- **Files modified:** `src/app/api/ai-analysis/route.ts`
- **Commit:** 7c42d3f

**2. [Plan adjustment] analystAndEarningsRow rendered as ReactNode on server**
- **Found during:** Task 2 implementation
- **Issue:** `AnalystSentiment` and `EarningsSnapshot` are server components that could not be co-located inside the `"use client"` `AIAndNewsBlock` without losing streaming/Suspense benefits.
- **Fix:** The layout row for analyst + earnings is rendered in the server component `page.tsx` as a `ReactNode` and passed as a prop into `AIAndNewsBlock`. This preserves the server/client boundary — server components render on the server, client wrapper manages AI state.
- **Files modified:** `src/app/dashboard/[ticker]/page.tsx`, `src/components/dashboard/AIAndNewsBlock.tsx`
- **Commit:** d8407e5

## Human Verification Results

All 5 Phase 3 success criteria verified at `localhost:3002/dashboard/NVDA`:

| Criterion | Result |
|-----------|--------|
| Bull case panel (green, 3 sentences) | Verified |
| Bear case panel (red, 3 sentences) | Verified |
| Verdict paragraph | Verified |
| Disclaimer visible | Verified |
| News feed cards populated with AI summaries | Verified |

## Task Commits

| Task | Description | Commit |
|------|-------------|--------|
| Task 1 | Convert NewsFeed to client component with summaries prop | 816e3de |
| Task 2 | Wire AIAnalysisSection into dashboard with correct 6-row layout | d8407e5 |
| Task 3 (checkpoint) | Human verification — approved | — |
| Deviation fix | Fix SSE framing: toReadableStream() → finalText() | 7c42d3f |

## Self-Check: PASSED

| Item | Result |
|------|--------|
| src/components/dashboard/AIAndNewsBlock.tsx | FOUND |
| src/components/dashboard/NewsFeed.tsx | FOUND |
| src/app/dashboard/[ticker]/page.tsx | FOUND |
| src/app/api/ai-analysis/route.ts | FOUND |
| Commit 816e3de (NewsFeed client conversion) | FOUND |
| Commit d8407e5 (dashboard wiring) | FOUND |
| Commit 7c42d3f (SSE framing fix) | FOUND |
