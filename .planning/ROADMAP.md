# Roadmap: AI Stock Analysis Dashboard

## Overview

Four phases that build strictly in dependency order: load-bearing infrastructure first, then the full data UI, then AI streaming integration, then production polish. Phase 1 is deliberately narrow — the types, Finnhub library, data route, and null-guard patterns established here are load-bearing for everything that follows. Phase 2 builds every visual section against the data contract Phase 1 defines. Phase 3 wires in Claude streaming on top of the working dashboard. Phase 4 hardens the experience for real-world use and LinkedIn demo.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Foundation** - TypeScript types, Finnhub API library, data route with parallel fetching, AI route skeleton
- [ ] **Phase 2: Dashboard UI** - Landing page, dashboard shell, hero bar, price chart, metrics, analyst sentiment, earnings, news feed
- [ ] **Phase 3: AI Integration** - Claude streaming route, client-side stream consumer, state machine, structured JSON output, news summaries
- [ ] **Phase 4: Polish & Production** - Progressive loading, skeleton states, error handling, mobile layout, market-closed detection, production build verification

## Phase Details

### Phase 1: Foundation
**Goal**: The data pipeline is live — a typed Finnhub library and a single API route fetch all 7 endpoints in parallel, handle null/zero values, validate tickers, and return a clean unified payload that Phase 2 UI can consume without defensive coding
**Depends on**: Nothing (first phase)
**Requirements**: SETUP-01, SETUP-02, SETUP-03, SETUP-04, SETUP-05, DATA-01, DATA-02, DATA-03, DATA-04, DATA-05
**Success Criteria** (what must be TRUE):
  1. `GET /api/stock-data?ticker=AAPL` returns a fully typed JSON payload with data from all 7 Finnhub endpoints populated (or null, never a thrown exception)
  2. `GET /api/stock-data?ticker=FAKEXXXX` returns a structured error object — no stack trace, no 500
  3. Finnhub returning zero for price (market closed) produces a payload with `price: 0` and a flag — not an uncaught error
  4. TypeScript compiles with zero errors across all type definitions and library functions
  5. No API keys appear in any client-side bundle — confirmed by inspecting compiled output
**Plans**: TBD

Plans:
- [x] 01-01: Project scaffold — Next.js 14 App Router, TypeScript, Tailwind CSS v3, Recharts, Anthropic SDK, environment variables
- [x] 01-02: TypeScript types and Finnhub API library — all 7 endpoint types, typed fetch functions, null/zero handling
- [x] 01-03: Data API route — `/api/stock-data` with Promise.allSettled, ticker validation, cache: no-store, unified payload shape
- [x] 01-04: AI route skeleton — `/api/ai-analysis` stub that accepts payload and returns placeholder (wired fully in Phase 3)

### Phase 2: Dashboard UI
**Goal**: Every visual section of the dashboard renders correctly against real Finnhub data — hero bar, price chart with time toggles, metrics grid, analyst sentiment, earnings snapshot, and news feed all display, handle missing data gracefully, and compose into the correct desktop layout
**Depends on**: Phase 1
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, HERO-01, HERO-02, HERO-03, HERO-04, CHART-01, CHART-02, CHART-03, CHART-04, CHART-05, CHART-06, CHART-07, CHART-08, METR-01, METR-02, METR-03, SENT-01, SENT-02, SENT-03, SENT-04, EARN-01, EARN-02, EARN-03, EARN-04, NEWS-01, NEWS-02, NEWS-03, NEWS-04, NEWS-05
**Success Criteria** (what must be TRUE):
  1. Navigating to `/dashboard/NVDA` renders the full dashboard with hero bar (logo, name, ticker, price, day change, market cap, exchange, timestamp) populated with live data
  2. The price chart defaults to 1M view, the line is green or red based on period direction, gradient fill is visible, hover tooltip shows date and price, and the 1W/1M/3M/6M/1Y toggle switches data correctly
  3. The metrics grid shows all 8 cards (P/E, EPS, 52W High, 52W Low, Beta, Dividend Yield, Day Volume, Avg Volume) with plain-English explanations; any null value renders as "—" not 0 or blank
  4. Analyst sentiment chart and earnings snapshot render correctly — sentiment shows buy/hold/sell counts with colors and plain-English summary; earnings shows 4 quarters with Beat/Miss/Met badges
  5. News feed shows up to 5 articles with headline, source, date, and link; placeholder text for AI summary shown (real summaries arrive in Phase 3); fewer than 5 articles degrades gracefully
