# AI Stock Analysis Dashboard

A real-time stock research dashboard built with Next.js 14 and Claude AI. Enter any ticker symbol to get instant fundamentals, a 52-week price range visualization, analyst sentiment, recent earnings, and an AI-generated bull/bear analysis with per-article news summaries — all streamed live.

![Hero and Key Metrics](docs/screenshot-hero-metrics.png)

## Features

- **Live stock data** — price, daily change, market cap, P/E, EPS, beta, dividend yield, and volume via Finnhub
- **52-Week Range Bar** — visual price position between the 52-week low and high with percentage markers
- **AI Bull/Bear Analysis** — Claude streams a structured bull case, bear case, and verdict in real time
- **Analyst Sentiment** — consensus recommendation breakdown (strong buy → strong sell)
- **Earnings Snapshot** — last 4 quarters of EPS actual vs. estimate with surprise percentage

![AI Analysis and Analyst Sentiment](docs/screenshot-ai-analysis.png)

- **News Feed with AI Summaries** — recent headlines with a one-sentence AI summary per article
- **Market-closed detection** — shows previous close price and an amber "Market Closed" badge after hours
- **Content-shaped skeleton loaders** — each section pulses in the shape of its real content while data loads
- **Fade-in animations** — every section animates in smoothly once data arrives
- **Mobile responsive** — clean layout from 375px to full desktop

![News Feed with AI Summaries](docs/screenshot-news.png)

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router, Server Components, Suspense streaming) |
| AI | Anthropic Claude via `@anthropic-ai/sdk` |
| Stock Data | Finnhub REST API |
| Styling | Tailwind CSS v3 |
| Language | TypeScript |
| Testing | Vitest |

## Getting Started

### Prerequisites

- Node.js 18+
- A [Finnhub](https://finnhub.io) API key (free tier works)
- An [Anthropic](https://console.anthropic.com) API key

### Setup

```bash
git clone https://github.com/mullibuddy/stock-analysis-dashboard.git
cd stock-analysis-dashboard
npm install
```

Create a `.env.local` file in the project root:

```env
FINNHUB_API_KEY=your_finnhub_key_here
ANTHROPIC_API_KEY=your_anthropic_key_here
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and search for any ticker (e.g. `AAPL`, `NVDA`, `TSLA`).

### Test

```bash
npm test
```

## Project Structure

```
src/
  app/
    dashboard/[ticker]/   # Dynamic stock page (server component)
    api/ai-analysis/      # Streaming Claude API route
  components/dashboard/
    HeroSection           # Ticker name, price, change, market cap
    MetricsGrid           # 52W range bar + key metrics cards
    AIAnalysisSection     # Streaming bull/bear/verdict client component
    AnalystSentiment      # Recommendation consensus donut chart
    EarningsSnapshot      # Quarterly EPS actual vs. estimate
    NewsFeed              # Headlines + AI summaries
  lib/
    finnhub.ts            # All Finnhub API fetches
    range-utils.ts        # 52W range math helpers
    parse-ai.ts           # Claude response parsing
```

## Architecture Notes

Data fetching uses a single `buildStockPayload` Promise passed through Suspense boundaries — all API calls fire in parallel, and each UI section renders independently as its data resolves. The AI analysis is initiated client-side on demand so it doesn't block the initial page load.

The `AIAndNewsBlock` client component holds the `summaries` state that flows from `AIAnalysisSection` (which generates them) down into `NewsFeed` (which displays them) — keeping server/client boundaries clean.

## Built With

This project was built as part of the **Vibe Built Series** on LinkedIn — documenting the process of shipping real projects with AI-assisted development.
