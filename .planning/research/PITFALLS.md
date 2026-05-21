# Pitfalls Research

**Domain:** AI-powered financial data dashboard (Next.js 14 App Router + Finnhub + Claude API + Recharts)
**Researched:** 2026-05-20
**Confidence:** MEDIUM-HIGH (Next.js from official docs verified 2026-05-19; Finnhub/Claude/Recharts from deep training-data knowledge — flag for spot-check during Phase 1)

---

## Critical Pitfalls

### Pitfall 1: Promise.all Fails Silently When Any Finnhub Endpoint Returns Non-200

**What goes wrong:**
The plan calls for firing all 7 Finnhub endpoints in parallel via `Promise.all`. If any single endpoint fails (rate limit, bad ticker, endpoint not available on free tier, network blip), `Promise.all` rejects the entire settled array and every section of the dashboard goes blank — including sections whose data came back successfully. The user sees a total failure instead of partial success.

**Why it happens:**
`Promise.all` short-circuits on the first rejection. Developers assume a bad ticker returns a graceful empty object — but Finnhub returns 403, 429, or a body like `{"error":"You don't have access to this resource."}` that parses as a non-error response body. The code unwraps `.json()` successfully but throws when accessing `data.c` (current price) on an error object.

**How to avoid:**
Replace `Promise.all` with `Promise.allSettled`. Wrap each Finnhub fetch in a typed helper that returns `{ ok: true, data }` or `{ ok: false, error }`. Each section renders independently with its own error state. A failed earnings call does not prevent the price chart from rendering.

```typescript
const results = await Promise.allSettled([
  fetchQuote(ticker),
  fetchProfile(ticker),
  fetchMetrics(ticker),
  // ...
])
// Each result is { status: 'fulfilled', value } | { status: 'rejected', reason }
```

**Warning signs:**
- Any single ticker lookup results in a completely blank dashboard
- Console shows `UnhandledPromiseRejectionWarning` during development
- Demo works for AAPL but fails silently for a less-covered ticker

**Phase to address:** Phase 1 (Finnhub data layer) — build the `Promise.allSettled` wrapper before any UI is built. Retrofitting this after sections are wired to data is costly.

---

### Pitfall 2: Finnhub Free Tier Returns Empty/Null Data for Valid Tickers During Market Hours

**What goes wrong:**
Finnhub's free tier silently returns empty or zeroed fields for data it doesn't provide — not 403 errors. The quote endpoint (`/quote`) returns `{ c: 0, d: 0, dp: 0, h: 0, l: 0, o: 0, pc: 0, t: 0 }` for extended-hours or weekend requests on some instruments. Metrics like P/E, beta, and dividend yield return `null`. The hero bar shows "$0.00 (0.00%)" and the metrics grid shows nothing — making the dashboard look broken for valid, high-profile tickers like TSLA on a weekend.

**Why it happens:**
Developers test during market hours with AAPL or NVDA and everything works. Edge cases — after-hours, weekends, less-liquid tickers, ETFs — only surface later. The free tier also restricts some fundamental data fields to premium plans without raising an error.

**How to avoid:**
- Treat `c === 0` or `c === null` as a data unavailability signal, not a valid price
- Display "Market closed — last close: $X" when `t` (timestamp) is more than 8 hours old
- For every nullable metric field, define an explicit fallback: `"—"` renders better than `"$0.00"` or `"NaN%"`
- Test the dashboard on a Saturday morning before shipping the demo
- Check `t` (Unix timestamp on quote) to detect stale data and show a "Last updated" badge with relative time

**Warning signs:**
- Price shows `$0.00` on a valid ticker
- Metric cards show `NaN`, `Infinity`, or `0.00` for financial ratios
- Dividends column shows `0%` for a ticker that clearly pays dividends

**Phase to address:** Phase 1 (Finnhub data layer) + Phase 2 (Hero bar / metrics rendering) — null/zero guards belong in the data layer; display fallbacks belong in the component layer.

