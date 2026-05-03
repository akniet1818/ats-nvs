'use client'

import { Chip, Button } from '@heroui/react'
import type { Interview, InterviewType, InterviewStatus } from '@/types/interview'

const TYPE_LABELS: Record<InterviewType, string> = {
  welcome_call: 'Велком кол',
  tech_interview: 'Тех интервью',
  test_defence: 'Защита',
}

const TYPE_COLOR: Record<InterviewType, 'default' | 'accent' | 'warning'> = {
  welcome_call: 'default',
  tech_interview: 'accent',
  test_defence: 'warning',
}

const STATUS_COLOR: Record<InterviewStatus, 'default' | 'success' | 'danger' | 'warning'> = {
  scheduled: 'warning',
  completed: 'success',
  cancelled: 'danger',
  no_show: 'danger',
}

const STATUS_LABELS: Record<InterviewStatus, string> = {
  scheduled: 'Запланировано',
  completed: 'Завершено',
  cancelled: 'Отменено',
  no_show: 'Не явился',
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

interface Props {
  interview: Interview
}

export default function InterviewCard({ interview }: Props) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-lg border border-gray-200 bg-white">
      <div className="flex items-center gap-3 min-w-0">
        <Chip color={TYPE_COLOR[interview.type]} variant="soft" size="sm">
          {TYPE_LABELS[interview.type]}
        </Chip>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium truncate">
            {interview.scheduled_at ? formatDateTime(interview.scheduled_at) : '—'}
          </span>
          {interview.interviewer && (
            <span className="text-xs text-gray-400">{interview.interviewer}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Chip color={STATUS_COLOR[interview.status]} variant="soft" size="sm">
          {STATUS_LABELS[interview.status]}
        </Chip>
        {interview.meeting_url && interview.status === 'scheduled' && (
          <Button
            variant="outline"
            size="sm"
            onPress={() => window.open(interview.meeting_url!, '_blank')}
          >
            Войти
          </Button>
        )}
      </div>
    </div>
  )
}
