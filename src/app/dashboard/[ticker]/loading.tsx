export default function Loading() {
  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Hero skeleton */}
      <div className="rounded-lg border border-neutral-200 bg-white p-4 h-24 animate-pulse">
        <div className="flex items-center gap-3 h-full">
          <div className="w-10 h-10 rounded bg-neutral-200" />
          <div className="space-y-2 flex-1">
            <div className="h-4 bg-neutral-200 rounded w-48" />
            <div className="h-3 bg-neutral-100 rounded w-32" />
          </div>
          <div className="space-y-2 text-right">
            <div className="h-8 bg-neutral-200 rounded w-24 ml-auto" />
            <div className="h-3 bg-neutral-100 rounded w-16 ml-auto" />
          </div>
        </div>
      </div>

      {/* Chart + Metrics skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
        {/* Chart skeleton — range bar shaped */}
        <div className="rounded-lg border border-neutral-200 bg-white p-4 h-80 animate-pulse">
          <div className="h-3 bg-neutral-200 rounded w-24 mb-4" />
          <div className="relative h-2 rounded-full bg-neutral-200 my-8 mx-4" />
          <div className="flex justify-between mt-10 mx-4">
            <div className="h-3 bg-neutral-100 rounded w-20" />
            <div className="h-3 bg-neutral-200 rounded w-16" />
            <div className="h-3 bg-neutral-100 rounded w-20" />
          </div>
        </div>
        {/* Metrics skeleton */}
        <div className="rounded-lg border border-neutral-200 bg-white p-4 h-80 animate-pulse">
          <div className="h-3 bg-neutral-200 rounded w-24 mb-4" />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-14 bg-neutral-100 rounded" />
            ))}
          </div>
        </div>
      </div>

      {/* AI + News block skeleton */}
      <div className="h-96 rounded-lg bg-neutral-100 animate-pulse" />
    </main>
  )
}
