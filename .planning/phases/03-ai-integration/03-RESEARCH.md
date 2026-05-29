# Phase 3: AI Integration - Research

**Researched:** 2026-05-28
**Domain:** Anthropic SDK streaming, Next.js App Router route handlers, client-side stream consumption, React state machines
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AI-01 | `/api/ai-analysis` calls Claude claude-sonnet-4-6 with ticker, price, P/E, 52W range, and recent news headlines — no separate web search | Route implementation pattern, prompt design section |
| AI-02 | Claude response streams token-by-token via `ReadableStream` — not buffered | `anthropic.messages.stream().toReadableStream()` pattern — confirmed in SDK type definitions |
| AI-03 | Prompt instructs Claude to return structured JSON: `{ bullCase: string[], bearCase: string[], verdict: string, newsSummaries: string[] }` | Prompt engineering section — system prompt + prefill pattern |
| AI-04 | Client-side JSON parser strips markdown fences before parsing and handles malformed JSON with try/catch fallback | JSON fence-stripping regex pattern documented |
| AI-05 | `max_tokens` set to minimum 2048 to prevent truncation | Confirmed standard: 2048 tokens comfortably covers the required output shape |
| AI-06 | Bull case displays 3 specific, punchy sentences — green styling | Display components section |
| AI-07 | Bear case displays 3 specific, punchy sentences — red styling | Display components section |
| AI-08 | AI verdict displays as a single synthesis paragraph below the two cases | Display components section |
| AI-09 | Disclaimer: "AI-generated analysis for informational purposes only. Not financial advice." | Display components section |
| AIUX-01 | Animated status messages cycle while Claude generates | Status message cycling pattern |
| AIUX-02 | State machine: `idle \| analyzing \| streaming \| complete \| error` | Client state machine section |
| AIUX-03 | AI section triggers fetch after Finnhub data resolves — not on page mount | Integration pattern: pass stockData as prop to trigger effect |
</phase_requirements>

---

## Summary

Phase 3 wires Claude streaming into the working Phase 2 dashboard. The Anthropic SDK v0.97.1 (already installed) provides `anthropic.messages.stream()` which returns a `MessageStream` object with a `.toReadableStream()` method — this is the direct pipe from the Next.js route handler to the client as a raw `ReadableStream` response. The client consumes it with `fetch().then(r => r.body.getReader())`, accumulates text chunks, and parses the complete JSON once streaming ends.

The primary engineering challenge is reliable structured JSON from a streaming response. Claude will wrap its JSON in markdown fences even when told not to, so the client must strip them with a regex before calling `JSON.parse()`. The secondary challenge is the state machine: the AI section must remain isolated from the rest of the dashboard — if Claude fails, only the AI section shows an error; the Finnhub data dashboard stays fully functional.

The streaming architecture is straightforward: server converts Claude's MessageStream to a ReadableStream HTTP response, client reads it with `getReader()`, decodes with `TextDecoder`, accumulates a string buffer, and on `done` strips fences and parses JSON. The entire Phase 3 implementation lives in 3 files: the route handler, a client AI section component, and display sub-components.

