// app/api/ai-analysis/route.ts
// Streaming Claude route — replaces Phase 1 stub.
// Returns a ReadableStream of the raw Anthropic SSE stream.
// Consumers use readStreamToString + stripFencesAndParse from src/lib/parse-ai.ts.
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
newsSummaries has one entry per headline provided, each summarizing that article in one sentence.`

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
    return Response.json(
      { error: 'stockData with ticker is required' },
      { status: 400 }
    )
  }

  try {
    const stream = anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserPrompt(stockData) }],
    })
    const text = await stream.finalText()
    return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Claude API error'
    return Response.json({ error: message }, { status: 500 })
  }
}
