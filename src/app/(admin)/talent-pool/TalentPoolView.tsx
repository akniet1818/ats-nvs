'use client'

import Link from 'next/link'
import { Card, Chip } from '@heroui/react'
import type { Candidate } from '@/types/candidate'

type Row = Candidate & { jobs?: { id: string; title: string } | null }

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function StatusChip({ status }: { status: string }) {
  if (status === 'reserve') {
    return <Chip size="sm" variant="soft" color="warning">В резерве</Chip>
  }
  return <Chip size="sm" variant="soft" color="accent">Пул талантов</Chip>
}

function ScoreChip({ score }: { score: number | null }) {
  if (score === null) return null
  const color = score >= 75 ? 'success' : score >= 50 ? 'warning' : 'danger'
  return <Chip size="sm" variant="secondary" color={color}>{score}%</Chip>
}

function CandidateCard({ c }: { c: Row }) {
  return (
    <Link href={`/candidates/${c.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <Card.Header className="gap-1">
          <div className="flex items-start justify-between gap-2 w-full">
            <Card.Title className="text-sm leading-snug">{c.full_name}</Card.Title>
            <div className="flex gap-1.5 flex-shrink-0">
              <StatusChip status={c.status} />
              <ScoreChip score={c.match_score} />
            </div>
          </div>
          <Card.Description className="text-xs">
            {c.jobs?.title ?? '—'}
          </Card.Description>
        </Card.Header>
        <Card.Content className="pt-0">
          <div className="flex flex-col gap-0.5 text-xs text-muted">
            <span>{c.email}</span>
            {c.telegram && <span>{c.telegram}</span>}
          </div>
        </Card.Content>
        <Card.Footer className="pt-0">
          <span className="text-xs text-muted">
            {c.status === 'talent_pool' && c.added_to_pool_at
              ? `В базе с ${formatDate(c.added_to_pool_at)}`
              : `Подано ${formatDate(c.applied_at)}`}
          </span>
        </Card.Footer>
      </Card>
    </Link>
  )
}

interface Props {
  rows: Row[]
}

export default function TalentPoolView({ rows }: Props) {
  const poolCandidates = rows.filter((r) => r.status === 'talent_pool')
  const reserveCandidates = rows.filter((r) => r.status === 'reserve')

  return (
    <main className="px-6 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">База резервных кандидатов</h1>
        <p className="text-sm text-muted mt-1">
          {rows.length} кандидатов — {reserveCandidates.length} в резерве,{' '}
          {poolCandidates.length} в пуле талантов
        </p>
      </div>

      <section className="mb-10">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
          В резерве
          <Chip size="sm" variant="soft" color="warning">{reserveCandidates.length}</Chip>
        </h2>
        {reserveCandidates.length === 0 ? (
          <p className="text-sm text-muted">Нет кандидатов в резерве</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {reserveCandidates.map((c) => <CandidateCard key={c.id} c={c} />)}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
          Пул талантов
          <Chip size="sm" variant="soft" color="accent">{poolCandidates.length}</Chip>
        </h2>
        {poolCandidates.length === 0 ? (
          <p className="text-sm text-muted">
            Здесь появятся кандидаты, которых вы отклонили — они автоматически добавляются в базу
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {poolCandidates.map((c) => <CandidateCard key={c.id} c={c} />)}
          </div>
        )}
      </section>
    </main>
  )
}
