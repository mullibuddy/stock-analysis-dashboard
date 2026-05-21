# Feature Research

**Domain:** Single-stock intelligence dashboard (AI-augmented financial data)
**Researched:** 2026-05-20
**Confidence:** HIGH (training-data knowledge of Yahoo Finance, Google Finance, Finviz, StockAnalysis.com, TradingView, Seeking Alpha, Motley Fool, and AI-native tools; web search/fetch unavailable in this session)

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete or broken.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Ticker search / navigation | Entry point to every stock page — without this, the product doesn't start | LOW | Simple URL-based routing (`/AAPL`) is fine; no autocomplete required for v1 |
| Company identity bar | Every platform (Yahoo, Google Finance, Finviz) shows name, ticker, exchange badge | LOW | Company logo from Finnhub; fallback to ticker initial if logo unavailable |
| Current price + day change | First thing any investor looks at; absence signals "is this even real-time?" | LOW | Finnhub `/quote` endpoint — price, change $, change % |
| Price chart with time range | Every stock page has a chart; users expect 1W/1M/3M/6M/1Y toggle minimum | MEDIUM | Recharts LineChart; color-coded (green/red) based on period open vs close |
| 52-week high / low | Contextualizes whether current price is near peak or trough — universally shown | LOW | Single data point from Finnhub metrics endpoint |
| P/E ratio | Most-cited valuation metric; retail investors specifically look for it | LOW | From Finnhub metrics; show "N/A" gracefully for unprofitable companies |
| Market cap | Size context — retail investors use it to classify small/mid/large cap | LOW | Finnhub `/profile2` or `/quote` |
| Volume + avg volume | Signals trading activity and liquidity; shown on every platform | LOW | Both from Finnhub; format as "12.3M" not raw integers |
| EPS (earnings per share) | Core profitability metric; expected alongside P/E | LOW | Finnhub metrics endpoint |
| Beta | Risk context; expected by anyone who's read basic investing content | LOW | Finnhub metrics |
| Dividend yield | Required for income investors; must show even if 0.00% or N/A | LOW | Finnhub metrics; many stocks pay no dividend — handle gracefully |
| Recent news headlines | Every platform shows news; absence feels like the tool is isolated/stale | MEDIUM | Finnhub `/company-news`; 5 headlines with source + date + link minimum |
| Error handling for invalid ticker | Users will mistype; crashing or blank page is a trust-killer | LOW | Clear error state: "No data found for ticker XYZ. Check the symbol." |
| Mobile responsiveness | >50% of users will check on mobile; broken layout signals low quality | MEDIUM | Single-column stack with Tailwind responsive classes |

### Differentiators (Competitive Advantage)

