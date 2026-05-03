'use client'

import { useRouter } from 'next/navigation'
import { Button, Card, Chip } from '@heroui/react'
import { Plus } from 'lucide-react'
import type { Job } from '@/types/job'

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'success' | 'danger'> = {
  draft: 'warning',
  published: 'success',
  archived: 'default',
  active: 'success',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Черновик',
  published: 'Опубликовано',
  archived: 'Архив',
  active: 'Активно',
}

interface Props {
  jobs: Job[]
}

export default function JobsClient({ jobs }: Props) {
  const router = useRouter()

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Вакансии</h1>
        <Button variant="primary" onPress={() => router.push('/jobs/new')}>
          <Plus size={16} />
          Новая вакансия
        </Button>
      </div>

      {jobs.length === 0 ? (
        <Card variant="default">
          <Card.Content>
            <p className="text-sm text-muted text-center py-8">Вакансий пока нет.</p>
          </Card.Content>
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {jobs.map((job) => (
            <Card
              key={job.id}
              variant="default"
              className="cursor-pointer hover:shadow-sm transition-shadow"
              onClick={() => router.push(`/jobs/${job.id}`)}
            >
              <Card.Content className="py-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold truncate">{job.title}</span>
                    <span className="text-xs text-muted mt-0.5">
                      {job.grade} · {job.department} · {job.employment_type}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {job.stack?.length > 0 && (
                      <div className="hidden sm:flex items-center gap-1.5">
                        {job.stack.slice(0, 3).map((tag) => (
                          <Chip key={tag} size="sm" variant="secondary">
                            {tag}
                          </Chip>
                        ))}
                        {job.stack.length > 3 && (
                          <span className="text-xs text-muted">+{job.stack.length - 3}</span>
                        )}
                      </div>
                    )}
                    <Chip
                      size="sm"
                      variant="soft"
                      color={STATUS_COLOR[job.status] ?? 'default'}
                    >
                      {STATUS_LABELS[job.status] ?? job.status}
                    </Chip>
                  </div>
                </div>
              </Card.Content>
            </Card>
          ))}
        </div>
      )}
    </main>
  )
}
