'use client'

interface AIVerdictProps {
  verdict: string
}

export default function AIVerdict({ verdict }: AIVerdictProps) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-neutral-700 mb-2">Verdict</h3>
      <p className="text-sm text-neutral-700 leading-relaxed">{verdict}</p>
      <p className="mt-3 text-xs text-neutral-400 border-t border-neutral-100 pt-2">
        AI-generated analysis for informational purposes only. Not financial advice.
      </p>
    </div>
  )
}
