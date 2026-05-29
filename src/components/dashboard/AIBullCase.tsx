'use client'

interface AIBullCaseProps {
  sentences: string[]
}

export default function AIBullCase({ sentences }: AIBullCaseProps) {
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-emerald-500 text-sm leading-none">●</span>
        <h3 className="text-sm font-semibold text-emerald-700">Bull Case</h3>
      </div>
      <ul className="space-y-2">
        {sentences.slice(0, 3).map((sentence, idx) => (
          <li key={idx} className="text-sm text-emerald-800 leading-relaxed">
            {sentence}
          </li>
        ))}
      </ul>
    </div>
  )
}
