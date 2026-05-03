'use client'

import { useState } from 'react'
import { Button, Spinner, Card } from '@heroui/react'
import CVPanel from './CVPanel'
import AnalysisPanel from './AnalysisPanel'
import type { ScreeningResult } from '@/types/candidate'

interface Props {
  candidateId: string
  cvUrl: string | null
  cvDownloadUrl: string | null
  initialAnalysis: ScreeningResult | null
  telegram?: string | null
}

export default function CandidateAnalysisView({
  candidateId,
  cvUrl,
  cvDownloadUrl,
  initialAnalysis,
  telegram,
}: Props) {
  const [analysis, setAnalysis] = useState<ScreeningResult | null>(initialAnalysis)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function runAnalysis() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/candidates/screen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate_id: candidateId }),
      })
      const json = await res.json()
      if (json.error) setError(json.error)
      else setAnalysis(json.data as ScreeningResult)
    } catch {
      setError('Не удалось запустить анализ. Попробуйте ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex gap-6">
        <div className="flex-1 animate-pulse bg-gray-100 rounded-xl" style={{ height: '75vh' }} />
        <div className="flex flex-col gap-4 w-full max-w-sm">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Spinner size="sm" />
            Анализируем резюме...
          </div>
          {[120, 80, 160, 120, 100].map((h, i) => (
            <div key={i} className="animate-pulse bg-gray-100 rounded-xl" style={{ height: h }} />
          ))}
        </div>
      </div>
    )
  }

  if (!analysis) {
    return (
      <Card variant="default">
        <Card.Content className="flex flex-col items-center gap-4 py-10">
          <p className="text-sm text-gray-500">Резюме ещё не проанализировано</p>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <Button variant="primary" onPress={runAnalysis} className="w-full max-w-xs">
            Проанализировать резюме
          </Button>
        </Card.Content>
      </Card>
    )
  }

  if (!analysis) return null

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* CV viewer - 55% */}
      <div className="lg:w-[55%]">
        {cvUrl && cvDownloadUrl ? (
          <CVPanel
            cvUrl={cvUrl}
            cvDownloadUrl={cvDownloadUrl}
            weaknesses={analysis.weaknesses}
          />
        ) : (
          <Card variant="default">
            <Card.Content>
              <p className="text-sm text-gray-400 py-8 text-center">PDF не загружен</p>
            </Card.Content>
          </Card>
        )}
      </div>

      {/* Analysis - 45% */}
      <div className="lg:w-[45%]">
        <AnalysisPanel
          analysis={analysis}
          candidateId={candidateId}
          telegram={telegram}
          onRescreen={setAnalysis}
        />
      </div>
    </div>
  )
}
