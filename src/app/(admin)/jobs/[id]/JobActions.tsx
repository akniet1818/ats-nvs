'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Button, Spinner } from '@heroui/react'
import CloseJobModal from '@/components/jobs/CloseJobModal'
import DeleteJobModal from '@/components/jobs/DeleteJobModal'
import type { Job } from '@/types/job'

interface Props {
  job: Job
}

export default function JobActions({ job }: Props) {
  const [closeOpen, setCloseOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [reopening, setReopening] = useState(false)
  const router = useRouter()

  async function handleReopen() {
    setReopening(true)
    try {
      await fetch(`/api/jobs/${job.id}/reopen`, { method: 'POST' })
      router.refresh()
    } finally {
      setReopening(false)
    }
  }

  return (
    <>
      <Card variant="default" className="mt-6">
        <Card.Header>
          <div className="flex flex-col gap-0.5">
            <Card.Title className="text-sm">Управление вакансией</Card.Title>
            <Card.Description>Действия влияют на публикацию и данные вакансии</Card.Description>
          </div>
        </Card.Header>

        <Card.Content className="flex flex-col gap-3">
          {job.status === 'active' && (
            <Card variant="secondary">
              <Card.Header>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5">
                    <Card.Title className="text-sm">Закрыть вакансию</Card.Title>
                    <Card.Description>Снимет с публикации и уведомит Telegram и Slack</Card.Description>
                  </div>
                  <Button variant="outline" size="sm" onPress={() => setCloseOpen(true)}>
                    Закрыть
                  </Button>
                </div>
              </Card.Header>
            </Card>
          )}

          {job.status === 'closed' && (
            <Card variant="secondary">
              <Card.Header>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5">
                    <Card.Title className="text-sm">Открыть снова</Card.Title>
                    <Card.Description>Вернёт вакансию в статус «Активна» и опубликует на сайте</Card.Description>
                  </div>
                  <Button variant="outline" size="sm" onPress={handleReopen} isDisabled={reopening}>
                    {reopening && <Spinner size="sm" />}
                    {reopening ? 'Открываем...' : 'Открыть снова'}
                  </Button>
                </div>
              </Card.Header>
            </Card>
          )}

          {job.status !== 'deleted' && (
            <Card variant="secondary">
              <Card.Header>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5">
                    <Card.Title className="text-sm text-danger">Удалить вакансию</Card.Title>
                    <Card.Description>Безвозвратно удалит вакансию, кандидатов и все данные</Card.Description>
                  </div>
                  <Button variant="danger-soft" size="sm" onPress={() => setDeleteOpen(true)}>
                    Удалить
                  </Button>
                </div>
              </Card.Header>
            </Card>
          )}
        </Card.Content>
      </Card>

      <CloseJobModal
        jobId={job.id}
        jobTitle={job.title}
        isOpen={closeOpen}
        onClose={() => setCloseOpen(false)}
      />
      <DeleteJobModal
        jobId={job.id}
        jobTitle={job.title}
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
      />
    </>
  )
}