---

### Pitfall 3: Next.js App Router Caches Finnhub Responses Unexpectedly

**What goes wrong:**
In the Next.js App Router, `fetch()` calls in Server Components are NOT cached by default (as of Next.js 15+ with `cacheComponents` off). However, if the project opts into `use cache` or if the route is accidentally treated as static, Finnhub data gets cached at build time. The dashboard then shows stale prices — sometimes days old — with no indication to the user.

The inverse also happens: developers add `no-store` everywhere to prevent caching, which is correct for market data, but then accidentally forget it on the Claude API route, causing the AI analysis to be cached and served stale to subsequent users.

**Why it happens:**
The Next.js App Router caching model changed significantly across versions (13 → 14 → 15). The default shifted from "cache everything" to "cache nothing" but the mental model of "fetch is cached by default" lingers from early App Router docs. The `use cache` directive (new in Next.js 15+) adds another layer of opt-in caching that can be accidentally applied at file scope.

**How to avoid:**
- For this fully-stateless, always-fresh project: add `cache: 'no-store'` explicitly to every Finnhub `fetch()` call — don't rely on defaults
- Never wrap the stock data fetching functions with `use cache`
- Add a `Last updated: [timestamp]` display in the hero bar so stale data is immediately visible during testing
- Verify dynamic behavior by checking the build output: routes with `○` (static) vs `λ` (dynamic)

**Warning signs:**
- Price shown is the same across multiple browser refreshes minutes apart during active market hours
- Build output shows stock dashboard route as `○` (static) instead of `λ` (dynamic)
- Different users see identical AI analysis text

**Phase to address:** Phase 1 (data fetching layer) — set `cache: 'no-store'` in the fetch helper from day one.

---

### Pitfall 4: Claude API Streaming Breaks the "Progressive Status Messages" UX Feature

**What goes wrong:**
The key demo feature — animated status messages while Claude generates analysis — requires the AI response to stream token-by-token to the client. This requires a streaming Route Handler (`/api/analyze`) that pipes the Anthropic SDK stream to the client, AND a client component that reads the `ReadableStream`. Developers commonly implement this as a standard async Route Handler that `await`s the full Claude response, then returns it. The result: a long blank gap (3-8 seconds), then the text appears all at once. No progressive animation is possible.

**Why it happens:**
The Anthropic SDK's `.stream()` method returns an async iterator, not a standard `Response`. Wiring it to a Next.js Route Handler's streaming `Response` requires explicit `ReadableStream` construction. The mental model of "just return the SDK response" doesn't work. Most tutorials show the non-streaming version because it's simpler.

**How to avoid:**
Use the Anthropic SDK's streaming API and manually pipe it into a `ReadableStream`:

```typescript
// app/api/analyze/route.ts
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic()

export async function POST(request: Request) {
  const { ticker, data } = await request.json()

  const stream = await client.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: buildPrompt(ticker, data) }],
  })

  // Pipe the SDK stream to a Web ReadableStream
  const readable = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
          controller.enqueue(new TextEncoder().encode(chunk.delta.text))
        }
      }
      controller.close()
    },
  })

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
```

On the client, use `fetch()` with `response.body.getReader()` to progressively read chunks and update state.

**Warning signs:**
- Status messages jump directly from "Analyzing..." to complete text with no intermediate states
- Network tab shows a single large response chunk rather than multiple small ones
- Response time is 5-8 seconds with no visual feedback

**Phase to address:** Phase 3 (AI analysis section) — design the Route Handler as streaming from the first implementation. Retrofitting non-streaming to streaming requires client and server rewrites.

---

### Pitfall 5: Claude Returns Malformed JSON That Breaks the Bull/Bear Display

