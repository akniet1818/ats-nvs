'use client'

import { useState } from 'react'
import { Button, Spinner } from '@heroui/react'
import type { InterviewSummary } from '@/types/interview'

interface Props {
  interviewId: string
  onSummary: (summary: InterviewSummary) => void
  initialTranscript?: string | null
}

export default function TranscriptForm({ interviewId, onSummary, initialTranscript }: Props) {
  const [transcript, setTranscript] = useState(initialTranscript ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (!transcript.trim()) return
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/interviews/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interview_id: interviewId, transcript }),
      })
      const json = await res.json()
      if (json.error) {
        setError(json.error)
      } else {
        onSummary(json.data)
      }
    } catch {
      setError('Не удалось сгенерировать саммари. Попробуйте ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-700">Транскрипт звонка</label>
      <textarea
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Вставьте текст транскрипта..."
        disabled={loading}
        rows={8}
        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 resize-y disabled:opacity-50"
        style={{ minHeight: 200 }}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end">
        <Button
          variant="primary"
          onPress={handleSubmit}
          isDisabled={!transcript.trim() || loading}
        >
          {loading && <Spinner size="sm" />}
          {loading ? 'Генерируем...' : 'Сгенерировать саммари'}
        </Button>
      </div>
    </div>
  )
}
