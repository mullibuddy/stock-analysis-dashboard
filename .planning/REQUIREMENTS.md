# Requirements: AI Stock Analysis Dashboard

**Defined:** 2026-05-20
**Core Value:** Enter a ticker and see the full picture in one place — price, metrics, analyst sentiment, and an AI-generated bull/bear analysis — without bouncing between tabs.

## v1 Requirements

### Setup & Infrastructure

- [x] **SETUP-01**: Project scaffolded with Next.js 14 App Router, TypeScript, Tailwind CSS v3, and all required dependencies
- [x] **SETUP-02**: Environment variables configured for FINNHUB_API_KEY and ANTHROPIC_API_KEY (server-side only, never exposed to client)
- [x] **SETUP-03**: TypeScript types defined for all Finnhub API responses and AI analysis output
- [x] **SETUP-04**: Finnhub API client library built with typed functions for all 7 endpoints (quote, profile, candles, recommendations, news, metrics, earnings)
- [x] **SETUP-05**: Anthropic API client configured with claude-sonnet-4-6

### Data Fetching

- [x] **DATA-01**: `/api/stock-data` route fetches all 7 Finnhub endpoints in parallel via `Promise.allSettled` and returns a unified typed payload
- [x] **DATA-02**: Ticker validation occurs before any data fetch — invalid tickers return a structured error, not a crash
- [x] **DATA-03**: All Finnhub responses handle null/zero values gracefully (market closed returns zeros, not errors)
- [x] **DATA-04**: API route uses `cache: 'no-store'` to ensure fresh data on every request
- [x] **DATA-05**: `/api/ai-analysis` route accepts the Finnhub payload and returns a streaming Claude response with bull case, bear case, verdict, and news summaries

### Dashboard Shell

- [x] **DASH-01**: Landing page (`/`) renders a ticker input form that navigates to `/dashboard/[ticker]` on submit
- [x] **DASH-02**: Dynamic route `/dashboard/[ticker]` validates the ticker and renders the full dashboard layout
- [x] **DASH-03**: Desktop layout matches spec: Hero (full width), Chart (60%) + Metrics (40%), AI Bull | AI Bear (50/50), AI Verdict (full width), Analyst (40%) + Earnings (60%), News (full width) — AI rows complete in Phase 3
- [x] **DASH-04**: All Finnhub data is fetched as a promise (not awaited) at the page level and passed to Suspense-wrapped child sections

### Hero Bar

