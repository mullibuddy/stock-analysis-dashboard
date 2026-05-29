import { describe, it, expect } from 'vitest'
import { readStreamToString, stripFencesAndParse } from '@/lib/parse-ai'
import type { AIAnalysis } from '@/types/stock'

const validAnalysis: AIAnalysis = {
  bullCase: ['Bull point 1', 'Bull point 2', 'Bull point 3'],
  bearCase: ['Bear point 1', 'Bear point 2', 'Bear point 3'],
  verdict: 'Overall verdict paragraph here.',
  newsSummaries: ['Summary 1', 'Summary 2'],
}

describe('stripFencesAndParse', () => {
  it('Test 1: clean JSON string (no fences) returns AIAnalysis', () => {
    const raw = JSON.stringify(validAnalysis)
    const result = stripFencesAndParse(raw)
    expect(result.bullCase).toHaveLength(3)
    expect(result.bearCase).toHaveLength(3)
    expect(result.verdict).toBe('Overall verdict paragraph here.')
    expect(result.newsSummaries).toHaveLength(2)
  })

  it('Test 2: JSON wrapped in ```json fences → fences stripped, valid AIAnalysis returned', () => {
    const raw = '```json\n' + JSON.stringify(validAnalysis) + '\n```'
    const result = stripFencesAndParse(raw)
    expect(result.bullCase).toHaveLength(3)
    expect(result.bearCase).toHaveLength(3)
    expect(result.verdict).toBe('Overall verdict paragraph here.')
  })

  it('Test 3: JSON wrapped in plain ``` fences (no language tag) → fences stripped, valid AIAnalysis returned', () => {
    const raw = '```\n' + JSON.stringify(validAnalysis) + '\n```'
    const result = stripFencesAndParse(raw)
    expect(result.bullCase).toHaveLength(3)
    expect(result.bearCase).toHaveLength(3)
  })

  it('Test 4: malformed JSON (truncated mid-object) → throws Error', () => {
    const raw = '{"bullCase": ["point 1"'
    expect(() => stripFencesAndParse(raw)).toThrow(Error)
  })

  it('Test 5: valid JSON but missing bullCase field → throws Error "bullCase missing or empty"', () => {
    const noBullCase = { bearCase: ['a', 'b', 'c'], verdict: 'ok', newsSummaries: [] }
    const raw = JSON.stringify(noBullCase)
    expect(() => stripFencesAndParse(raw)).toThrow('bullCase missing or empty')
  })

  it('Test 6: valid JSON but missing verdict → throws Error "verdict missing"', () => {
    const noVerdict = { bullCase: ['a', 'b', 'c'], bearCase: ['x', 'y', 'z'], newsSummaries: [] }
    const raw = JSON.stringify(noVerdict)
    expect(() => stripFencesAndParse(raw)).toThrow('verdict missing')
  })
})

describe('readStreamToString', () => {
  it('Test 7: reads a ReadableStream and returns accumulated string', async () => {
    const encoder = new TextEncoder()
    const chunks = ['Hello', ', ', 'World', '!']
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk))
        }
        controller.close()
      },
    })
    const result = await readStreamToString(stream)
    expect(result).toBe('Hello, World!')
  })
})
