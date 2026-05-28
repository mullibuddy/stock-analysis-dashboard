import type { FinnhubNewsItem, StockPayload } from '@/types/stock'

function formatNewsDate(unixTimestamp: number): string {
  return new Date(unixTimestamp * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default async function NewsFeed({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise

  // NEWS-04: empty state — render section with message if no news data
  if (!stockData.news || stockData.news.length === 0) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-4">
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
        {articles.map((item) => (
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
            {/* AI summary placeholder — Phase 3 replaces this with real AI summaries */}
            <p className="text-xs text-neutral-400 italic">AI analysis coming in Phase 3...</p>
          </article>
        ))}
      </div>
    </div>
  )
}