- [x] **HERO-01**: Hero bar displays company logo, name, ticker symbol, exchange badge (NYSE/NASDAQ), and last updated timestamp
- [x] **HERO-02**: Current price displayed large and prominent with tabular/monospace figures
- [x] **HERO-03**: Day change shown in both dollars and percentage — green (#10B981) if positive, red (#F43F5E) if negative
- [x] **HERO-04**: Market cap displayed in hero bar

### Price Chart

- [x] **CHART-01**: Line chart renders historical closing prices using Recharts with fixed pixel height (not percentage — avoids 0px prod build bug)
- [x] **CHART-02**: Default view is 1 month of daily closing prices
- [x] **CHART-03**: Time range toggle (1W / 1M / 3M / 6M / 1Y) updates the chart data on selection
- [x] **CHART-04**: Chart line is green when current price is above the period open price, red when below
- [x] **CHART-05**: Subtle gradient fill rendered under the chart line
- [x] **CHART-06**: Hover tooltip shows date and closing price
- [x] **CHART-07**: 52-week high and low displayed as reference lines on the chart
- [x] **CHART-08**: All Recharts components use `"use client"` directive

### Key Metrics Grid

- [x] **METR-01**: Metrics grid displays 8 cards: P/E Ratio, EPS (TTM), 52-Week High, 52-Week Low, Beta, Dividend Yield, Day Volume, Avg Volume
- [x] **METR-02**: Each metric card includes a plain-English one-line explanation of what the number means (e.g., "Investors pay $28.40 for every $1 of earnings")
- [x] **METR-03**: Missing metric values (null/undefined from Finnhub) display as "—" rather than 0 or crashing

### AI Analysis

- [x] **AI-01**: `/api/ai-analysis` route calls Claude claude-sonnet-4-6 with ticker, price, P/E, 52W range, and recent news headlines as context — no separate web search
- [x] **AI-02**: Claude response streams token-by-token via `ReadableStream` — not buffered before returning
- [x] **AI-03**: Prompt instructs Claude to return structured JSON: `{ bullCase: string[], bearCase: string[], verdict: string, newsSummaries: string[] }`
- [x] **AI-04**: Client-side JSON parser strips markdown fences before parsing and handles malformed JSON with a try/catch fallback
- [x] **AI-05**: `max_tokens` set to minimum 2048 to prevent truncation of the full analysis shape
- [x] **AI-06**: Bull case displays 3 specific, punchy sentences — green styling
- [x] **AI-07**: Bear case displays 3 specific, punchy sentences — red styling
- [x] **AI-08**: AI verdict displays as a single synthesis paragraph below the two cases
- [x] **AI-09**: Disclaimer shown below analysis: "AI-generated analysis for informational purposes only. Not financial advice."

### AI Loading State

- [x] **AIUX-01**: While Claude is generating, animated status messages cycle: "Searching recent news on [Company]..." → "Analyzing market conditions..." → "Building bull and bear cases..."
- [x] **AIUX-02**: AI section has its own client-side state machine: `idle | analyzing | streaming | complete | error`
- [x] **AIUX-03**: AI section triggers its fetch after Finnhub data resolves — not on page mount

### Analyst Sentiment

- [x] **SENT-01**: Analyst sentiment section displays buy/hold/sell breakdown from Finnhub recommendations using a Recharts donut or horizontal bar chart
- [x] **SENT-02**: Chart is color-coded: green for Buy, yellow for Hold, red for Sell
- [x] **SENT-03**: Plain-English summary displayed below chart: "Of [N] analysts covering this stock, [X] say Buy, [Y] say Hold, and [Z] say Sell."
- [x] **SENT-04**: Section shows most recent month's data only

### Earnings Snapshot

- [x] **EARN-01**: Earnings snapshot displays last 4 quarters with quarter label, expected EPS, and actual EPS
- [x] **EARN-02**: Each quarter shows a Beat / Miss / Met badge — green for beat, red for miss, gray for met
- [x] **EARN-03**: If earnings are within 30 days, a badge shows "Earnings in X days"
- [x] **EARN-04**: Section is hidden gracefully if no earnings data is available (no broken layout or empty state)

### News Feed

- [x] **NEWS-01**: News feed displays 5 most recent news items from Finnhub (last 30 days)
- [x] **NEWS-02**: Each news card shows: headline (truncated to 2 lines), source name, publication date, and AI-generated one-sentence summary — AI summary injected in Phase 3; placeholder slot in place
- [x] **NEWS-03**: Each news card links to the full article (opens in new tab)
- [x] **NEWS-04**: If fewer than 5 articles exist, shows "No recent news found" gracefully — no layout break
- [x] **NEWS-05**: News summaries come from the Claude AI analysis call (not a separate API call) — Phase 3

### UX & Polish

- [x] **UX-01**: Dashboard sections fade in progressively as data arrives — hero and chart first, AI analysis when ready
- [x] **UX-02**: Skeleton loaders display for each section while data is loading
- [x] **UX-03**: Invalid ticker shows a friendly error message: "We couldn't find data for [ticker]. Try a symbol like AAPL, TSLA, or NVDA."
- [x] **UX-04**: If Claude analysis fails, the data dashboard remains fully functional with a retry button for analysis only
- [x] **UX-05**: Mobile layout stacks all sections single column; price chart goes full width immediately after hero bar
- [x] **UX-06**: Market-closed state detected (Finnhub returns zero price) — UI shows last close price with a "Market Closed" indicator rather than $0.00
- [x] **UX-07**: Production build verified — Recharts heights set to fixed pixels (not percentage), all `"use client"` directives in place

## v2 Requirements

### Extended Features

- **V2-01**: Multi-ticker watchlist view — save and track multiple stocks
- **V2-02**: Portfolio mode — enter holdings, get combined dashboard view
- **V2-03**: Price alerts — notify when stock hits a target price
- **V2-04**: Comparison mode — two tickers side by side
- **V2-05**: Export to PDF — one-page stock brief
- **V2-06**: Dark mode
- **V2-07**: Vercel deployment with live public URL

## Out of Scope

| Feature | Reason |
|---------|--------|
| Real-time WebSocket price streaming | Finnhub free tier; adds complexity for zero research-tool benefit |
| Per-article AI news summaries as separate calls | Conflicts with sub-5s latency goal; main AI call already synthesizes news |
| Full financial statements (income, balance sheet, cash flow) | Free tier data gaps; retail investors don't read raw financials |
| Stock screener / filtering | Different product category entirely |
| User accounts / authentication | Fully stateless by design; no database |
| Portfolio / watchlist persistence | Requires database; v2 |
| Claude web search tool | Adds latency; Finnhub data provides sufficient context for analysis |
| Vercel deployment (v1) | Local-first; deploy when ready to publish |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SETUP-01 | Phase 1: Foundation | Complete |
| SETUP-02 | Phase 1: Foundation | Complete |
| SETUP-03 | Phase 1: Foundation | Complete |
| SETUP-04 | Phase 1: Foundation | Complete |
| SETUP-05 | Phase 1: Foundation | Complete |
| DATA-01 | Phase 1: Foundation | Pending |
| DATA-02 | Phase 1: Foundation | Pending |
| DATA-03 | Phase 1: Foundation | Complete |
| DATA-04 | Phase 1: Foundation | Pending |
| DATA-05 | Phase 1: Foundation | Complete |
| DASH-01 | Phase 2: Dashboard UI | Complete |
| DASH-02 | Phase 2: Dashboard UI | Complete |
| DASH-03 | Phase 2/3: Dashboard UI + AI Integration | Pending (Phase 3 AI rows) |
| DASH-04 | Phase 2: Dashboard UI | Complete |
| HERO-01 | Phase 2: Dashboard UI | Complete |
| HERO-02 | Phase 2: Dashboard UI | Complete |
| HERO-03 | Phase 2: Dashboard UI | Complete |
| HERO-04 | Phase 2: Dashboard UI | Complete |
| CHART-01 | Phase 2: Dashboard UI | Complete |
| CHART-02 | Phase 2: Dashboard UI | Complete |
| CHART-03 | Phase 2: Dashboard UI | Complete |
| CHART-04 | Phase 2: Dashboard UI | Complete |
| CHART-05 | Phase 2: Dashboard UI | Complete |
| CHART-06 | Phase 2: Dashboard UI | Complete |
| CHART-07 | Phase 2: Dashboard UI | Complete |
| CHART-08 | Phase 2: Dashboard UI | Complete |
| METR-01 | Phase 2: Dashboard UI | Complete |
| METR-02 | Phase 2: Dashboard UI | Complete |
| METR-03 | Phase 2: Dashboard UI | Complete |
| SENT-01 | Phase 2: Dashboard UI | Complete |
| SENT-02 | Phase 2: Dashboard UI | Complete |
| SENT-03 | Phase 2: Dashboard UI | Complete |
| SENT-04 | Phase 2: Dashboard UI | Complete |
| EARN-01 | Phase 2: Dashboard UI | Complete |
| EARN-02 | Phase 2: Dashboard UI | Complete |
| EARN-03 | Phase 2: Dashboard UI | Complete |
| EARN-04 | Phase 2: Dashboard UI | Complete |
| NEWS-01 | Phase 2: Dashboard UI | Complete |
| NEWS-02 | Phase 2/3: Dashboard UI + AI Integration | Pending (AI summary is Phase 3) |
| NEWS-03 | Phase 2: Dashboard UI | Complete |
| NEWS-04 | Phase 2: Dashboard UI | Complete |
| NEWS-05 | Phase 3: AI Integration | Complete |
| AI-01 | Phase 3: AI Integration | Complete |
| AI-02 | Phase 3: AI Integration | Complete |
| AI-03 | Phase 3: AI Integration | Complete |
| AI-04 | Phase 3: AI Integration | Complete |
| AI-05 | Phase 3: AI Integration | Complete |
| AI-06 | Phase 3: AI Integration | Complete |
| AI-07 | Phase 3: AI Integration | Complete |
| AI-08 | Phase 3: AI Integration | Complete |
| AI-09 | Phase 3: AI Integration | Complete |
| AIUX-01 | Phase 3: AI Integration | Complete |
| AIUX-02 | Phase 3: AI Integration | Complete |
| AIUX-03 | Phase 3: AI Integration | Complete |
| UX-01 | Phase 4: Polish & Production | Complete |
| UX-02 | Phase 4: Polish & Production | Complete |
| UX-03 | Phase 4: Polish & Production | Complete |
| UX-04 | Phase 4: Polish & Production | Complete |
| UX-05 | Phase 4: Polish & Production | Complete |
| UX-06 | Phase 4: Polish & Production | Complete |
| UX-07 | Phase 4: Polish & Production | Complete |

**Coverage:**
- v1 requirements: 61 total
- Mapped to phases: 61
- Unmapped: 0

**Note:** Original count of 52 was incorrect. Actual count is 61 requirements across 12 categories (SETUP×5, DATA×5, DASH×4, HERO×4, CHART×8, METR×3, SENT×4, EARN×4, NEWS×5, AI×9, AIUX×3, UX×7).

---
*Requirements defined: 2026-05-20*
*Last updated: 2026-05-20 after roadmap creation — traceability expanded to individual requirement rows, count corrected to 61*