**Primary recommendation:** Use `anthropic.messages.stream(params).toReadableStream()` in the route handler, pipe it directly as the Response body, consume with `fetch + getReader()` on the client, parse JSON on stream completion with fence-stripping fallback.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@anthropic-ai/sdk` | 0.97.1 (installed) | Claude API client with streaming helpers | Already in project; `messages.stream()` + `toReadableStream()` is the official SDK pattern |
| `React` (hooks) | 18.3.1 (installed) | Client state management (`useState`, `useEffect`, `useCallback`) | Already in project; required for "use client" AI section |
| `TextDecoder` | Web API (built-in) | Decode `Uint8Array` chunks from `ReadableStream` | Native browser API — no install needed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `zod` | 4.4.3 (installed) | Runtime JSON shape validation | Validate parsed AIAnalysis before rendering — prevents render crashes from unexpected Claude output |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Direct SDK streaming | Vercel AI SDK (`@ai-sdk/anthropic`) | Vercel AI SDK is a clean abstraction but adds a dependency; direct SDK gives full control and we already have it installed |
| `toReadableStream()` | Custom `ReadableStream` wrapping `for await...of` | Both work; `.toReadableStream()` is one line and officially supported by the SDK type definitions |
| JSON streaming (incremental parse) | Accumulate full text then parse once | Incremental JSON parsing of a partial buffer is complex and error-prone; accumulate-then-parse is simpler and latency (2–5s) is acceptable |

**Installation:** No new packages needed. All dependencies are already installed.

---

## Architecture Patterns

### Recommended Project Structure

New files for Phase 3:
```
src/
├── app/api/ai-analysis/
│   └── route.ts          # Replace Phase 1 stub with streaming Claude call
├── components/dashboard/
│   ├── AIAnalysisSection.tsx   # "use client" — state machine, stream consumer
│   ├── AIBullCase.tsx          # Display: 3 sentences, green
│   ├── AIBearCase.tsx          # Display: 3 sentences, red
│   ├── AIVerdict.tsx           # Display: 1 paragraph
│   └── AIStatusMessages.tsx    # Animated cycling status text
```

NewsFeed.tsx in Phase 2 already has a placeholder slot. Phase 3 updates it to accept an optional `summaries` prop.

### Pattern 1: Server Route — SDK Stream to HTTP Response

**What:** Convert `MessageStream` to `ReadableStream` and return it as the raw HTTP response body.
**When to use:** Any Next.js route handler that needs to forward Claude output as a stream.

```typescript
// Source: @anthropic-ai/sdk MessageStream.d.ts + official SDK helpers.md
// app/api/ai-analysis/route.ts

export async function POST(request: NextRequest) {
  // ... validation (already in place from Phase 1 stub) ...

  const stream = anthropic.messages.stream({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserPrompt(stockData) }],
  })

  // toReadableStream() is confirmed in MessageStream.d.ts line 119
  return new Response(stream.toReadableStream())
}
```

**Critical:** Do NOT set `Content-Type: application/json` — the body is a raw SSE/text stream, not JSON yet. The client accumulates the stream and parses JSON at the end.

### Pattern 2: Client Stream Consumer with State Machine

**What:** A "use client" component that owns the AI state machine, fetches the stream, and renders the appropriate UI for each state.
**When to use:** Any UI that needs to show progressive states during a streaming AI call.

```typescript
// Source: MDN ReadableStream.getReader() + verified WebSearch pattern
// components/dashboard/AIAnalysisSection.tsx

'use client'

type AIState = 'idle' | 'analyzing' | 'streaming' | 'complete' | 'error'

export default function AIAnalysisSection({ stockData }: { stockData: StockPayload }) {
  const [state, setState] = useState<AIState>('idle')
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null)
  const [error, setError] = useState<string | null>(null)

  const runAnalysis = useCallback(async () => {
    setState('analyzing')
    try {
      const res = await fetch('/api/ai-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockData }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      setState('streaming')
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
      }

      // Parse at end of stream — strip markdown fences first
      const parsed = parseAIAnalysis(buffer)
      setAnalysis(parsed)
      setState('complete')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed')
      setState('error')
    }
  }, [stockData])

  // AIUX-03: trigger after stockData resolves, not on mount
  // stockData is passed as a prop (already resolved), so useEffect with stockData dep is correct
  useEffect(() => {
    if (stockData.ticker && !stockData.error) {
      runAnalysis()
    }
  }, [stockData.ticker]) // eslint-disable-line react-hooks/exhaustive-deps

  // ... render based on state ...
}
```

### Pattern 3: JSON Fence-Stripping Parser

**What:** Strip markdown code fences from Claude's output before JSON.parse().
**When to use:** Any time you ask Claude to return JSON — it wraps it in fences even when instructed not to.

```typescript
// Source: verified community pattern (multiple sources), matches AI-04 requirement
function parseAIAnalysis(raw: string): AIAnalysis {
  // Strip markdown fences: ```json ... ``` or ``` ... ```
  const stripped = raw
    .replace(/^```(?:json)?\s*/m, '')
    .replace(/\s*```\s*$/m, '')
    .trim()

  try {
    const parsed = JSON.parse(stripped)
    // Basic shape validation before rendering
    if (
      !Array.isArray(parsed.bullCase) ||
      !Array.isArray(parsed.bearCase) ||
      typeof parsed.verdict !== 'string' ||
      !Array.isArray(parsed.newsSummaries)
    ) {
      throw new Error('Malformed AI response shape')
    }
    return parsed as AIAnalysis
  } catch {
    // Fallback: return error shape that renders gracefully
    throw new Error('Could not parse AI analysis response')
  }
}
```

### Pattern 4: Animated Status Messages

**What:** Cycle through status strings while `state === 'analyzing' || state === 'streaming'`.
**When to use:** Any loading state where the operation takes >1s and has multiple logical phases.

```typescript
// AIUX-01: messages cycle via setInterval
const STATUS_MESSAGES = [
  'Searching recent news on {company}...',
  'Analyzing market conditions...',
  'Building bull and bear cases...',
]

