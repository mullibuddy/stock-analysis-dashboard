# Phase 4: Polish & Production - Context

**Gathered:** 2026-05-29
**Status:** Ready for planning
**Source:** User conversation

<domain>
## Phase Boundary

This phase makes the dashboard demo-ready: progressive loading, skeleton states, graceful error handling, mobile responsiveness, market-closed detection, and a clean production build. One confirmed scope addition from user discussion: replace the empty price chart panel with a 52-week range visualization.

</domain>

<decisions>
## Implementation Decisions

### Price Chart Panel — 52-Week Range Visualization
- **Decision (LOCKED):** The price chart panel, which shows "Historical price chart unavailable on free plan" on Finnhub free tier, must be replaced with a **52-week price range bar visualization** using data already available: 52W High, 52W Low, and current price.
- **Design (LOCKED — Option A):** Show only the range bar — no mention of the free plan limitation, no "upgrade" CTA. It should look like a deliberate, standalone financial visualization, not a fallback state.
- **Why:** The dashboard will be demoed on localhost using the Finnhub free tier. The empty chart panel is the most visually jarring element on an otherwise complete dashboard. The range bar fills the space with real, meaningful data.
- **Data available:** 52W High (`metric['52WeekHigh']`), 52W Low (`metric['52WeekLow']`), current price (`quote.c`), percentage from each end is calculable.
- **Time-range toggle buttons (1W, 1M, 3M, 6M, 1Y):** These should be removed or hidden — they serve no purpose without historical data and are confusing when present.

### Progressive Loading
- Sections should fade in as data arrives. AI section fades in last (it fetches separately after Finnhub data resolves).

### Invalid Ticker Error State
- Friendly message: "We couldn't find data for ZZZZZ. Try a symbol like AAPL, TSLA, or NVDA." — no broken layout.

### Mobile Layout
- 375px viewport: all sections stack single column, no horizontal scrolling, price chart full width immediately after hero.

### Market-Closed Detection
- When Finnhub returns zero price (`quote.c === 0`), show last close value (`quote.pc`) and a "Market Closed" badge — not "$0.00".

### Claude's Discretion
- Skeleton loader design (shimmer animation vs. simple gray block)
- Exact fade-in timing and easing
- Whether time-range buttons are hidden or removed from the DOM entirely
- Mobile breakpoint implementation (Tailwind `md:` prefix vs custom)

</decisions>

<specifics>
## Specific Ideas

- Range bar: horizontal track, left anchor = 52W Low label, right anchor = 52W High label, filled portion = (current - low) / (high - low), current price dot/marker on track
- Percentage markers: "X% from low" and "Y% from high" as secondary labels
- Keep the "Price Chart" card header — the range bar lives inside that same card

</specifics>

<deferred>
## Deferred Ideas

- Full historical chart (requires Finnhub paid plan) — out of scope for this demo
- Additional time range data beyond 52W

</deferred>

---

*Phase: 04-polish-and-production*
*Context gathered: 2026-05-29 via user conversation*
