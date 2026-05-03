'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Chip, Button } from '@heroui/react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { Candidate, CandidateStatus } from '@/types/candidate'

const STATUS_LABELS: Record<CandidateStatus, string> = {
  new: 'Новые',
  screening: 'Скрининг',
  invited: 'Приглашён',
  interview: 'Интервью',
  test: 'Тест',
  offer: 'Оффер',
  hired: 'Принят',
  rejected: 'Отклонён',
  reserve: 'Резерв',
  talent_pool: 'Пул талантов',
}

const STATUS_COLOR: Record<CandidateStatus, 'default' | 'warning' | 'success' | 'danger' | 'accent'> = {
  new: 'default',
  screening: 'warning',
  invited: 'accent',
  interview: 'accent',
  test: 'accent',
  offer: 'success',
  hired: 'success',
  rejected: 'danger',
  reserve: 'warning',
  talent_pool: 'accent',
}

function scoreColor(score: number): 'success' | 'warning' | 'danger' {
  if (score >= 70) return 'success'
  if (score >= 50) return 'warning'
  return 'danger'
}

const ACTIVE_STATUSES: CandidateStatus[] = ['new', 'screening', 'interview', 'test', 'offer', 'hired', 'reserve']

interface Props {
  candidates: (Candidate & { jobs?: { title: string } | null })[]
  rejectedCandidates: (Candidate & { jobs?: { title: string } | null })[]
}

export default function CandidatesClient({ candidates, rejectedCandidates }: Props) {
  const router = useRouter()
  const [activeFilter, setActiveFilter] = useState<CandidateStatus | 'all'>('all')
  const [rejectedOpen, setRejectedOpen] = useState(false)

  const filters: { id: CandidateStatus | 'all'; label: string }[] = [
    { id: 'all', label: 'Все' },
    ...ACTIVE_STATUSES
      .filter((s) => candidates.some((c) => c.status === s))
      .map((s) => ({ id: s, label: STATUS_LABELS[s] })),
  ]

  const filtered = activeFilter === 'all'
    ? candidates
    : candidates.filter((c) => c.status === activeFilter)

  return (
    <div className="flex flex-col gap-6">
      {/* Filter tabs */}
      {filters.length > 2 && (
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                activeFilter === f.id
                  ? 'bg-foreground text-background'
                  : 'bg-surface text-muted hover:text-foreground'
              }`}
            >
              {f.label}
              {f.id !== 'all' && (
                <span className="ml-1.5 text-xs opacity-60">
                  {candidates.filter((c) => c.status === f.id).length}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Candidate list */}
      {filtered.length === 0 ? (
        <Card variant="default">
          <Card.Content className="py-12 text-center">
            <p className="text-sm text-muted">Нет кандидатов в этом статусе</p>
          </Card.Content>
        </Card>
      ) : (
        <Card variant="default">
          <Card.Content className="p-0">
            <div className="divide-y divide-gray-100">
              {filtered.map((c) => (
                <div
                  key={c.id}
                  onClick={() => router.push(`/candidates/${c.id}`)}
                  className="flex items-center justify-between px-5 py-3.5 cursor-pointer hover:bg-surface transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-surface-secondary flex items-center justify-center text-sm font-semibold text-muted shrink-0">
                      {c.full_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{c.full_name}</p>
                      <p className="text-xs text-muted truncate">{c.jobs?.title ?? '—'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {c.match_score !== null && (
                      <Chip size="sm" variant="soft" color={scoreColor(c.match_score)}>
                        {c.match_score}/100
                      </Chip>
                    )}
                    <Chip size="sm" variant="soft" color={STATUS_COLOR[c.status]}>
                      {STATUS_LABELS[c.status]}
                    </Chip>
                    <span className="text-xs text-muted hidden sm:block">
                      {new Date(c.applied_at).toLocaleDateString('ru')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card.Content>
        </Card>
      )}

      {/* Rejected section */}
      {rejectedCandidates.length > 0 && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => setRejectedOpen((p) => !p)}
            className="text-muted"
          >
            {rejectedOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            Отклонённые ({rejectedCandidates.length})
          </Button>

          {rejectedOpen && (
            <Card variant="default" className="mt-3">
              <Card.Content className="p-0">
                <div className="divide-y divide-gray-100">
                  {rejectedCandidates.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => router.push(`/candidates/${c.id}`)}
                      className="flex items-center justify-between px-5 py-3 cursor-pointer hover:bg-surface transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-surface-secondary flex items-center justify-center text-xs font-semibold text-muted shrink-0">
                          {c.full_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{c.full_name}</p>
                          {c.jobs?.title && (
                            <p className="text-xs text-muted truncate">{c.jobs.title}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {c.match_score !== null && (
                          <Chip size="sm" variant="soft" color={scoreColor(c.match_score)}>
                            {c.match_score}/100
                          </Chip>
                        )}
                        <span className="text-xs text-muted">
                          {new Date(c.applied_at).toLocaleDateString('ru')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card.Content>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
