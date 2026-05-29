import type { StockPayload } from '@/types/stock'

function getEarningsBadge(
  actual: number | null,
  estimate: number | null
): { label: string; className: string } {
  if (actual === null || estimate === null) {
    return { label: '—', className: 'bg-neutral-100 text-neutral-500' }
  }
  if (actual > estimate * 1.01) {
    return { label: 'Beat', className: 'bg-emerald-100 text-emerald-700' }
  }
  if (actual < estimate * 0.99) {
    return { label: 'Miss', className: 'bg-red-100 text-red-700' }
  }
  return { label: 'Met', className: 'bg-neutral-200 text-neutral-600' }
}

function getEarningsSoonDays(period: string): number | null {
  const periodDate = new Date(period)
  const today = new Date()
  const diffMs = periodDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  // Only show badge for future dates within 30 days
  if (diffDays > 0 && diffDays <= 30) return diffDays
  return null
}

export default async function EarningsSnapshot({
  stockDataPromise,
}: {
  stockDataPromise: Promise<StockPayload>
}) {
  const stockData = await stockDataPromise

  // EARN-04: null guard — return null if no earnings data (no broken layout, no empty box)
  if (!stockData.earnings || stockData.earnings.length === 0) {
    return null
  }

  const earningsSoonDays = getEarningsSoonDays(stockData.earnings[0].period)

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 animate-fadeIn">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-medium text-neutral-700">Earnings Snapshot</h2>
        {/* EARN-03: earnings-soon badge (rarely fires with free-tier data) */}
        {earningsSoonDays !== null && (
          <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700 font-medium">
            Earnings in {earningsSoonDays} days
          </span>
        )}
      </div>
      <div className="space-y-2">
        {stockData.earnings.slice(0, 4).map((item) => {
          const badge = getEarningsBadge(item.actual, item.estimate)
          return (
            <div
              key={item.period}
              className="flex items-center justify-between py-2 border-b border-neutral-100 last:border-0"
            >
              <span className="text-sm font-medium text-neutral-700 w-20">
                Q{item.quarter} {item.year}
              </span>
              <div className="flex items-center gap-4 text-right">
                <div>
                  <p className="text-xs text-neutral-400">Est.</p>
                  <p className="text-sm tabular-nums">
                    {item.estimate !== null ? `$${item.estimate.toFixed(2)}` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-neutral-400">Actual</p>
                  <p className="text-sm tabular-nums font-medium">
                    {item.actual !== null ? `$${item.actual.toFixed(2)}` : '—'}
                  </p>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