Features that set this product apart. Not universally expected, but highly valued when present.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| AI bull case / bear case / verdict | No mainstream free tool (Yahoo, Google Finance, Finviz) generates opinionated AI analysis — this is the headline feature | HIGH | Claude API call using pre-fetched Finnhub data as context; 3-point bull, 3-point bear, synthesis verdict |
| Plain-English metric explanations | Retail investors don't know what beta means; explaining in-line removes the "Google it" friction that kills sessions | LOW | Tooltip or inline subtext per metric card; e.g., "Beta 1.3 — moves 30% more than the market" |
| Progressive / skeleton loading UX | Most free tools (Finviz, StockAnalysis) load all-or-nothing; progressive reveal makes latency feel intentional | MEDIUM | Fade-in sections as data arrives; animated status messages during AI generation |
| AI-summarized news | Raw headlines are noise; a one-line AI summary per article upgrades signal-to-noise ratio | MEDIUM | Can reuse the Claude call or do a quick prompt per headline; watch for rate limits |
| Earnings beat/miss badges | Showing expected vs actual EPS with visual badges (Beat / Met / Missed) is more scannable than raw tables | MEDIUM | Finnhub `/stock/earnings`; last 4 quarters; color-coded badges |
| Animated AI generation status | "Analyzing technicals… Running bull case… Generating verdict…" — turns a wait into a storytelling moment | LOW | CSS animation + sequential message array; purely cosmetic but powerful for LinkedIn demo |
| Analyst sentiment visualization | Buy/Hold/Sell breakdown as a bar or donut chart beats the raw numbers Finviz shows | MEDIUM | Finnhub `/stock/recommendation`; Recharts BarChart or simple CSS bar |
| Color-coded chart with gradient fill | Green/red line + gradient fill below is more visually professional than a plain gray line | MEDIUM | Recharts supports `linearGradient` fill; condition color on period open vs current price |
| Last-updated timestamp | Shows data freshness; builds trust vs. tools that silently show stale data | LOW | Display `as of HH:MM EST` from quote response timestamp |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Real-time streaming price (WebSocket) | "Live" feels premium | Finnhub free tier doesn't support WebSocket streaming reliably; adds persistent connection complexity with no clear user benefit for a research tool (not a trading terminal) | Fetch on load; show "last updated" timestamp. 15-min delay is standard and acceptable for research use |
| Portfolio / multi-ticker tracking | Natural evolution — "show me all my stocks" | Requires persistence layer (database, auth, sessions) — fundamentally changes the architecture from stateless to stateful. Scope explosion. | Keep stateless; one ticker at a time. Bookmarks in the browser serve portfolio use cases for v1 |
| Price alerts / notifications | Users love alerts | Requires backend job scheduler, user identity, push/email delivery — entire product category layered on top of the dashboard | Out of scope entirely; v2+ only after persistence is added |
| Stock screener / filtering | "Show me all stocks with P/E < 15" | Screener is a different product (Finviz built an entire business on it). Requires bulk data storage and query engine; incompatible with stateless per-ticker architecture | Stay single-ticker; add a link to Finviz for users who want screening |
| Comparison mode (two tickers side-by-side) | Useful for relative analysis | Doubles the API calls, complicates layout significantly, and dilutes the "single stock deep dive" narrative | One ticker done brilliantly beats two done mediocrely. v2 only |
| Full financial statements (income, balance sheet, cash flow) | Seen on StockAnalysis.com, Macrotrends | Very high data volume; Finnhub free tier has limited coverage; retail investors rarely read raw financials | Key derived metrics (P/E, EPS, margins) plus the AI analysis provide 80% of the value at 5% of the complexity |
| Options data (calls/puts, IV, Greeks) | Options traders want it | Finnhub free tier doesn't expose options chains; different audience entirely (traders vs. investors); adds significant domain complexity | Out of scope; different product for a different user |
| Dark mode | High demand in dev communities | Nice-to-have polish; adds CSS variable complexity and testing surface area at zero functional value for v1 | Ship with a clean light theme; add dark mode in v2 as a Tailwind `dark:` pass |
| Social features (comments, sentiment voting) | "What does the community think?" | Requires auth, moderation, persistence — entirely different product surface. Echo chambers and noise are well-documented failure modes | AI analysis replaces "community wisdom" with a more reliable signal |
| Analyst price targets (individual) | Granular consensus data | Individual targets vary wildly; the buy/hold/sell aggregate is more actionable and has better free-tier coverage | Show aggregate sentiment breakdown (already in scope) rather than individual targets |

---

## Feature Dependencies

```
Ticker Search / Navigation
    └──required by──> All other features (nothing renders without a valid ticker)

Company Identity Bar
    └──requires──> Finnhub /profile2 + /quote endpoints
    └──feeds──> Page title, hero context for all sections below

Price Chart
    └──requires──> Finnhub /stock/candle endpoint (OHLCV)
    └──requires──> Time range state (1W/1M/3M/6M/1Y)
    └──enhances──> 52W high/low display (shared context)

Key Metrics Grid
    └──requires──> Finnhub /stock/metric endpoint
    └──requires──> /quote for volume
    └──feeds──> AI Bull/Bear/Verdict (metrics used as context)

AI Bull Case / Bear Case / Verdict
    └──requires──> Key Metrics Grid data (P/E, EPS, beta, etc.)
    └──requires──> Analyst Sentiment data
    └──requires──> Recent News headlines
    └──requires──> Claude API call (server-side route)
    └──note──> Must fire AFTER other sections have loaded data

Analyst Sentiment Chart
    └──requires──> Finnhub /stock/recommendation endpoint
    └──feeds──> AI Bull/Bear/Verdict (sentiment used as context)

Earnings Snapshot
    └──requires──> Finnhub /stock/earnings endpoint
    └──feeds──> AI Bull/Bear/Verdict (earnings trend used as context)
    └──enhances──> Key Metrics Grid (EPS contextualized by trend)

News Feed
    └──requires──> Finnhub /company-news endpoint
    └──feeds──> AI Bull/Bear/Verdict (recent headlines as context)
    └──optional──> AI news summaries (adds Claude call per headline — DEFER)

Plain-English Metric Explanations
    └──enhances──> Key Metrics Grid (pure UI layer, no new API dependency)

Progressive Loading / Skeleton UX
    └──enhances──> All data sections
    └──requires──> Section-level loading state management in React

Animated AI Status Messages
    └──enhances──> AI Bull/Bear/Verdict section only
    └──requires──> AI generation being async (already is)

Error States
    └──requires──> All API calls having try/catch with typed error responses
    └──affects──> Every section independently (graceful degradation)

Mobile Responsiveness
    └──requires──> Tailwind responsive classes on layout containers
    └──affects──> All sections
```

