'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button, Modal, Spinner } from '@heroui/react'

interface Props {
  jobId: string
  jobTitle: string
  isOpen: boolean
  onClose: () => void
}

export default function DeleteJobModal({ jobId, jobTitle, isOpen, onClose }: Props) {
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const confirmed = confirm.trim() === jobTitle.trim()

  async function handleDelete() {
    if (!confirmed) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/jobs/${jobId}/delete`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Ошибка при удалении вакансии')
        setLoading(false)
        return
      }
      router.replace('/jobs')
    } catch {
      setError('Не удалось удалить вакансию')
      setLoading(false)
    }
  }

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container>
        <Modal.Dialog className="sm:max-w-[440px]">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading className="text-danger">Удалить вакансию безвозвратно?</Modal.Heading>
          </Modal.Header>

          <Modal.Body>
            <p className="text-sm text-muted mb-3">{jobTitle}</p>
            <div className="flex flex-col gap-2 rounded-xl bg-danger-soft p-4">
              <p className="text-xs font-semibold text-danger uppercase tracking-wide">Это действие необратимо</p>
              <ul className="flex flex-col gap-1.5">
                {[
                  'Вакансия и все связанные данные будут удалены',
                  'Все кандидаты, интервью, тестовые задания — удалятся',
                  'Сообщения в Telegram будут удалены',
                  'В Slack отправится уведомление об удалении',
                  'Восстановление невозможно',
                ].map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm text-danger">
                    <span className="shrink-0 mt-0.5">—</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-1.5 mt-4">
              <label className="text-xs text-muted">
                Введите название вакансии:{' '}
                <span className="font-semibold text-foreground">{jobTitle}</span>
              </label>
              <input
                type="text"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder={jobTitle}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-danger"
              />
            </div>

            {error && <p className="text-sm text-danger mt-2">{error}</p>}
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" slot="close" isDisabled={loading}>
              Отмена
            </Button>
            <Button
              variant="danger"
              onPress={handleDelete}
              isDisabled={!confirmed || loading}
            >
              {loading && <Spinner size="sm" />}
              {loading ? 'Удаляем...' : 'Удалить навсегда'}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
