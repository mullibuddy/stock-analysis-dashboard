export default function Loading() {
  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="h-24 rounded-lg bg-neutral-100 animate-pulse" />
      <div className="grid grid-cols-[3fr_2fr] gap-6">
        <div className="h-80 rounded-lg bg-neutral-100 animate-pulse" />
        <div className="h-80 rounded-lg bg-neutral-100 animate-pulse" />
      </div>
      <div className="grid grid-cols-[2fr_3fr] gap-6">
        <div className="h-64 rounded-lg bg-neutral-100 animate-pulse" />
        <div className="h-64 rounded-lg bg-neutral-100 animate-pulse" />
      </div>
      <div className="h-48 rounded-lg bg-neutral-100 animate-pulse" />
    </main>
  )
}
