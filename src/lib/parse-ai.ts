// lib/parse-ai.ts
// Pure utility module — no React, no Next.js deps.
// Used by the /api/ai-analysis route to read the streaming Claude response
// and parse the JSON analysis from it.

import type { AIAnalysis } from '@/types/stock'

/**
 * Reads a ReadableStream<Uint8Array> to completion and returns the accumulated string.
 * Uses TextDecoder in streaming mode so multi-byte UTF-8 characters spanning chunk
 * boundaries are decoded correctly.
 */
export async function readStreamToString(
  body: ReadableStream<Uint8Array>
): Promise<string> {
  const reader = body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: false })
  let result = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      result += decoder.decode(value, { stream: true })
    }
    // Flush any remaining bytes buffered inside the decoder
    result += decoder.decode(undefined, { stream: false })
  } finally {
    reader.releaseLock()
  }
  return result
}

/**
 * Strips optional markdown code fences (```json or ```) from Claude output,
 * parses the JSON, validates the AIAnalysis shape, and returns a sanitised object.
 *
 * Throws a descriptive Error on any failure — callers must catch.
 */
export function stripFencesAndParse(raw: string): AIAnalysis {
  // Strip leading ``` or ```json fence
  const cleaned = raw
    .replace(/^```(?:json)?\s*/m, '')
    .replace(/\s*```\s*$/m, '')
    .trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch (err) {
    throw new Error(
      `Claude output is not valid JSON: ${err instanceof Error ? err.message : String(err)}`
    )
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Claude output parsed to a non-object value')
  }

  const obj = parsed as Record<string, unknown>

  // Validate bullCase
  if (!Array.isArray(obj.bullCase) || obj.bullCase.length < 1) {
    throw new Error('bullCase missing or empty')
  }

  // Validate bearCase
  if (!Array.isArray(obj.bearCase) || obj.bearCase.length < 1) {
    throw new Error('bearCase missing or empty')
  }

  // Validate verdict
  if (typeof obj.verdict !== 'string' || obj.verdict.trim() === '') {
    throw new Error('verdict missing')
  }

  return {
    bullCase: (obj.bullCase as string[]).slice(0, 3),
    bearCase: (obj.bearCase as string[]).slice(0, 3),
    verdict: obj.verdict as string,
    newsSummaries: Array.isArray(obj.newsSummaries)
      ? (obj.newsSummaries as string[])
      : [],
  }
}
