'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Countdown from './Countdown'
import type { WelcomeCallInterview } from '@/types/welcome-call'

interface Props {
  interview: WelcomeCallInterview
  role: 'candidate' | 'interviewer'
  candidateName: string
  candidateScore: number | null
  jobTitle: string
}

export default function CallClient({ interview, role, candidateName, candidateScore, jobTitle }: Props) {
  const router = useRouter()
  const scheduledAt = interview.scheduled_at
  const now = Date.now()
  const startTime = scheduledAt ? new Date(scheduledAt).getTime() : now
  const canJoin = now >= startTime - 5 * 60 * 1000

  const [ready, setReady] = useState(canJoin)
  const [ending, setEnding] = useState(false)

  async function handleEndCall() {
    setEnding(true)
    try {
      await fetch(`/api/interviews/${interview.id}/end`, { method: 'POST' })
    } catch {
      // best-effort
    }
    router.push(`/candidates/${interview.candidate_id}`)
  }

  if (!ready) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {role === 'interviewer' && (
          <div className="mb-8 text-center">
            <p className="text-gray-400 text-sm mb-1">Кандидат</p>
            <p className="text-white text-xl font-semibold">{candidateName}</p>
            {candidateScore !== null && (
              <p className="text-gray-400 text-sm mt-1">Совпадение: {candidateScore}/100</p>
            )}
            <p className="text-gray-500 text-sm mt-1">{jobTitle}</p>
          </div>
        )}
        {scheduledAt && <Countdown scheduledAt={scheduledAt} onReady={() => setReady(true)} />}
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {role === 'interviewer' && (
        <div className="shrink-0 px-6 py-3 bg-[#1A1A1A] border-b border-[#2A2A2A] flex items-center gap-4">
          <div>
            <span className="text-xs text-gray-500">Кандидат: </span>
            <span className="text-sm text-white font-medium">{candidateName}</span>
          </div>
          {candidateScore !== null && (
            <div>
              <span className="text-xs text-gray-500">Совпадение: </span>
              <span className="text-sm text-white font-medium">{candidateScore}/100</span>
            </div>
          )}
          <div>
            <span className="text-xs text-gray-500">Позиция: </span>
            <span className="text-sm text-white font-medium">{jobTitle}</span>
          </div>
        </div>
      )}

      {interview.daily_room_url ? (
        <iframe
          src={interview.daily_room_url}
          allow="camera; microphone; fullscreen; display-capture; speaker"
          className="flex-1 w-full border-0"
          title="NVS Welcome Call"
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400">
          <p>Видеокомната не создана. Используйте Google Meet ниже.</p>
        </div>
      )}

      {role === 'interviewer' && (
        <div className="shrink-0 flex justify-center py-4 border-t border-[#2A2A2A]">
          <button
            onClick={handleEndCall}
            disabled={ending}
            className="px-6 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-medium transition-colors"
          >
            {ending ? 'Завершение...' : 'Завершить звонок'}
          </button>
        </div>
      )}
    </div>
  )
}
