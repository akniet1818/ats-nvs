'use client'

import { useState } from 'react'
import { Select, Label, ListBox } from '@heroui/react'
import { VALID_STATUSES } from '@/types/candidate'
import type { CandidateStatus } from '@/types/candidate'

const STATUS_LABELS: Record<CandidateStatus, string> = {
  new: 'Новый',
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

interface Props {
  candidateId: string
  currentStatus: CandidateStatus
}

export default function StatusDropdown({ candidateId, currentStatus }: Props) {
  const [status, setStatus] = useState<CandidateStatus>(currentStatus)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleChange(key: string) {
    const newStatus = key as CandidateStatus
    const prev = status
    setStatus(newStatus)
    setLoading(true)
    setError(null)

    const res = await fetch(`/api/candidates/${candidateId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })

    if (!res.ok) {
      setStatus(prev)
      setError('Не удалось обновить статус')
    }

    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-1">
      <Select
        selectedKey={status}
        onSelectionChange={(key) => handleChange(String(key))}
        isDisabled={loading}
        className="w-44"
      >
        <Label className="text-xs text-gray-400 uppercase tracking-wide font-medium">Статус</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {VALID_STATUSES.map((s) => (
              <ListBox.Item key={s} id={s} textValue={STATUS_LABELS[s]}>
                {STATUS_LABELS[s]}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
