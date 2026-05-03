'use client'

import { Card, Chip } from '@heroui/react'
import CopyJobButton from '@/components/jobs/CopyJobButton'
import type { Job } from '@/types/job'

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'success' | 'danger'> = {
  draft: 'warning',
  active: 'success',
  closed: 'danger',
  deleted: 'danger',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Черновик',
  active: 'Активна',
  closed: 'Закрыта',
  deleted: 'Удалена',
}

interface Props {
  job: Job
  applyUrl: string
  lang: 'ru' | 'en'
}

export default function JobHeader({ job, applyUrl, lang }: Props) {
  return (
    <Card variant="default" className="mb-6">
      <Card.Header>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <Card.Title className="text-2xl font-bold">{job.title}</Card.Title>
              <Chip
                color={STATUS_COLOR[job.status] ?? 'default'}
                variant="soft"
                size="sm"
              >
                {STATUS_LABELS[job.status] ?? job.status}
              </Chip>
            </div>
            <Card.Description>
              {job.grade} · {job.department} · {job.employment_type}
              {job.experience_years ? ` · ${job.experience_years}+ лет` : ''}
            </Card.Description>
          </div>
          <CopyJobButton job={job} applyUrl={applyUrl} lang={lang} />
        </div>
      </Card.Header>

      {job.stack?.length > 0 && (
        <Card.Content>
          <div className="flex flex-wrap gap-1.5">
            {job.stack.map((tag: string) => (
              <Chip key={tag} size="sm" variant="secondary">
                {tag}
              </Chip>
            ))}
          </div>
        </Card.Content>
      )}
    </Card>
  )
}
