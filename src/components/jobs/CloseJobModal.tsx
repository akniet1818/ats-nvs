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

export default function CloseJobModal({ jobId, jobTitle, isOpen, onClose }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  async function handleClose() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/jobs/${jobId}/close`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? 'Ошибка при закрытии вакансии')
        setLoading(false)
        return
      }
      router.refresh()
      onClose()
    } catch {
      setError('Не удалось закрыть вакансию')
      setLoading(false)
    }
  }

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container>
        <Modal.Dialog className="sm:max-w-[440px]">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Закрыть вакансию?</Modal.Heading>
          </Modal.Header>

          <Modal.Body>
            <p className="text-sm text-muted mb-3">{jobTitle}</p>

            <div className="flex flex-col gap-2 rounded-xl bg-warning-soft p-4">
              <p className="text-xs font-semibold text-warning-soft-foreground uppercase tracking-wide">
                Что произойдёт
              </p>
              <ul className="flex flex-col gap-1.5">
                {[
                  'Вакансия снимается с публикации на сайте NVS',
                  'Сообщение в Telegram будет отмечено как закрытое',
                  'В Slack отправится уведомление о закрытии',
                  'Новые отклики приниматься не будут',
                  'Вакансию можно будет открыть снова в любой момент',
                ].map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm text-warning-soft-foreground">
                    <span className="shrink-0 mt-0.5">—</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {error && <p className="text-sm text-danger mt-2">{error}</p>}
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" slot="close" isDisabled={loading}>
              Отмена
            </Button>
            <Button variant="primary" onPress={handleClose} isDisabled={loading}>
              {loading && <Spinner size="sm" />}
              {loading ? 'Закрываем...' : 'Закрыть вакансию'}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
