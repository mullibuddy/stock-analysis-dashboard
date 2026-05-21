# Stack Research

**Domain:** Financial data dashboard with AI analysis layer (single-stock intelligence)
**Researched:** 2026-05-20
**Confidence:** HIGH — all versions verified against live npm registry; no web-only sources used for critical claims

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 14.2.35 | React framework, routing, API routes | Spec-mandated. App Router provides server components for secure API key handling. `/api` routes for Finnhub + Claude calls keep both keys out of the client entirely. 14.x is stable, battle-tested, and Vercel-native. Latest Next.js (v16) is available but would require migrating away from the spec's App Router patterns — not worth the disruption for this scope. |
| React | 18.3.1 | UI rendering | Required by Next.js 14. React 19 is available but Next.js 14 peerdeps declare `^18.2.0`. Stay on 18.3.1 to avoid any SSR/hydration edge cases that React 19 introduces with the new compiler. |
| TypeScript | 5.8+ (use `latest`) | Type safety | Critical for Finnhub API responses — all 7 endpoints return different shapes. TypeScript prevents bugs when mapping candle arrays, earnings objects, and recommendation counts. |
| Tailwind CSS | 3.4.19 | Utility-first CSS | Spec-mandated. Use v3, NOT v4 (v4 released 2025, has breaking config changes — no `tailwind.config.js`, new CSS-based config syntax). v3 is stable, has full PostCSS integration, and the entire ecosystem of examples and templates targets v3. |

### AI & Data Layer

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| `@anthropic-ai/sdk` | 0.97.1 | Claude API client | Official SDK. Updated daily (published 2026-05-19). Supports native streaming via `.stream()` and async iteration. Use this directly — NOT the Vercel AI SDK wrapper — because (a) you're not using structured streaming UI components, and (b) the direct SDK gives you full control over the prompt + response parsing. |
| `finnhub` (npm) | 2.0.14 | Finnhub market data client | Official JS SDK. Published 2026-04-21, actively maintained. Provides typed methods for all 7 endpoints you need: `quote`, `companyProfile2`, `stockCandles`, `recommendationTrends`, `companyNews`, `companyBasicFinancials`, `companyEarnings`. Raw `fetch` to the REST API is a valid alternative (see below), but the SDK handles auth headers and URL construction. |
| Recharts | 3.8.1 | SVG charts in React | Spec-mandated. Supports React 16–19. Use `LineChart` for price chart (with `Area` for gradient fill), `BarChart` for earnings snapshot, and `PieChart` or `BarChart` for analyst sentiment. Active: published 2026-03-25. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `clsx` | 2.1.1 | Conditional className construction | Use on every component that has state-driven colors (green/red for price change, beat/miss badges). Do not manually concatenate template literals for conditional classes. |
| `tailwind-merge` | 3.6.0 | Merge Tailwind classes safely | Use alongside `clsx` when component props can override base styles. Prevents duplicate Tailwind class conflicts (e.g., `text-emerald-500` and `text-red-500` both present). |
| `lucide-react` | 1.16.0 | Icon set | Clean geometric icons matching the spec's aesthetic. Use for: ticker search icon, trend arrows, info tooltips on metric cards, external link on news cards. Tree-shakable — only bundles icons you import. |
| `date-fns` | 4.2.1 | Date formatting | Use for chart x-axis labels, news timestamps, and earnings quarter labels. Lighter than `moment` (tree-shakable). Use `format()` for display and `subDays()`/`subMonths()` for time range calculations. |
| `zod` | 4.4.3 | Runtime type validation | Use to validate AI JSON response from Claude. The spec has Claude return a strict JSON schema — `zod.parse()` at the API route catches malformed responses before they reach the UI. Required by `@anthropic-ai/sdk` and Vercel AI SDK as a peer dep anyway. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| ESLint (bundled with Next.js) | Code quality | `next lint` is pre-configured. Add `@typescript-eslint` rules. |
| PostCSS + autoprefixer | Tailwind CSS processing | Required by Tailwind v3. Versions: `postcss@8.5.15`, `autoprefixer@10.5.0`. Installed automatically by `create-next-app` with Tailwind template. |
| `@types/node`, `@types/react`, `@types/react-dom` | TypeScript type definitions | Install as dev deps. Match React version (18.x types). |

---

## Installation

