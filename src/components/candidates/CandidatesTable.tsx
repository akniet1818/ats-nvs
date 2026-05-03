'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Table, Chip, Button, Checkbox } from '@heroui/react'
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react'
import type { Selection } from '@heroui/react'
import type { Candidate, CandidateStatus } from '@/types/candidate'

const STATUS_LABELS: Record<CandidateStatus, string> = {
  new: 'Заявка',
  screening: 'Скрининг',
  invited: 'Приглашён',
  interview: 'Интервью',
  test: 'Тестовое',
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

type SortKey = 'days' | 'created' | 'score'
type SortDir = 'asc' | 'desc'

type CandidateRow = Candidate & { jobs?: { title: string } | null }

interface Props {
  candidates: CandidateRow[]
  rejectedCandidates: CandidateRow[]
}

export default function CandidatesTable({ candidates, rejectedCandidates }: Props) {
  const router = useRouter()
  const [selectedKeys, setSelectedKeys] = useState<Selection>(new Set())
  const [rejectedOpen, setRejectedOpen] = useState(false)
  const [sortKey, setSortKey] = useState<SortKey>('created')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('asc') }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ChevronUp size={12} className="text-gray-300" />
    return sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
  }

  const sorted = [...candidates].sort((a, b) => {
    let diff = 0
    if (sortKey === 'days') {
      diff = Date.parse(a.applied_at) - Date.parse(b.applied_at)
    } else if (sortKey === 'created') {
      diff = Date.parse(a.applied_at) - Date.parse(b.applied_at)
    } else if (sortKey === 'score') {
      diff = (a.match_score ?? -1) - (b.match_score ?? -1)
    }
    return sortDir === 'asc' ? diff : -diff
  })

  return (
    <div className="flex flex-col gap-4">
      <Table>
        <Table.ScrollContainer>
          <Table.Content
            aria-label="Candidates"
            selectionMode="multiple"
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
          >
            <Table.Header>
              <Table.Column className="pr-0 w-10">
                <Checkbox aria-label="Select all" slot="selection">
                  <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                </Checkbox>
              </Table.Column>
              <Table.Column isRowHeader>Кандидат</Table.Column>
              <Table.Column>Этап</Table.Column>
              <Table.Column>
                <button
                  className="flex items-center gap-1 text-inherit"
                  onClick={() => toggleSort('days')}
                >
                  Дней на этапе <SortIcon col="days" />
                </button>
              </Table.Column>
              <Table.Column>Должность</Table.Column>
              <Table.Column>Источник</Table.Column>
              <Table.Column>
                <button
                  className="flex items-center gap-1 text-inherit"
                  onClick={() => toggleSort('score')}
                >
                  Оценка <SortIcon col="score" />
                </button>
              </Table.Column>
              <Table.Column>
                <button
                  className="flex items-center gap-1 text-inherit"
                  onClick={() => toggleSort('created')}
                >
                  Подал <SortIcon col="created" />
                </button>
              </Table.Column>
              <Table.Column> </Table.Column>
            </Table.Header>

            <Table.Body>
              {sorted.map((c) => {
                const daysInStage = Math.floor((Date.now() - Date.parse(c.applied_at)) / 86400000)
                return (
                  <Table.Row id={c.id} key={c.id}>
                    <Table.Cell className="pr-0">
                      <Checkbox aria-label={`Select ${c.full_name}`} slot="selection" variant="secondary">
                        <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
                      </Checkbox>
                    </Table.Cell>

                    <Table.Cell>
                      <button
                        className="flex items-center gap-3 text-left w-full hover:opacity-80 transition-opacity"
                        onClick={() => router.push(`/candidates/${c.id}`)}
                      >
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ backgroundColor: avatarColor(c.full_name) }}
                        >
                          {initials(c.full_name)}
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-medium">{c.full_name}</p>
                          <p className="text-xs text-muted">{c.email}</p>
                        </div>
                      </button>
                    </Table.Cell>

                    <Table.Cell>
                      <Chip size="sm" variant="soft" color={STATUS_COLOR[c.status]}>
                        {STATUS_LABELS[c.status]}
                      </Chip>
                    </Table.Cell>

                    <Table.Cell>
                      <span className="text-sm text-muted">
                        {daysInStage === 0 ? 'Сегодня' : `${daysInStage}д`}
                      </span>
                    </Table.Cell>

                    <Table.Cell>
                      {c.jobs?.title && (
                        <Chip size="sm" variant="secondary">{c.jobs.title}</Chip>
                      )}
                    </Table.Cell>

                    <Table.Cell>
                      <span className="text-sm text-muted">Отклик</span>
                    </Table.Cell>

                    <Table.Cell>
                      {c.match_score !== null && (
                        <Chip size="sm" variant="soft" color={scoreColor(c.match_score)}>
                          {c.match_score}
                        </Chip>
                      )}
                    </Table.Cell>

                    <Table.Cell>
                      <span className="text-sm text-muted whitespace-nowrap">
                        {new Date(c.applied_at).toLocaleDateString('ru', {
                          day: 'numeric', month: 'short', year: 'numeric',
                        })}
                      </span>
                    </Table.Cell>

                    <Table.Cell>
                      <button
                        className="text-muted hover:text-danger transition-colors text-base leading-none"
                        title="Отклонить"
                      >
                        ⊘
                      </button>
                    </Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>

      {/* Rejected section */}
      {rejectedCandidates.length > 0 && (
        <div>
          <Button variant="ghost" size="sm" onPress={() => setRejectedOpen((p) => !p)}>
            {rejectedOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            Отклонённые ({rejectedCandidates.length})
          </Button>

          {rejectedOpen && (
            <div className="mt-3">
              <Table>
                <Table.ScrollContainer>
                  <Table.Content aria-label="Отклонённые кандидаты">
                    <Table.Header>
                      <Table.Column isRowHeader>Кандидат</Table.Column>
                      <Table.Column>Должность</Table.Column>
                      <Table.Column>Оценка</Table.Column>
                      <Table.Column>Дата</Table.Column>
                    </Table.Header>
                    <Table.Body>
                      {rejectedCandidates.map((c) => (
                        <Table.Row id={c.id} key={c.id}>
                          <Table.Cell>
                            <button
                              className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
                              onClick={() => router.push(`/candidates/${c.id}`)}
                            >
                              <div
                                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                                style={{ backgroundColor: avatarColor(c.full_name) }}
                              >
                                {initials(c.full_name)}
                              </div>
                              <span className="text-sm font-medium">{c.full_name}</span>
                            </button>
                          </Table.Cell>
                          <Table.Cell>
                            {c.jobs?.title && (
                              <Chip size="sm" variant="secondary">{c.jobs.title}</Chip>
                            )}
                          </Table.Cell>
                          <Table.Cell>
                            {c.match_score !== null && (
                              <Chip size="sm" variant="soft" color={scoreColor(c.match_score)}>
                                {c.match_score}
                              </Chip>
                            )}
                          </Table.Cell>
                          <Table.Cell>
                            <span className="text-sm text-muted">
                              {new Date(c.applied_at).toLocaleDateString('ru', {
                                day: 'numeric', month: 'short', year: 'numeric',
                              })}
                            </span>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Content>
                </Table.ScrollContainer>
              </Table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
