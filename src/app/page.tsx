'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const [ticker, setTicker] = useState('')
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const normalized = ticker.trim().toUpperCase()
    if (normalized) {
      router.push('/dashboard/' + normalized)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="flex flex-col items-center">
        <h1 className="text-3xl font-bold text-neutral-900 mb-2">AI Stock Analysis</h1>
        <p className="text-neutral-500 text-sm mb-8 max-w-xs text-center">
          Enter a ticker symbol to see price, metrics, analyst sentiment, and AI analysis in one place.
        </p>
        <form onSubmit={handleSubmit} className="flex gap-3">
          <input
            type="text"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            placeholder="AAPL, TSLA, NVDA..."
            maxLength={5}
            className="border border-neutral-300 rounded-lg px-4 py-2 text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-neutral-900 w-40"
          />
          <button
            type="submit"
            className="bg-neutral-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-neutral-700 transition-colors"
          >
            Analyze
          </button>
        </form>
      </div>
    </div>
  )
}