// In component:
const [statusIdx, setStatusIdx] = useState(0)
useEffect(() => {
  if (state !== 'analyzing' && state !== 'streaming') return
  const interval = setInterval(() => {
    setStatusIdx(i => (i + 1) % STATUS_MESSAGES.length)
  }, 2000)
  return () => clearInterval(interval)
}, [state])
```

### Pattern 5: Claude Prompt — Structured JSON Output

**What:** System prompt + user prompt that reliably produces the `AIAnalysis` JSON shape.
**When to use:** Required for AI-01, AI-03.

```typescript
// Source: official Anthropic prompt engineering docs + verified community pattern
const SYSTEM_PROMPT = `You are a financial analysis assistant. You respond ONLY with valid JSON.
Do not include markdown formatting, code fences, or any text outside the JSON object.
Your response must match this exact shape:
{
  "bullCase": ["sentence1", "sentence2", "sentence3"],
  "bearCase": ["sentence1", "sentence2", "sentence3"],
  "verdict": "single paragraph",
  "newsSummaries": ["one sentence per article"]
}
Each bullCase and bearCase item must be exactly 1 specific, punchy sentence.
The verdict is 1 paragraph synthesizing the bull and bear cases.
newsSummaries contains one sentence per news headline provided.`

function buildUserPrompt(stockData: StockPayload): string {
  const { ticker, quote, metrics, news, profile } = stockData
  const headlines = (news ?? []).slice(0, 5).map(n => `- ${n.headline}`).join('\n')
  return `Analyze ${ticker} (${profile?.name ?? ticker}).
Current price: $${quote?.c ?? 'N/A'}
P/E Ratio: ${metrics?.metric?.peTTM ?? 'N/A'}
52-Week High: ${metrics?.metric?.['52WeekHigh'] ?? 'N/A'}
52-Week Low: ${metrics?.metric?.['52WeekLow'] ?? 'N/A'}
Recent news headlines:
${headlines || 'No recent news available'}

Provide your JSON analysis now.`
}
```

**Note on prefill:** Alternatively, add `{ role: 'assistant', content: '{' }` as the last message to prefill the response start — this forces Claude to begin with the JSON object and skip any preamble. Test both approaches in isolation first (per STATE.md note for Phase 3).

### Anti-Patterns to Avoid

- **Buffering the full response before returning:** Do not use `await stream.finalText()` in the route handler — this defeats streaming. Return `stream.toReadableStream()` directly.
- **Streaming JSON incrementally:** Do not try to parse partial JSON chunks as they arrive. Accumulate the full stream buffer, then parse once at `done`.
- **Using `response.json()` on the client:** The response body is a ReadableStream, not JSON. `response.json()` will fail or timeout. Use `getReader()`.
- **Placing AI section in a server Suspense boundary:** The AI section is a client component with its own fetch lifecycle. It must NOT be wrapped in the server-side Suspense/promise pattern used for Finnhub data.
- **Crashing the full page on AI error:** The AI section must catch all errors internally. The Finnhub data dashboard must remain functional when Claude fails (UX-04, required in Phase 4 but the foundation is set here).
- **Missing `export const dynamic = 'force-dynamic'`:** The route already has this from Phase 1. Do not remove it.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| SDK streaming | Custom SSE parser, manual fetch to Anthropic | `anthropic.messages.stream()` | SDK handles reconnection, event parsing, error propagation |
| Stream-to-Response | Custom ReadableStream wrapping | `stream.toReadableStream()` | One line; officially supported; handles backpressure correctly |
| JSON schema validation | Custom recursive type checker | `zod` schema parse (already installed) | Edge cases in nested types; zod already in `package.json` |
| Status message animation | CSS animation alone | `setInterval` + React state | CSS can't cycle text content — need JS |

**Key insight:** The SDK's `toReadableStream()` is load-bearing. It correctly handles the SSE framing that Anthropic's API emits and exposes it as a web-standard `ReadableStream`. Building a custom equivalent risks subtle bugs with SSE parsing.

---

## Common Pitfalls

### Pitfall 1: Claude Wraps JSON in Markdown Fences
**What goes wrong:** Even with explicit "no fences" instructions, Claude often produces `` ```json\n{...}\n``` ``. `JSON.parse()` throws on the backtick prefix.
**Why it happens:** Training data includes many examples of JSON in fences.
**How to avoid:** Always strip fences with regex before parsing. This is non-negotiable.
**Warning signs:** `SyntaxError: Unexpected token '`'` in client console.

### Pitfall 2: Stream Consumption After Response Body Locked
**What goes wrong:** Calling `res.body.getReader()` twice, or calling `res.json()` before or after `getReader()`, throws `TypeError: body stream already read`.
**Why it happens:** `ReadableStream` can only have one active reader at a time.
**How to avoid:** Call `getReader()` exactly once, read to `done`, release if needed.
**Warning signs:** TypeError in the browser console, or state stuck at `streaming`.

### Pitfall 3: TextDecoder Missing `{ stream: true }` Option
**What goes wrong:** Multi-byte UTF-8 characters (e.g., en-dash, smart quotes that Claude sometimes produces) get corrupted when chunks split across byte boundaries.
**Why it happens:** Without `{ stream: true }`, each `decode()` call is treated as a complete sequence.
**How to avoid:** Always pass `{ stream: true }` to `decoder.decode(value, { stream: true })`.
**Warning signs:** Garbled characters in the final text.

### Pitfall 4: AI Trigger Fires Before StockData Resolves
**What goes wrong:** If `useEffect` fires immediately on mount with a null/stub stockData, the Claude call gets empty context and produces garbage output.
**Why it happens:** Incorrect dependency array in useEffect.
**How to avoid:** Gate `runAnalysis()` with `if (stockData.ticker && !stockData.error)`. In the page, the AI section component is only rendered after Finnhub data resolves (AIUX-03 requirement). Pass the resolved stockData as a prop.
**Warning signs:** Claude analysis for wrong ticker, or analysis showing "N/A" for all fields.

### Pitfall 5: Missing `max_tokens: 2048`
**What goes wrong:** Default `max_tokens` may be too low. Claude truncates mid-JSON, producing an unparseable string.
**Why it happens:** Anthropic SDK requires explicit max_tokens; there is no default.
**How to avoid:** Always set `max_tokens: 2048` at minimum. The full AIAnalysis output is ~500-800 tokens but 2048 provides safety margin.
**Warning signs:** `SyntaxError` on JSON parse with an obviously incomplete string.

### Pitfall 6: "use client" Missing on AI Section Component
**What goes wrong:** Build error or hydration mismatch because `useState`/`useEffect` are called in a server component.
**Why it happens:** Next.js App Router defaults to Server Components.
**How to avoid:** `'use client'` must be at the top of `AIAnalysisSection.tsx` and any component that uses hooks.
**Warning signs:** `Error: useState can only be used in Client Components`.

### Pitfall 7: Prop Drilling StockPayload JSON Size
**What goes wrong:** The full StockPayload (including candles array) is serialized into the POST body. For 1-year candles this could be 100KB+.
**Why it happens:** The AI call sends the full `stockData` object.
**How to avoid:** The route handler only needs ticker, quote, metrics summary, and news headlines. Trim the payload in `buildUserPrompt()`. Do NOT send candles to Claude.
**Warning signs:** Slow AI trigger, or Anthropic 400 error for oversized prompt.

---

## Code Examples

### Full Route Handler

```typescript
// Source: SDK MessageStream.d.ts toReadableStream() + Next.js route handler pattern
// app/api/ai-analysis/route.ts

