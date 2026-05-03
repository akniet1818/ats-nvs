import type { MatchSummary } from '@/types/candidate'

interface Props {
  score: number | null
  summary: MatchSummary | null
}

export default function ScorePanel({ score, summary }: Props) {
  const color =
    score === null
      ? 'text-gray-400'
      : score >= 70
        ? 'text-green-600'
        : score >= 50
          ? 'text-yellow-600'
          : 'text-red-600'

  const barColor =
    score === null
      ? 'bg-gray-200'
      : score >= 70
        ? 'bg-green-500'
        : score >= 50
          ? 'bg-yellow-400'
          : 'bg-red-500'

  return (
    <div className="border border-gray-200 rounded-lg p-4 flex flex-col gap-4">
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">AI-оценка</p>
        <div className="flex items-end gap-2">
          <span className={`text-4xl font-bold ${color}`}>
            {score ?? '—'}
          </span>
          {score !== null && (
            <span className="text-sm text-gray-400 mb-1">/ 100</span>
          )}
        </div>
        {score !== null && (
          <div className="mt-2 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <div
              className={`h-full rounded-full ${barColor} transition-all`}
              style={{ width: `${score}%` }}
            />
          </div>
        )}
      </div>

      {summary ? (
        <>
          {summary.strengths.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Сильные стороны
              </p>
              <ul className="flex flex-col gap-1">
                {summary.strengths.map((s, i) => (
                  <li key={i} className="flex gap-1.5 text-sm text-gray-700">
                    <span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.weaknesses.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Слабые стороны
              </p>
              <ul className="flex flex-col gap-1">
                {summary.weaknesses.map((w, i) => (
                  <li key={i} className="flex gap-1.5 text-sm text-gray-700">
                    <span className="text-red-400 mt-0.5 flex-shrink-0">✗</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.recommendation && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Рекомендация
              </p>
              <p className="text-sm text-gray-700 leading-relaxed">{summary.recommendation}</p>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-gray-400">Скрининг ещё не проведён</p>
      )}
    </div>
  )
}
