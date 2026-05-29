'use client'

import { use } from 'react'
import type { FinnhubNewsItem, StockPayload } from '@/types/stock'

function formatNewsDate(unixTimestamp: number): string {
  return new Date(unixTimestamp * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function NewsFeed({
  stockDataPromise,
  summaries,
}: {
  stockDataPromise: Promise<StockPayload>
  summaries?: string[]
}) {
  const stockData = use(stockDataPromise)

  // NEWS-04: empty state — render section with message if no news data
  if (!stockData.news || stockData.news.length === 0) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4 animate-fadeIn">
        <h2 className="text-sm font-medium text-neutral-700 mb-3">Recent News</h2>
        <p className="text-sm text-neutral-400">No recent news found for this ticker.</p>
      </div>
    )
  }

  const articles: FinnhubNewsItem[] = stockData.news.slice(0, 5)

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-medium text-neutral-700 mb-3">Recent News</h2>
      <div className="space-y-3">
        {articles.map((item, i) => (
          <article
            key={item.id}
            className="border-b border-neutral-100 pb-3 last:border-0 last:pb-0"
          >
            {/* Headline — links to full article, opens in new tab, truncated to 2 lines */}
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-sm font-medium text-neutral-900 hover:text-neutral-600 line-clamp-2 leading-snug mb-1"
            >
              {item.headline}
            </a>
            {/* Source + date row */}
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-neutral-400">{item.source}</span>
              <span className="text-neutral-200">·</span>
              <span className="text-xs text-neutral-400">{formatNewsDate(item.datetime)}</span>
            </div>
            {/* AI summary — shown when available, nothing rendered if not yet generated */}
            {summaries?.[i] && (
              <p className="text-xs text-neutral-600">{summaries[i]}</p>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