```bash
# Scaffold with Next.js 14, TypeScript, Tailwind (use --no-tailwind if you want manual control)
npx create-next-app@14 stock-analysis-dashboard \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir=false \
  --import-alias "@/*"

cd stock-analysis-dashboard

# Core API + AI dependencies
npm install @anthropic-ai/sdk@0.97.1 finnhub@2.0.14 recharts@3.8.1

# Recharts requires react-is — pin to match React 18
npm install react-is@18.3.1

# Supporting utilities
npm install clsx@2.1.1 tailwind-merge@3.6.0 lucide-react@1.16.0 date-fns@4.2.1 zod@4.4.3

# Dev dependencies (types)
npm install -D @types/node @types/react@18 @types/react-dom@18
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| `@anthropic-ai/sdk` (direct) | Vercel AI SDK (`ai` + `@ai-sdk/anthropic`) | Use Vercel AI SDK if you want `useChat` / `useCompletion` React hooks for chat-style streaming UI. For this project, you're fetching structured JSON from Claude once per ticker — the direct SDK is simpler and has zero abstraction overhead. |
| Next.js 14.2.35 | Next.js 15 or 16 (latest) | Use latest Next.js if starting a greenfield project with no spec constraints. For this project, the spec says 14 and the patterns (App Router, API routes, `"use client"`) are identical — upgrading adds risk with no benefit. |
| Tailwind CSS 3.4.19 | Tailwind CSS 4.x | Use Tailwind v4 for new projects in late 2026+. For now: v4 removes `tailwind.config.js`, changes the PostCSS plugin name, and drops JIT-by-default (was already default in v3). All ecosystem templates, shadcn/ui, and Next.js templates still target v3. |
| Recharts | Chart.js / react-chartjs-2 | Use Chart.js if you need canvas-based rendering (PDF export, very large datasets). For this dashboard's use case (price line chart, earnings bar chart, analyst donut), Recharts SVG is lighter, composable, and has better TypeScript types. |
| Recharts | Tremor | Use Tremor if you want a pre-built financial dashboard component library. For this project, Tremor's aesthetic may conflict with the custom Bloomberg-meets-Notion design spec; Recharts gives full control. |
| `finnhub` SDK | Raw `fetch` to Finnhub REST API | Use raw `fetch` if you want zero dependencies and full control over request parameters. The SDK is a thin wrapper — either choice is fine. Raw fetch is slightly easier to read in `Promise.all` with typed response shapes from `types/finnhub.ts`. |
| `date-fns` | `dayjs` | Use `dayjs` if bundle size is critical (smaller than date-fns v4 tree-shaken). For this project the difference is negligible and `date-fns` has better TypeScript support. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `moment.js` | 300KB+ bundle, no tree-shaking, officially in maintenance-only mode since 2020 | `date-fns@4.x` — same API feel, fully tree-shakable |
| Tailwind CSS v4 | Config syntax breaking change from v3 (no `tailwind.config.js`). `create-next-app` still scaffolds v3. Mixing up v3/v4 syntax is a silent failure — utilities silently stop working. | Tailwind CSS 3.4.19 |
| `claude-sonnet-4-20250514` (model ID in original spec) | The original build spec references this model ID — it is outdated/incorrect. The correct model ID is `claude-sonnet-4-6`. The PROJECT.md already has the right ID. | `claude-sonnet-4-6` |
| `pages/` Router | Spec calls for App Router. Do not mix — `pages/` and `app/` have different data fetching patterns. `create-next-app` will scaffold App Router by default with `--app` flag. | App Router (`app/`) |
| Direct `fetch` to Anthropic REST API (without SDK) | The SDK handles auth headers, streaming protocol, retry logic, and TypeScript types. Rolling your own Anthropic client is unnecessary complexity. | `@anthropic-ai/sdk` |
| `react-query` / `SWR` | This project is stateless with no client-side refetching. All data fetches are one-shot per ticker navigation. Adding a caching layer introduces complexity with no benefit. | Plain `useEffect` + `useState` or Next.js `fetch` in Server Components |
| Environment variables without `NEXT_PUBLIC_` prefix on client | Any `FINNHUB_API_KEY` or `ANTHROPIC_API_KEY` without `NEXT_PUBLIC_` is server-only in Next.js — this is the correct behavior. Never add `NEXT_PUBLIC_` prefix to these keys. | Server-side API routes only — already correct per spec |
| `react-is` installed separately at latest | Recharts 3.x requires `react-is` as a peer dep. Install it pinned to match your React version (`18.3.1`) or let npm resolve it. Installing latest `react-is` (which tracks React 19) can cause unexpected behavior. | `npm install react-is@18.3.1` alongside Recharts |

---

## Stack Patterns by Variant

**For Recharts in Next.js App Router:**
- Add `"use client"` directive to any component that imports Recharts (`PriceChart.tsx`, `AnalystSentiment.tsx`, `EarningsSnapshot.tsx`)
- Recharts uses SVG + browser APIs — it cannot render in Server Components
- Wrap in a parent `<Suspense>` boundary in the page to show skeleton loaders while the client component hydrates

**For Claude streaming (AI section progressive loading):**
- Use `@anthropic-ai/sdk` streaming: `client.messages.stream({...}).on('text', callback)`
- In the Next.js API route, return a `ReadableStream` via `new Response(stream)`
- On the client, consume with `fetch` + `response.body.getReader()` and update state incrementally
- This is NOT the Vercel AI SDK pattern — you're using the direct SDK and a manual stream reader
- The spec's animated status messages ("Searching recent news...", "Analyzing market conditions...") should be time-based fake progress on the client, not tied to actual stream events, since Claude returns the full JSON at once rather than streaming partial JSON

**For Finnhub parallel fetching:**
- Place the `Promise.all` in the Next.js API route (`/api/stock-data`), not in client components
- The route runs on the server — Finnhub API key stays server-side
- Return a single typed response object to the client with all 7 data shapes merged

**For the color-responsive price chart:**
- Determine the period's opening price on the server when constructing candle data
- Pass `isPositive: boolean` as a prop to `PriceChart.tsx`
- Use Recharts `LinearGradient` in `<defs>` with dynamic `stopColor` based on the prop
- Do NOT compute the color inside the Recharts SVG data — it will cause hydration mismatches

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| `next@14.2.35` | `react@18.3.1`, `react-dom@18.3.1` | Peerdeps require `^18.2.0`. React 19 is NOT compatible with Next.js 14. |
| `recharts@3.8.1` | `react@^16.8 \|\| ^17 \|\| ^18 \|\| ^19` | Confirmed from peerdeps. Works with React 18 without issues. |
| `react-is@18.3.1` | `recharts@3.8.1` | Must match installed React version. Recharts uses react-is internally for type checking. |
| `tailwindcss@3.4.19` | `postcss@8.x`, `autoprefixer@10.x` | v3 requires PostCSS plugin as separate install. Do NOT mix with Tailwind v4 PostCSS plugin (`@tailwindcss/postcss`). |
| `@anthropic-ai/sdk@0.97.1` | `zod@^3.25.0 \|\| ^4.0.0` | Zod is a peer dep. Use Zod 4.x (`zod@4.4.3`) — compatible with both the SDK and the Vercel AI SDK if you add it later. |
| `date-fns@4.x` | Any modern Node.js | v4 changed some function signatures from v3 (e.g., `parse` requires explicit format). Do not follow v3 examples without checking. |

---

## Critical Model ID Note

The original build spec (`stock-analysis-dashboard-spec.md`) references `claude-sonnet-4-20250514` as the model ID. This is incorrect — it is an old/draft format. The `PROJECT.md` already has the correct ID: **`claude-sonnet-4-6`**.

Use `claude-sonnet-4-6` in all Anthropic API calls. This is the model running the current session and is confirmed correct as of 2026-05-20.

---

## Sources

- npm registry (`npm show [package] version`) — versions verified live 2026-05-20
  - `next`: 14.2.35 (latest 14.x), 16.2.6 (latest overall)
  - `react`: 18.3.1 (latest 18.x), 19.2.6 (latest overall)
  - `recharts`: 3.8.1, published 2026-03-25
  - `finnhub`: 2.0.14, published 2026-04-21
  - `@anthropic-ai/sdk`: 0.97.1, published 2026-05-19
  - `tailwindcss`: 4.3.0 (latest), 3.4.19 (latest v3)
  - `typescript`: 6.0.3 (latest), use `latest` in devDeps
  - `zod`: 4.4.3
  - `clsx`: 2.1.1, `tailwind-merge`: 3.6.0, `lucide-react`: 1.16.0
  - `date-fns`: 4.2.1
  - `ai` (Vercel AI SDK): 6.0.188, `@ai-sdk/anthropic`: 3.0.78
- `recharts` npm readme — confirmed `react-is` peer dep requirement and SVG/browser rendering (requires `"use client"`)
- `@anthropic-ai/sdk` peerDeps — confirmed `zod ^3.25.0 || ^4.0.0`
- Next.js 14 peerDeps — confirmed `react ^18.2.0` (React 19 not compatible with Next.js 14)

---

*Stack research for: AI Stock Analysis Dashboard (single-stock intelligence, Next.js + Finnhub + Claude)*
*Researched: 2026-05-20*
