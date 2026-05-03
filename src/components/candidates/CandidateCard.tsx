'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Chip, Button, Spinner } from '@heroui/react'
import { Tag, Clock } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ru } from 'date-fns/locale'
import type { Candidate } from '@/types/candidate'

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((n) => n[0]?.toUpperCase() ?? '').join('')
}

function avatarColor(name: string) {
  const colors = ['#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#EF4444', '#06B6D4']
  return colors[name.charCodeAt(0) % colors.length]
}

function scoreColor(score: number): 'success' | 'warning' | 'danger' {
  if (score >= 70) return 'success'
  if (score >= 50) return 'warning'
  return 'danger'
}

interface Props {
  candidate: Candidate & { jobs?: { title: string } | null }
}

export default function CandidateCard({ candidate }: Props) {
  const router = useRouter()
  const [inviting, setInviting] = useState(false)
  const [inviteDone, setInviteDone] = useState(false)

  const timeAgo = formatDistanceToNow(new Date(candidate.applied_at), {
    addSuffix: true,
    locale: ru,
  })

  async function handleInvite() {
    setInviting(true)
    await fetch('/api/candidates/auto-invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidate_id: candidate.id, job_id: candidate.job_id }),
    })
    setInviting(false)
    setInviteDone(true)
    router.refresh()
  }

  const showInvite = candidate.status === 'interview' && !candidate.invited_at && !inviteDone
  const showSendTest = candidate.status === 'test'

  return (
    <Card
      variant="default"
      className="mb-2 cursor-grab active:cursor-grabbing select-none"
      onClick={() => router.push(`/candidates/${candidate.id}`)}
    >
      <Card.Content className="p-3">
        {/* Row 1: Avatar + Name + Score */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: avatarColor(candidate.full_name) }}
            >
              {initials(candidate.full_name)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight truncate">{candidate.full_name}</p>
              <p className="text-xs text-muted">Подал {timeAgo}</p>
            </div>
          </div>
          {candidate.match_score !== null && (
            <Chip size="sm" variant="soft" color={scoreColor(candidate.match_score)} className="shrink-0">
              {candidate.match_score}
            </Chip>
          )}
        </div>

        {/* Job tag */}
        {candidate.jobs?.title && (
          <div className="flex items-center gap-1.5 mb-2">
            <Tag size={11} className="text-muted shrink-0" />
            <span className="text-xs text-muted truncate">{candidate.jobs.title}</span>
          </div>
        )}

        {/* Stage-specific status hint */}
        {candidate.status === 'screening' && (
          <div className="flex items-center gap-1.5 mb-2">
            <Clock size={11} className="text-muted shrink-0" />
            {candidate.match_score !== null ? (
              <span className="text-xs text-green-600 font-medium">Проверен</span>
            ) : (
              <span className="text-xs text-muted">Не проверен</span>
            )}
          </div>
        )}
        {candidate.status === 'interview' && (
          <div className="flex items-center gap-1.5 mb-2">
            <Clock size={11} className="text-muted shrink-0" />
            <span className="text-xs text-muted">Не запланировано</span>
          </div>
        )}

        {/* Reserve tag */}
        {candidate.status === 'reserve' && (
          <div className="mb-2">
            <Chip size="sm" variant="soft" color="warning">Возможно</Chip>
          </div>
        )}

        {/* Bottom: reviewer + Review button */}
        <div
          className="flex items-center justify-between gap-2 pt-2 border-t border-surface"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-full bg-surface-secondary flex items-center justify-center text-[10px] font-bold text-muted">
              A
            </div>
            <span className="text-xs text-muted">Akniet</span>
          </div>
          {showInvite ? (
            <Button
              variant="outline"
              size="sm"
              onPress={handleInvite}
              isDisabled={inviting}
            >
              {inviting ? <Spinner size="sm" /> : 'Пригласить'}
            </Button>
          ) : showSendTest ? (
            <Button
              variant="outline"
              size="sm"
              onPress={() => router.push(`/candidates/${candidate.id}#test-section`)}
            >
              Отправить тест
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onPress={() => router.push(`/candidates/${candidate.id}`)}
            >
              Review →
            </Button>
          )}
        </div>
      </Card.Content>
    </Card>
  )
}
