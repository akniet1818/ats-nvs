'use client'

import { useState } from 'react'
import { Card } from '@heroui/react'
import InterviewCard from './InterviewCard'
import TranscriptForm from './TranscriptForm'
import CallSummary from './CallSummary'
import type { Interview, InterviewSummary } from '@/types/interview'

interface Props {
  interviews: Interview[]
}

export default function InterviewSection({ interviews }: Props) {
  const [summaries, setSummaries] = useState<Record<string, InterviewSummary>>(() =>
    Object.fromEntries(
      interviews
        .filter((i) => i.summary)
        .map((i) => [i.id, i.summary!])
    )
  )

  return (
    <Card variant="default">
      <Card.Content className="py-5">
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-4">Интервью</p>
        {!interviews.length ? (
          <p className="text-sm text-gray-400">Интервью не запланированы</p>
        ) : (
          <div className="flex flex-col gap-4">
            {interviews.map((interview) => {
              const summary = summaries[interview.id]
              return (
                <div key={interview.id} className="flex flex-col gap-3">
                  <InterviewCard interview={interview} />
                  {summary ? (
                    <CallSummary summary={summary} />
                  ) : (
                    (interview.status === 'scheduled' || interview.status === 'completed') && (
                      <TranscriptForm
                        interviewId={interview.id}
                        initialTranscript={interview.transcript}
                        onSummary={(s) => setSummaries((prev) => ({ ...prev, [interview.id]: s }))}
                      />
                    )
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Card.Content>
    </Card>
  )
}
