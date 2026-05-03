'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Chip, Button } from '@heroui/react'
import type { CandidateStatus } from '@/types/candidate'

const CALENDLY_LINK = process.env.NEXT_PUBLIC_CALENDLY_LINK ?? ''

const STATUS_COLOR: Record<string, 'default' | 'warning' | 'success' | 'danger' | 'accent'> = {
  new: 'default',
  screening: 'warning',
  invited: 'accent',
  interview: 'accent',
  test: 'accent',
  offer: 'success',
  hired: 'success',
  rejected: 'danger',
  reserve: 'warning',
}

const STATUS_LABELS: Record<string, string> = {
  new: 'Новый',
  screening: 'Скрининг',
  invited: 'Приглашён',
  interview: 'Интервью',
  test: 'Тест',
  offer: 'Оффер',
  hired: 'Принят',
  rejected: 'Отклонён',
  reserve: 'Резерв',
}

interface Props {
  candidateId: string
  fullName: string
  status: CandidateStatus
  email: string
  telegram?: string | null
  linkedinUrl?: string | null
  appliedAt: string
}

function openCalendly(fullName: string, email: string) {
  if (!CALENDLY_LINK) return
  const url = new URL(CALENDLY_LINK)
  url.searchParams.set('name', fullName)
  url.searchParams.set('email', email)
  window.open(url.toString(), '_blank', 'noopener,noreferrer')
}

export default function CandidateHeader({
  candidateId,
  fullName,
  status,
  email,
  telegram,
  linkedinUrl,
  appliedAt,
}: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)

  const initials = fullName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('')

  async function patchStatus(newStatus: CandidateStatus) {
    setLoading(newStatus)
    await fetch(`/api/candidates/${candidateId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    setLoading(null)
    router.refresh()
  }

  async function handleInvite() {
    setLoading('invited')
    await fetch(`/api/candidates/${candidateId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'invited' }),
    })
    setLoading(null)
    openCalendly(fullName, email)
    router.refresh()
  }

  const isLoading = loading !== null

  return (
    <Card variant="default" className="mb-6">
      <Card.Content className="py-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="w-14 h-14 rounded-full bg-surface-secondary flex items-center justify-center text-lg font-bold text-muted shrink-0">
              {initials}
            </div>

            {/* Info */}
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <h1 className="text-xl font-bold leading-tight">{fullName}</h1>
                <Chip size="sm" variant="soft" color={STATUS_COLOR[status] ?? 'default'}>
                  {STATUS_LABELS[status] ?? status}
                </Chip>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                <a href={`mailto:${email}`} className="hover:text-gray-800 transition-colors">
                  {email}
                </a>
                {telegram && (
                  <a
                    href={`https://t.me/${telegram.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-gray-800 transition-colors"
                  >
                    {telegram}
                  </a>
                )}
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-gray-800 transition-colors"
                  >
                    LinkedIn ↗
                  </a>
                )}
                <span className="text-gray-400">
                  Подал {new Date(appliedAt).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>

              {/* Contact shortcuts */}
              {telegram && (
                <div className="mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onPress={() => window.open(`https://t.me/${telegram.replace('@', '')}`, '_blank', 'noopener,noreferrer')}
                  >
                    Написать в Telegram
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Action buttons — context-based */}
          <div className="shrink-0 flex flex-col items-end gap-2">
            {(status === 'new' || status === 'screening') && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onPress={handleInvite}
                  isDisabled={isLoading}
                >
                  {loading === 'invited' ? 'Приглашаем...' : '✓ Пригласить на велком-кол'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => patchStatus('reserve')}
                  isDisabled={isLoading}
                >
                  {loading === 'reserve' ? '...' : '⟳ Возможно'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => patchStatus('rejected')}
                  isDisabled={isLoading}
                  className="text-red-600 border-red-200 hover:bg-red-50"
                >
                  {loading === 'rejected' ? '...' : '✗ Отклонить'}
                </Button>
              </>
            )}

            {status === 'invited' && (
              <>
                <Chip size="sm" variant="soft" color="default">
                  Ожидаем ответа на Calendly
                </Chip>
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => patchStatus('rejected')}
                  isDisabled={isLoading}
                  className="text-red-600 border-red-200 hover:bg-red-50"
                >
                  {loading === 'rejected' ? '...' : '✗ Отклонить'}
                </Button>
              </>
            )}
          </div>
        </div>
      </Card.Content>
    </Card>
  )
}