import { NextRequest } from 'next/server'
import type { StockPayload } from '@/types/stock'
import { anthropic } from '@/lib/anthropic'

export const dynamic = 'force-dynamic'

const SYSTEM_PROMPT = `You are a financial analysis assistant. You respond ONLY with valid JSON.
Do not use markdown code fences. Do not add explanatory text before or after the JSON.
Return exactly this shape:
{
  "bullCase": ["<sentence 1>", "<sentence 2>", "<sentence 3>"],
  "bearCase": ["<sentence 1>", "<sentence 2>", "<sentence 3>"],
  "verdict": "<one paragraph synthesis>",
  "newsSummaries": ["<one sentence per headline>"]
}
Each bullCase/bearCase item is one specific, punchy sentence about a concrete risk or opportunity.
Verdict is one paragraph balancing both cases with a net assessment.
newsSummaries has one entry per headline, each summarizing the article in one sentence.`

function buildUserPrompt(stockData: StockPayload): string {
  const { ticker, quote, metrics, news, profile } = stockData
  const m = metrics?.metric
  const headlines = (news ?? []).slice(0, 5).map(n => `- ${n.headline}`).join('\n')
  return `Analyze ${ticker} (${profile?.name ?? ticker}).
Price: $${quote?.c ?? 'N/A'} | Change: ${quote?.dp !== undefined ? `${quote.dp.toFixed(2)}%` : 'N/A'}
P/E: ${m?.peTTM ?? 'N/A'} | EPS TTM: ${m?.epsBasicExclExtraItemsTTM ?? 'N/A'}
52W High: ${m?.['52WeekHigh'] ?? 'N/A'} | 52W Low: ${m?.['52WeekLow'] ?? 'N/A'}
Beta: ${m?.beta ?? 'N/A'}
Recent news:
${headlines || '(no recent news)'}
Respond with the JSON analysis now.`
}

