'use client'

import { useState, useEffect, useCallback } from 'react'
import type { StockPayload, AIAnalysis } from '@/types/stock'
import { readStreamToString, stripFencesAndParse } from '@/lib/parse-ai'
import AIBullCase from './AIBullCase'
import AIBearCase from './AIBearCase'
import AIVerdict from './AIVerdict'

type AIState = 'idle' | 'analyzing' | 'streaming' | 'complete' | 'error'

const STATUS_MESSAGES = (companyName: string) => [
  `Searching recent news on ${companyName}...`,
  'Analyzing market conditions...',
  'Building bull and bear cases...',
]

interface AIAnalysisSectionProps {
  stockData: StockPayload
  onComplete?: (summaries: string[]) => void
}

export default function AIAnalysisSection({ stockData, onComplete }: AIAnalysisSectionProps) {
  const [state, setState] = useState<AIState>('idle')
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [statusIdx, setStatusIdx] = useState(0)

  const runAnalysis = useCallback(async () => {
    setState('analyzing')
    setStatusIdx(0)
    try {
      const res = await fetch('/api/ai-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stockData }),
      })
      if (!res.ok) {
        throw new Error('HTTP ' + res.status)
      }
      setState('streaming')
      const raw = await readStreamToString(res.body!)
      const parsed = stripFencesAndParse(raw)
      setAnalysis(parsed)
      setState('complete')
      onComplete?.(parsed.newsSummaries)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setState('error')
    }
  }, [stockData, onComplete])

  // Cycle status messages while analyzing or streaming
  useEffect(() => {
    if (state !== 'analyzing' && state !== 'streaming') return
    const companyName = stockData.profile?.name ?? stockData.ticker
    const messages = STATUS_MESSAGES(companyName)
    const interval = setInterval(() => {
      setStatusIdx(i => (i + 1) % messages.length)
    }, 2000)
    return () => clearInterval(interval)
  }, [state, stockData.profile?.name, stockData.ticker])

  // Trigger analysis after stockData is resolved
  useEffect(() => {
    if (stockData.ticker && !stockData.error) {
      runAnalysis()
    }
  }, [stockData.ticker]) // eslint-disable-line react-hooks/exhaustive-deps

  if (state === 'idle') {
    return null
  }

  if (state === 'analyzing' || state === 'streaming') {
    const companyName = stockData.profile?.name ?? stockData.ticker
    const messages = STATUS_MESSAGES(companyName)
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-full border-2 border-neutral-300 border-t-neutral-600 animate-spin flex-shrink-0" />
          <p className="text-sm text-neutral-600">{messages[statusIdx]}</p>
        </div>
      </div>
    )
  }

  if (state === 'complete' && analysis) {
    return (
      <div className="space-y-4 animate-fadeIn">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AIBullCase sentences={analysis.bullCase} />
          <AIBearCase sentences={analysis.bearCase} />
        </div>
        <AIVerdict verdict={analysis.verdict} />
      </div>
    )
  }

  // error state
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
      <p className="text-sm font-semibold text-rose-700">AI analysis unavailable</p>
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
      <button
        onClick={() => {
          setError(null)
          runAnalysis()
        }}
        className="mt-3 text-xs font-medium text-rose-700 underline hover:no-underline"
      >
        Retry analysis
      </button>
    </div>
  )
}