**What goes wrong:**
The AI analysis is supposed to return structured JSON with `bullPoints`, `bearPoints`, and `verdict` fields. Occasionally — especially when the context is long or the model hits its output token limit — Claude returns:
- Markdown-wrapped JSON: ` ```json\n{...}\n``` ` instead of raw JSON
- Truncated JSON if max_tokens is set too low (the object closes mid-array)
- Explanatory prose before or after the JSON block
- Valid JSON but with keys that differ in casing or naming from what the parser expects

The `JSON.parse()` call throws, the entire analysis section crashes, and the error boundary shows a generic failure — losing all the content that was generated.

**Why it happens:**
Language models are probabilistic. Even with explicit "return only JSON" instructions, the model occasionally wraps output in markdown code fences, especially when the system prompt is long. `max_tokens: 1024` is aggressive for a 3-point bull case + 3-point bear case + synthesis verdict; it's easy to hit the limit mid-sentence.

**How to avoid:**
- Set `max_tokens` to at least 2048 for this response shape
- Strip markdown fences before parsing: `text.replace(/^```json\n?/, '').replace(/\n?```$/, '')`
- Wrap `JSON.parse` in a try/catch that returns a fallback object with an `error` field, not a thrown exception
- Use Anthropic's tool use (function calling) to force structured output — the model cannot deviate from the schema when a tool is defined
- Validate the parsed object against the expected schema before rendering (check that `bullPoints` is an array of length >= 1)

**Warning signs:**
- Console shows `SyntaxError: Unexpected token '`'` on `JSON.parse`
- Analysis section works 9/10 times but occasionally shows the error state
- Full response in the network tab starts with ` ```json `

**Phase to address:** Phase 3 (AI analysis section) — robust JSON parsing and schema validation must be built alongside the prompt, not added later.

---

### Pitfall 6: Recharts ResponsiveContainer Renders at Zero Height in Next.js SSR

**What goes wrong:**
`<ResponsiveContainer width="100%" height="100%">` renders with height 0 on the server because there is no DOM to measure. In Next.js with Server Components, Recharts cannot detect the parent container's dimensions. The chart mounts visibly but has no height — it appears as a flat line or is invisible.

**Why it happens:**
Recharts uses `ResizeObserver` and DOM measurements that don't exist during server rendering. When the component is a Server Component, these measurements are never available. Even with Client Components, a height of `"100%"` requires the parent to have an explicit pixel height, which CSS grids and flex containers sometimes don't provide.

**How to avoid:**
- Always mark the chart component with `'use client'`
- Always provide an explicit pixel height to `ResponsiveContainer`, not `"100%"`:
  ```tsx
  <ResponsiveContainer width="100%" height={300}>
  ```
- Wrap the chart component in a `<Suspense>` with a skeleton fallback of the same pixel height to prevent layout shift

**Warning signs:**
- Chart area is invisible or 0px tall in the browser
- Browser console shows `ResizeObserver` errors
- Chart works in dev mode but disappears after `next build`

**Phase to address:** Phase 2 (price chart) — use the correct `height` value from the first render. This is a one-line fix but commonly causes confusion.

---

### Pitfall 7: Promise.all Failure Mode When Ticker Validation Happens Too Late

**What goes wrong:**
An invalid ticker (e.g., "AAAPLLL") causes Finnhub to return a valid 200 response with all-zero or null data, not a 4xx error. If validation only checks the HTTP status code, an invalid ticker silently renders a dashboard full of "—" values and $0.00 prices. The user has no idea their ticker was invalid.

**Why it happens:**
Finnhub does not return 404 for unknown tickers on most endpoints — it returns the expected shape with null or empty values. Validation based on response status is insufficient.

**How to avoid:**
- Validate the ticker using the profile endpoint: if `profile.name` is null or empty string, treat the ticker as invalid and render a clear error state before attempting to populate any section
- Perform this validation as a fast pre-check (profile endpoint is lightweight) before firing the full `Promise.allSettled` batch
- Show a prominent "Ticker not found" error state with a search box, not a half-empty dashboard

**Warning signs:**
- Hero bar shows company name as empty string or undefined
- All metric values are `—` or `0` for every ticker tested
- No error state ever appears, even for clearly invalid tickers like "XXXXXX"

**Phase to address:** Phase 1 (data layer) — add ticker validation as the first step in the data fetching pipeline.

---

### Pitfall 8: Streaming Status Messages Create Race Conditions with Error States

**What goes wrong:**
The progressive loading UX shows animated messages ("Fetching data...", "Analyzing with AI...", "Preparing insights...") while data loads. If any section errors mid-stream, the status message state machine is not reset — it remains stuck on "Analyzing..." even after the error boundary renders. Worse: if the user re-submits a ticker while a previous fetch is still in-flight, both requests update state concurrently, causing old data from a previous ticker to flash in sections that resolve faster.

**Why it happens:**
Status message state and data state are managed separately with no explicit linkage. AbortController is not used to cancel in-flight requests when a new ticker is submitted.

**How to avoid:**
- Use `AbortController` and pass the signal to every `fetch()` call; abort on ticker change
- Tie status message state to a single enum/state machine, not individual boolean flags
- Error boundaries must reset the status machine to "idle" on error — use the `onError` prop or wrap status state in a `useReducer` that has an explicit `ERROR` state
- Set status to `ERROR` when any Suspense-wrapped section throws, not just when the overall page fails

**Warning signs:**
- Submitting a new ticker while the previous one is loading shows mixed data from both tickers
- "Analyzing with AI..." persists after an error message appears
- Status animation keeps running when the dashboard is in an error state

**Phase to address:** Phase 3 (progressive loading UX + AI integration) — design the state machine before building the animations.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcode `cache: 'no-store'` on every fetch | Avoids caching confusion | Verbose, easy to forget on new endpoints | Always for this project — do it |
| `JSON.parse` without try/catch on Claude output | Simpler code | Crashes AI section on any unexpected Claude output | Never — always wrap |
| `height="100%"` on ResponsiveContainer | Looks right in happy path | Invisible chart after build | Never — always use pixel height |
| `Promise.all` instead of `Promise.allSettled` | Slightly less code | Total dashboard failure on any single API error | Never — use `allSettled` from the start |
| Skip ticker validation and let null data render | Faster to ship | Silent failures that look like bugs to the user | Never — validation is one check |
| Single Suspense boundary for the whole page | Simpler component tree | All sections wait for the slowest (Claude) before anything renders | Never — use per-section Suspense |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Finnhub `/stock/candles` | Requesting 1Y of data returns 365 daily data points as UNIX timestamps — developers forget to convert to `Date` objects before passing to Recharts | Convert all `t` timestamps with `new Date(timestamp * 1000)` in the data transformation layer |
| Finnhub free tier | Assuming `400`/`403` for inaccessible endpoints — they often return `200` with `{"error":"..."}` body | Always check for `response.error` field in addition to HTTP status |
| Anthropic SDK in Route Handler | Importing `@anthropic-ai/sdk` in a Client Component leaks the API key to the bundle | Only import and call from Server Components or Route Handlers; confirm with `'use server'` |
| Anthropic streaming | Using `client.messages.create()` returns a full response — streaming requires `client.messages.stream()` | Use the `.stream()` method and pipe via `ReadableStream` as shown in Pitfall 4 |
| Recharts `<LineChart>` | Passing raw Finnhub candle data (separate `c[]`, `t[]` arrays) directly — Recharts expects `[{ time, close }]` objects | Transform arrays into objects in a `useMemo` or server-side data layer |
| Next.js Route Handler + Anthropic | Returning `NextResponse.json({ stream })` — a stream is not serializable to JSON | Return `new Response(readableStream)` directly from the Route Handler |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Passing 365 daily candle data points to Recharts with `activeDot` enabled | Tooltip hover causes visible lag as Recharts re-renders on every mouse move | Downsample to 90 points max for 1Y view; disable `activeDot` animation | Immediately on slower devices |
| Re-fetching all 7 Finnhub endpoints on every time range toggle | 1W/1M/3M/6M/1Y toggle triggers full data refresh | Fetch all time ranges once on load; store in state; filter client-side for display | Immediately — each toggle is a noticeable delay |
| Rendering the full AI analysis text as one `<p>` and updating on every streamed token | Causes React to re-render the entire analysis section on each character | Stream into a `ref`-backed DOM node with `innerHTML` updates, or use a virtualized text accumulator | At ~100 tokens streamed — visible flicker |
| No `key` prop on Recharts `<Area>` or `<Line>` when switching time ranges | Chart animates incorrectly when data changes length | Add a key tied to the active time range: `key={activeRange}` | When user first toggles time range |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Finnhub API key in a Client Component or `NEXT_PUBLIC_` env var | Key is visible in browser source; rate limit gets consumed by scrapers | Use `FINNHUB_API_KEY` (no `NEXT_PUBLIC_` prefix); only reference in Route Handlers or Server Components |
| Anthropic API key referenced anywhere client-side | Key exposed in bundle; someone else's analysis charges to your account | Use `ANTHROPIC_API_KEY` (no `NEXT_PUBLIC_`); only call from `/api/analyze` Route Handler |
| Passing raw user ticker input directly to Finnhub URL without sanitization | Ticker like `../../env` or `%00` causes unexpected behavior | Validate ticker against `/^[A-Z]{1,5}$/` before using in any URL construction |
| Exposing full Finnhub response to the client | Data fields like internal IDs and access flags are included in raw responses | Shape the response in the Server Component/Route Handler; send only what the UI needs |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Showing $0.00 when Finnhub returns zero for market-closed price | User thinks the stock crashed or the app is broken | Show "Market closed — last price: $X" with a timestamp badge |
| All sections appear simultaneously after the slowest request (Claude, ~5s) | Dashboard feels slow and unresponsive for 5 seconds | Use per-section Suspense so hero bar and chart appear in ~1s; AI section streams in separately |
| No skeleton screens — sections jump from nothing to content | Layout shift is jarring and makes the page feel unstable | Build skeleton components that match the exact dimensions of each section before any data is fetched |
| Error state shows only "Something went wrong" | User doesn't know if it's their ticker, the API, or the internet | Surface the specific failure: "Invalid ticker symbol", "Finnhub API unavailable", "AI analysis failed" — per section |
| AI analysis section has no "Retry" button | If Claude times out, user must reload the entire page and wait for all data again | Add a section-level retry button that only re-calls the AI endpoint, not the full data layer |
| Progressive status messages use a fixed timer (setTimeout) | Messages advance even when the request already errored | Drive status messages from actual fetch events, not a timer |

---

## "Looks Done But Isn't" Checklist

- [ ] **Price chart:** Often missing color change (green/red) based on period open vs current price — verify the line and gradient fill color updates when switching time ranges, not just on initial load
- [ ] **AI analysis:** Often missing graceful truncation — verify the bull/bear points render correctly when Claude returns 2 points instead of 3 (it will)
- [ ] **Error states:** Often missing per-section granularity — verify that a Finnhub earnings endpoint failure shows "Data unavailable" only in the earnings section, not as a full-page error
- [ ] **Mobile layout:** Recharts charts often overflow their container on narrow viewports — verify the price chart on 375px width with actual data, not placeholder
- [ ] **Market hours edge cases:** Verify the dashboard on a Saturday with TSLA — many fields will be null; verify every section handles this gracefully
- [ ] **Ticker input:** Verify lowercase input ("aapl") is normalized to uppercase before API calls
- [ ] **AI analysis streaming:** Verify the streaming animation works in Safari — WebKit buffers small chunks, so tiny token streams may not appear progressively until 1024 bytes accumulate
- [ ] **Time range toggle:** Verify 1W range shows 5 trading days of data, not 7 calendar days (weekends have no candle data and cause gaps in the chart)
- [ ] **News feed summaries:** If using Claude to summarize news headlines, verify the AI is not summarizing headlines that are already short — it adds latency for no benefit
- [ ] **Empty news feed:** Verify what renders when Finnhub returns 0 news items for a valid ticker (happens for less-covered stocks)

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Promise.all used instead of Promise.allSettled | MEDIUM | Refactor fetch layer to use `Promise.allSettled`, update all section consumers to check `result.status`, add per-section error boundaries |
| No cache: 'no-store' and stale data cached | LOW | Add `cache: 'no-store'` to each fetch call, verify with a hard refresh showing fresh prices |
| Claude returning non-JSON / broken parse | LOW | Add fence-stripping and try/catch around JSON.parse, add `max_tokens: 2048`, verify with a few live prompts |
| ResponsiveContainer height: 0 | LOW | Change `height="100%"` to `height={300}`, verify chart is visible after `next build` |
| No AbortController on ticker change | MEDIUM | Introduce `useRef` for abort controller, abort on ticker change, re-test rapid ticker switching |
| Status machine not tied to error state | MEDIUM | Refactor status state to a `useReducer` with ERROR state, wire error boundaries to dispatch ERROR action |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Promise.allSettled not used | Phase 1: Finnhub data layer | Cut network on one endpoint mid-request; other sections must still render |
| Null/zero data for market-closed prices | Phase 1 + Phase 2: data layer + hero bar | Run the dashboard on a weekend; verify "Market closed" messaging appears |
| Next.js caching Finnhub responses | Phase 1: data fetching setup | Check `next build` output — stock route must be `λ` (dynamic), not `○` (static) |
| Claude streaming not wired | Phase 3: AI analysis implementation | Network tab must show chunked transfer encoding, not a single response |
| Claude returning bad JSON | Phase 3: AI analysis implementation | Deliberately send a prompt that causes Claude to wrap in markdown fences; verify graceful fallback |
| Recharts height: 0 in SSR | Phase 2: price chart | Run `next build && next start`, open chart page — chart must be visible |
| Invalid ticker shows empty data instead of error | Phase 1: ticker validation | Submit "XXXXXX" as ticker; must show "Ticker not found" error, not an empty dashboard |
| Race conditions on ticker change | Phase 3: UX / state management | Rapidly type 3 different tickers; final ticker must be the only one rendering |
| API keys exposed client-side | Phase 1: project setup | Run `next build`; grep the `.next/static` bundle output for the key strings — must return empty |
| Recharts time range toggle re-fetches | Phase 2: chart + data architecture | Toggle time range after initial load; network tab must show zero new Finnhub requests |

---

## Sources

- Next.js App Router Streaming documentation (official, verified 2026-05-19): https://nextjs.org/docs/app/guides/streaming
- Next.js App Router Data Fetching documentation (official, verified 2026-05-19): https://nextjs.org/docs/app/getting-started/fetching-data
- Next.js App Router Caching documentation (official, verified 2026-05-19): https://nextjs.org/docs/app/getting-started/caching
- Finnhub API behavior (free tier nulls, zero-value responses): MEDIUM confidence — training data knowledge, verify against free tier key during Phase 1
- Anthropic Claude streaming API patterns: MEDIUM confidence — training data knowledge, verify against SDK docs during Phase 3
- Recharts ResponsiveContainer SSR behavior: HIGH confidence — well-documented community issue, consistent across many projects
- Promise.allSettled vs Promise.all (official MDN, documented in Next.js fetching guide): HIGH confidence

---

*Pitfalls research for: AI Stock Analysis Dashboard (Next.js 14 + Finnhub + Claude + Recharts)*
*Researched: 2026-05-20*