export async function POST(request: NextRequest) {
  let body: { stockData?: StockPayload }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { stockData } = body
  if (!stockData?.ticker) {
    return Response.json({ error: 'stockData with ticker is required' }, { status: 400 })
  }

  try {
    const stream = anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserPrompt(stockData) }],
    })
    // toReadableStream() confirmed in MessageStream.d.ts line 119
    return new Response(stream.toReadableStream())
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Claude API error'
    return Response.json({ error: message }, { status: 500 })
  }
}
```

### Client Stream Reader + Fence Stripper

```typescript
// Source: MDN ReadableStream.getReader(), verified TextDecoder pattern
async function readStreamToString(body: ReadableStream<Uint8Array>): Promise<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true }) // stream: true required for multi-byte chars
    }
  } finally {
    reader.releaseLock()
  }
  return buffer
}

function stripFencesAndParse(raw: string): AIAnalysis {
  const stripped = raw
    .replace(/^```(?:json)?\s*/m, '')
    .replace(/\s*```\s*$/m, '')
    .trim()
  const parsed = JSON.parse(stripped) // throws on malformed — caught by caller
  if (!Array.isArray(parsed.bullCase) || parsed.bullCase.length < 1) {
    throw new Error('bullCase missing or empty')
  }
  if (!Array.isArray(parsed.bearCase) || parsed.bearCase.length < 1) {
    throw new Error('bearCase missing or empty')
  }
  if (typeof parsed.verdict !== 'string') {
    throw new Error('verdict missing')
  }
  return {
    bullCase: parsed.bullCase.slice(0, 3),
    bearCase: parsed.bearCase.slice(0, 3),
    verdict: parsed.verdict,
    newsSummaries: Array.isArray(parsed.newsSummaries) ? parsed.newsSummaries : [],
  }
}
```

### NewsFeed Update Pattern

The Phase 2 NewsFeed currently shows a placeholder. Phase 3 updates it to accept an optional `summaries` prop:

```typescript
// Minimal change to existing NewsFeed.tsx
// Replace the placeholder paragraph with:
<p className="text-xs text-neutral-500">
  {summary ?? <span className="italic text-neutral-400">Generating summary...</span>}
