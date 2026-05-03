'use client'

import { useState } from 'react'
import { Card, Chip, Spinner } from '@heroui/react'
import ScoreBadge from './ScoreBadge'
import ScoreBreakdownPanel from './ScoreBreakdownPanel'
import RecommendationCard from './RecommendationCard'
import type { ScreeningResult } from '@/types/candidate'

interface Props {
  analysis: ScreeningResult
  candidateId: string
  telegram?: string | null
  onRescreen: (result: ScreeningResult) => void
}

export default function AnalysisPanel({ analysis, candidateId, telegram, onRescreen }: Props) {
  const [rescreening, setRescreening] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleRescreen() {
    setRescreening(true)
    setError(null)
    try {
      const res = await fetch('/api/candidates/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate_id: candidateId }),
      })
      const json = await res.json()
      if (json.error) setError(json.error)
      else onRescreen(json.data as ScreeningResult)
    } catch {
      setError('Ошибка. Попробуйте ещё раз.')
    } finally {
      setRescreening(false)
    }
  }

  return (
    <Card variant="default" className="h-full">
      <Card.Content className="flex flex-col gap-5 py-5">
        {/* Score */}
        <div className="flex justify-center">
          <ScoreBadge score={analysis.match_score} />
        </div>

        {/* Score breakdown accordion */}
        {analysis.score_breakdown && (
          <ScoreBreakdownPanel breakdown={analysis.score_breakdown} />
        )}

        {/* Summary */}
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Резюме кандидата</p>
          <p className="text-sm text-gray-700 leading-relaxed">{analysis.summary}</p>
        </div>

        {/* Strengths */}
        {analysis.strengths.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">✅ Сильные стороны</p>
            <ul className="flex flex-col gap-3">
              {analysis.strengths.map((s, i) => (
                <li key={i} className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-gray-800">{s.point}</span>
                  <span className="text-xs text-gray-400 italic">{s.evidence}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Weaknesses */}
        {analysis.weaknesses.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">🚩 Слабые стороны</p>
            <ul className="flex flex-col gap-3">
              {analysis.weaknesses.map((w, i) => (
                <li key={i} className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-gray-800">{w.point}</span>
                  <span className="text-xs text-gray-400 italic">{w.evidence}</span>
                  {w.cv_phrase && (
                    <Chip size="sm" variant="soft" color="danger" className="w-fit mt-0.5">
                      &ldquo;{w.cv_phrase}&rdquo;
                    </Chip>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommendation */}
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">📌 Рекомендация</p>
          <RecommendationCard
            recommendation={analysis.recommendation}
            reason={analysis.recommendation_reason}
            candidateId={candidateId}
            telegram={telegram}
          />
        </div>

        {/* Re-screen */}
        <div className="flex flex-col gap-1 pt-1 border-t border-gray-100">
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            onClick={handleRescreen}
            disabled={rescreening}
            className="text-xs text-gray-400 hover:text-gray-600 underline disabled:opacity-50 flex items-center gap-1.5 w-fit"
          >
            {rescreening && <Spinner size="sm" />}
            Перезапустить анализ
          </button>
        </div>
      </Card.Content>
    </Card>
  )
}
