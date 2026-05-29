'use client'

interface AIBearCaseProps {
  sentences: string[]
}

export default function AIBearCase({ sentences }: AIBearCaseProps) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-rose-500 text-sm leading-none">●</span>
        <h3 className="text-sm font-semibold text-rose-600">Bear Case</h3>
      </div>
      <ul className="space-y-2">
        {sentences.slice(0, 3).map((sentence, idx) => (
          <li key={idx} className="text-sm text-rose-800 leading-relaxed">
            {sentence}
          </li>
        ))}
      </ul>
    </div>
  )
}