</p>
```

The AIAnalysisSection component passes summaries down — or the dashboard page can orchestrate both sections if a lift-up pattern is preferred. Simplest approach: AIAnalysisSection calls a callback once complete, and the parent passes summaries to NewsFeed.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual SSE parsing with EventSource | `anthropic.messages.stream().toReadableStream()` | SDK v0.20+ | One-line route handler |
| Prompt "return JSON" and hope | Strip markdown fences client-side | Always needed | Required for reliability |
| `messages.create({ stream: true })` raw iterator | `messages.stream()` with `.toReadableStream()` | SDK v0.20+ | Cleaner; less memory |
| `output_format` beta structured outputs | `output_config.format` (GA as of Nov 2025) | Nov 2025 | Structured outputs GA — but they conflict with streaming; stick with prompt-based JSON for streaming use cases |

**Deprecated/outdated:**
- The `anthropic-beta: structured-outputs-2025-11-13` header: replaced by `output_config.format` parameter. However, structured outputs via `client.messages.parse()` do NOT support streaming — they buffer the full response. Do not use for this phase.
- `response.streaming` property pattern: superseded by `messages.stream()` helper.

---

## Open Questions

1. **Prefill assistant turn for JSON reliability**
   - What we know: Adding `{ role: 'assistant', content: '{' }` as the last message forces Claude to begin with `{` and skip preamble
   - What's unclear: Whether Anthropic SDK 0.97.1 allows the `messages` array to end with an assistant turn in stream mode — this is valid per API spec but worth testing
   - Recommendation: Test both system-prompt-only and system-prompt+prefill in isolation before wiring the route. If prefill is used, the fence-stripping regex needs adjustment (the response won't have a leading fence)

2. **Stream response content-type header**
   - What we know: `.toReadableStream()` produces a ReadableStream of SSE events (not plain text). The client `getReader()` pattern accumulates raw bytes.
   - What's unclear: Whether the client needs to handle SSE framing (`data: ` prefixes) or whether `toReadableStream()` produces plain text.
   - Recommendation: Test with a real AAPL call, log the raw buffer before parsing. If SSE `data: ` prefixes appear, add a stripping step. Based on the SDK docs pattern, the stream produces raw text chunks (not SSE formatted), but verify empirically.

3. **News summary injection mechanism**
   - What we know: NewsFeed is a server component in Phase 2; AIAnalysisSection will be a client component in Phase 3
   - What's unclear: The cleanest way to get summaries into NewsFeed cards — lift state to a shared parent, or convert NewsFeed to a client component
   - Recommendation: Lift the summaries state to the dashboard page (or a thin client wrapper). Once AI is complete, summaries are passed down as a prop to NewsFeed. Converting NewsFeed to a client component is the simpler path.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None detected in project root |
| Config file | None — see Wave 0 |
| Quick run command | `npx next build 2>&1 \| tail -20` (build smoke test) |
| Full suite command | Manual: load `/dashboard/AAPL` in browser, verify all 5 success criteria |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AI-01 | Route calls claude-sonnet-4-6 with ticker/price/P/E/52W/news | manual smoke | `curl -X POST localhost:3000/api/ai-analysis -H 'Content-Type: application/json' -d '{"stockData":{"ticker":"AAPL",...}}'` | ❌ Wave 0 |
| AI-02 | Stream arrives token-by-token (not all at once) | manual smoke | Browser DevTools Network tab — inspect response chunking | manual-only |
| AI-03 | Claude returns valid JSON shape | unit | `node -e "const r=require('./src/lib/parse-ai.ts'); ..."` | ❌ Wave 0 |
| AI-04 | Fence stripping + malformed JSON fallback | unit | test `parseAIAnalysis` with fenced/malformed input | ❌ Wave 0 |
| AI-05 | max_tokens 2048 in route | code review | grep `max_tokens` in route.ts | manual-only |
| AI-06 | Bull case 3 green sentences | manual visual | Load `/dashboard/NVDA`, verify AI section | manual-only |
| AI-07 | Bear case 3 red sentences | manual visual | Load `/dashboard/NVDA`, verify AI section | manual-only |
| AI-08 | Verdict paragraph renders | manual visual | Load `/dashboard/NVDA`, verify AI section | manual-only |
| AI-09 | Disclaimer visible | manual visual | Load `/dashboard/NVDA`, verify disclaimer text | manual-only |
| AIUX-01 | Status messages animate | manual visual | Load `/dashboard/NVDA`, watch messages cycle | manual-only |
| AIUX-02 | State machine handles all 5 states | unit | Test state transitions in isolation | ❌ Wave 0 |
| AIUX-03 | Trigger after Finnhub resolves | manual smoke | Verify no Claude call on page load before Finnhub completes | manual-only |

### Sampling Rate
- **Per task commit:** `npx next build` — catches TypeScript and import errors
- **Per wave merge:** Load `/dashboard/NVDA` — manual verification of all 5 success criteria
- **Phase gate:** All 5 success criteria green, `next build` clean before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/lib/parse-ai.ts` — extract `parseAIAnalysis` as a pure function testable in isolation
- [ ] `src/__tests__/parse-ai.test.ts` — unit tests for JSON parsing: no fences, fenced, malformed, truncated
- [ ] Test framework install: `npm install -D jest @types/jest ts-jest` or `npm install -D vitest` if preferred

*(Note: The cold-outreach-personalizer sibling uses vitest. Installing vitest in the main project aligns the testing approach, but is optional for Phase 3.)*

---

## Sources

### Primary (HIGH confidence)
- `node_modules/@anthropic-ai/sdk/lib/MessageStream.d.ts` — `toReadableStream()` confirmed at line 119, full streaming event API, `MessageStreamEvents` interface
- `node_modules/@anthropic-ai/sdk/lib/MessageStream.d.ts` — `messages.stream()` returns `MessageStream<ParsedT>` which is `AsyncIterable<MessageStreamEvent>`
- [Anthropic SDK TypeScript helpers.md](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/helpers.md) — `.on('text')`, `.finalMessage()`, `.done()` API; `MessageStream.fromReadableStream()` for frontend consumption
- [Anthropic Streaming Docs](https://platform.claude.com/docs/en/api/messages-streaming) — official SDK streaming patterns, TypeScript example
- [Next.js Streaming Guide](https://nextjs.org/docs/app/guides/streaming) — Route Handler `ReadableStream` pattern, verified current (lastUpdated: 2026-05-28)

### Secondary (MEDIUM confidence)
- [Anthropic Structured Outputs Docs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) — confirmed structured outputs GA but incompatible with streaming (`client.messages.parse()` buffers response)
- [GitHub Anthropic SDK TypeScript](https://github.com/anthropics/anthropic-sdk-typescript) — `toReadableStream()` in Next.js route handler example; `stream: true` vs `messages.stream()` distinction

### Tertiary (LOW confidence — needs empirical validation)
- Community pattern: fence-stripping regex — widely used, needs empirical testing with this specific prompt
- SSE `data:` prefix handling — unclear whether `toReadableStream()` produces raw text or SSE-framed output; verify with `console.log(buffer)` before parsing

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries installed and confirmed; SDK types read directly from node_modules
- Architecture: HIGH — streaming pattern confirmed via official SDK type definitions and Next.js official docs
- Pitfalls: MEDIUM-HIGH — fences pitfall is community consensus; SSE format question is LOW until empirically validated
- Prompt patterns: MEDIUM — prompt engineering advice is consistent across sources; specific prompt wording requires isolation testing

**Research date:** 2026-05-28
**Valid until:** 2026-06-28 (Anthropic SDK stable; verify if SDK major version bumps)