**Plans**: TBD

Plans:
- [ ] 02-01: Landing page and dashboard shell — `/` ticker input form, `/dashboard/[ticker]` dynamic route, desktop grid layout, Suspense wrappers
- [ ] 02-02: Hero bar and price chart — hero data display, Recharts line chart with time range toggle, color logic, gradient fill, tooltip, 52W reference lines, `"use client"` directive
- [ ] 02-03: Metrics grid and analyst sentiment — 8 metric cards with explanations, null handling, Recharts sentiment chart with color coding and plain-English summary
- [ ] 02-04: Earnings snapshot and news feed — 4-quarter earnings with badges, earnings-soon indicator, 5-article news feed with graceful degradation

### Phase 3: AI Integration
**Goal**: The AI analysis section streams a structured Claude response in real time — bull case, bear case, verdict, and news summaries appear progressively as Claude generates them, the client state machine handles every state correctly, and the section degrades gracefully if Claude fails
**Depends on**: Phase 2
**Requirements**: AI-01, AI-02, AI-03, AI-04, AI-05, AI-06, AI-07, AI-08, AI-09, AIUX-01, AIUX-02, AIUX-03
**Success Criteria** (what must be TRUE):
  1. On a real NVDA or AAPL dashboard load, the AI section cycles through animated status messages ("Searching recent news...", "Analyzing market conditions...", "Building bull and bear cases...") while Claude generates
  2. Bull case (3 sentences, green), bear case (3 sentences, red), and verdict (1 paragraph) appear in the UI within the target window — not all at once after a long pause
  3. News feed cards update from placeholder to Claude-generated one-sentence summaries once the stream completes
  4. Typing an invalid prompt or receiving a malformed Claude response does not crash the page — AI section shows an error with retry button; rest of dashboard remains functional
  5. The disclaimer "AI-generated analysis for informational purposes only. Not financial advice." is visible below the analysis
**Plans**: TBD

Plans:
- [ ] 03-01: Claude streaming route — `/api/ai-analysis` full implementation with structured JSON prompt, `max_tokens: 2048`, ReadableStream response, prompt tested in isolation first
- [ ] 03-02: Client AI section — stream consumer with JSON fence-stripping, try/catch fallback, state machine (`idle | analyzing | streaming | complete | error`), animated status messages, trigger after Finnhub data resolves
- [ ] 03-03: AI display components — bull case panel (green), bear case panel (red), verdict section, news summary injection, disclaimer

### Phase 4: Polish & Production
**Goal**: The dashboard is demo-ready — progressive section fade-in, skeleton loaders, graceful error states for every failure mode, mobile-responsive single-column layout, market-closed detection, and a clean production build with no Recharts height bugs or missing `"use client"` directives
**Depends on**: Phase 3
**Requirements**: UX-01, UX-02, UX-03, UX-04, UX-05, UX-06, UX-07
**Success Criteria** (what must be TRUE):
  1. On a fresh NVDA load, hero and chart appear first with skeleton placeholders for other sections, then sections fade in as data arrives — the AI section fades in last when streaming completes
  2. Entering an invalid ticker (e.g., "ZZZZZ") shows the friendly message "We couldn't find data for ZZZZZ. Try a symbol like AAPL, TSLA, or NVDA." with no broken layout
  3. On a mobile viewport (375px), all sections stack single column with the price chart full width immediately after the hero bar — no horizontal scrolling
  4. When Finnhub returns zero price, the UI shows the last close value and a "Market Closed" badge — not "$0.00"
  5. `next build` completes with zero errors — Recharts components use fixed pixel heights, all client components have `"use client"` directive
**Plans**: TBD

Plans:
- [ ] 04-01: Progressive loading and skeletons — section fade-in animation, skeleton loader components for each dashboard section
- [ ] 04-02: Error states and resilience — invalid ticker page, Claude failure with retry, market-closed detection and display
- [ ] 04-03: Mobile layout and production build — responsive single-column layout, Recharts pixel height audit, `"use client"` directive audit, `next build` verification

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 4/4 | Complete    | 2026-05-21 |
| 2. Dashboard UI | 0/4 | Not started | - |
| 3. AI Integration | 0/3 | Not started | - |
| 4. Polish & Production | 0/3 | Not started | - |