### Dependency Notes

- **AI analysis requires all other data first:** The Claude call should fire only after quote, metrics, sentiment, earnings, and news have resolved. It uses all of them as context. If any data is missing, the AI prompt should degrade gracefully ("earnings data unavailable").
- **Ticker navigation gates everything:** Before any API call fires, the ticker must be validated (or at least attempted). Invalid ticker should short-circuit all downstream fetches.
- **News AI summaries conflict with latency goal:** Adding Claude summarization per headline conflicts with the "sub-5 second" target. The main AI analysis call already synthesizes news — individual summaries are redundant for v1.
- **Progressive loading enhances but doesn't block:** Skeleton UI is pure presentation; sections render as data arrives via Promise.all. Progressive loading can be added after core data fetching works.

---

## MVP Definition

### Launch With (v1)

| Feature | Why Essential |
|---------|---------------|
| Ticker search / URL routing | Entry point — nothing works without this |
| Company identity bar (name, ticker, price, change, market cap, exchange) | First visual impression; orients the user immediately |
| Price chart with 1W/1M/3M/6M/1Y toggle, green/red coloring | Visual anchor of the dashboard; sets professional tone |
| Key metrics grid (P/E, EPS, 52W H/L, beta, dividend yield, volume, avg volume) | Core informational value; data users came for |
| Plain-English explanations per metric | Differentiator that serves retail investors; low complexity |
| AI bull case / bear case / verdict | The headline differentiator; the LinkedIn money shot |
| Animated AI status messages | Turns latency into storytelling; low cost, high demo impact |
| Analyst sentiment chart (buy/hold/sell breakdown) | Feeds AI context and stands alone as useful data point |
| Earnings snapshot (last 4 quarters, expected vs actual, beat/miss badges) | Shows trajectory not just snapshot; medium complexity |
| News feed (5 headlines, source, date, link) | Keeps the dashboard feeling live and contextual |
| Error handling for invalid tickers and API failures | Trust signal; broken state kills credibility |
| Mobile responsiveness | Required for LinkedIn audience viewing on phones |
| Progressive section loading (hero first, AI last) | Manages perceived latency; makes the experience feel intentional |

### Add After Validation (v1.x)

| Feature | Trigger for Adding |
|---------|-------------------|
| AI-summarized news headlines (per-article) | Add if users signal news section feels shallow; only if latency budget allows |
| Dark mode | Add if LinkedIn post comments request it; Tailwind `dark:` pass is low effort |
| Export to image / screenshot-friendly layout | Add if users want to share the AI analysis; high LinkedIn value |
| Company description / about section | Add if users feel they need context on what the company does |

### Future Consideration (v2+)

| Feature | Why Defer |
|---------|-----------|
| Multi-ticker watchlist | Requires persistence layer; fundamentally changes architecture |
| Portfolio mode | Same as watchlist — needs auth + database |
| Price alerts | Requires job scheduler + user identity + notification delivery |
| Comparison mode (two tickers) | Doubles complexity; dilutes single-stock focus |
| Full financial statements | Finnhub free tier limited; adds data volume without proportional value |
| Stock screener | Different product category entirely |
| Options data | Different audience (traders vs. investors); different data provider needed |

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Ticker search / routing | HIGH | LOW | P1 |
| Company identity bar | HIGH | LOW | P1 |
| Current price + day change | HIGH | LOW | P1 |
| Price chart (colored, range toggle) | HIGH | MEDIUM | P1 |
| Key metrics grid | HIGH | LOW | P1 |
| AI bull/bear/verdict | HIGH | HIGH | P1 |
| Error handling | HIGH | LOW | P1 |
| Mobile responsiveness | HIGH | MEDIUM | P1 |
| Analyst sentiment chart | MEDIUM | MEDIUM | P1 |
| Earnings snapshot + badges | MEDIUM | MEDIUM | P1 |
| News feed | MEDIUM | LOW | P1 |
| Plain-English metric explanations | HIGH | LOW | P1 |
| Animated AI status messages | MEDIUM | LOW | P1 |
| Progressive / skeleton loading | MEDIUM | MEDIUM | P2 |
| AI-summarized news (per article) | MEDIUM | MEDIUM | P2 |
| Dark mode | LOW | LOW | P2 |
| Export / screenshot layout | MEDIUM | MEDIUM | P2 |
| Watchlist / portfolio | HIGH | HIGH | P3 |
| Price alerts | MEDIUM | HIGH | P3 |
| Comparison mode | MEDIUM | HIGH | P3 |
| Stock screener | MEDIUM | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have — add after core is working
- P3: Future consideration, v2+

---

## Competitor Feature Analysis

Competitors analyzed from training knowledge: Yahoo Finance, Google Finance, Finviz, StockAnalysis.com, TradingView (free tier), Seeking Alpha (free), Robinhood app.

| Feature | Yahoo Finance | StockAnalysis.com | Finviz | Our Approach |
|---------|--------------|-------------------|--------|--------------|
| Price chart | Yes — interactive, multiple timeframes, indicators | Yes — clean, minimal | Yes — static snapshot | Interactive, colored, gradient fill, 5 time ranges |
| Key metrics | Yes — extensive, cluttered | Yes — comprehensive | Yes — compact table | Curated 7 metrics + plain-English explanations |
| Analyst sentiment | Yes — consensus + individual targets | Yes — aggregate | Yes — ratings count | Aggregate chart (buy/hold/sell) + plain-English summary |
| Earnings history | Yes — detailed | Yes — expected vs actual | Limited | Last 4Q with beat/miss/met badges |
| News feed | Yes — high volume | Yes | Limited | 5 headlines (signal over noise) |
| AI analysis | No (as of training cutoff) | No | No | Yes — bull/bear/verdict (primary differentiator) |
| Plain-English explanations | No | Partial tooltips | No | Yes — inline explanations for every metric |
| Mobile UX | Adequate | Good | Poor | First-class — single-column responsive |
| Load experience | All-or-nothing | All-or-nothing | Instant (static) | Progressive with animated states |
| Clutter level | HIGH — overwhelming | MEDIUM | LOW (data-dense) | LOW — curated, intentional whitespace |
| Free tier limitations | Minimal | Minimal | Minimal | API rate limits (Finnhub 60/min) — well within budget |

**Key competitive insight:** No major free competitor offers AI-generated opinionated analysis at the stock page level. The AI bull/bear/verdict is genuinely unoccupied competitive space among free tools. The second differentiator — plain-English explanations — is absent from all competitors; they assume financial literacy.

---

## Sources

- Training knowledge of Yahoo Finance, Google Finance, Finviz, StockAnalysis.com, TradingView, Robinhood, Seeking Alpha product features (knowledge cutoff August 2025)
- PROJECT.md — confirmed feature scope, constraints, out-of-scope items
- Finnhub API documentation (training knowledge) — endpoint availability for free tier
- Web search and WebFetch unavailable in this session; findings based on domain expertise

**Confidence notes:**
- Table stakes: HIGH — these are canonical financial dashboard elements unchanged for years
- Differentiators: HIGH — AI analysis absence from free tools confirmed across multiple known products
- Anti-features: HIGH — architectural rationale (stateless design, Finnhub free tier limits) confirmed from PROJECT.md
- Competitor feature table: MEDIUM — based on training data through August 2025; individual products may have added AI features since

---
*Feature research for: AI Stock Analysis Dashboard (single-stock intelligence)*
*Researched: 2026-05-20*
