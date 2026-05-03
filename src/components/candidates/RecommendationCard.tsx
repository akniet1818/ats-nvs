'use client'

import { useState } from 'react'
import { Card, Button, Spinner } from '@heroui/react'

interface Props {
  recommendation: 'invite' | 'reserve' | 'reject'
  reason: string
  candidateId: string
  telegram?: string | null
}

const CONFIG = {
  invite: {
    icon: '✅',
    title: 'Рекомендуем пригласить',
    borderColor: 'border-green-300',
    bgColor: 'bg-green-50',
    titleColor: 'text-green-800',
  },
  reserve: {
    icon: '📌',
    title: 'Сохранить как резерв',
    borderColor: 'border-yellow-300',
    bgColor: 'bg-yellow-50',
    titleColor: 'text-yellow-800',
  },
  reject: {
    icon: '❌',
    title: 'Не подходит',
    borderColor: 'border-red-300',
    bgColor: 'bg-red-50',
    titleColor: 'text-red-800',
  },
}

export default function RecommendationCard({ recommendation, reason, candidateId, telegram }: Props) {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const cfg = CONFIG[recommendation]

  async function updateStatus(status: string) {
    setLoading(true)
    try {
      await fetch(`/api/candidates/${candidateId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      setDone(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`rounded-xl border ${cfg.borderColor} ${cfg.bgColor} p-4 flex flex-col gap-3`}>
      <div>
        <p className={`font-semibold text-sm ${cfg.titleColor}`}>
          {cfg.icon} {cfg.title}
        </p>
        <p className="text-sm text-gray-600 mt-1 leading-relaxed">{reason}</p>
      </div>

      {done ? (
        <p className="text-xs text-gray-500">Готово</p>
      ) : (
        <div className="flex gap-2 flex-wrap">
          {recommendation === 'invite' && (
            <>
              <Button variant="primary" size="sm" isDisabled={loading} onPress={() => updateStatus('interview')}>
                {loading && <Spinner size="sm" />}
                Пригласить на интервью
              </Button>
              {telegram && (
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => window.open(`https://t.me/${telegram.replace('@', '')}`, '_blank')}
                >
                  Написать в Telegram
                </Button>
              )}
            </>
          )}

          {recommendation === 'reserve' && (
            <Button variant="outline" size="sm" isDisabled={loading} onPress={() => updateStatus('reserve')}>
              {loading && <Spinner size="sm" />}
              Добавить в резерв
            </Button>
          )}

          {recommendation === 'reject' && (
            <Button variant="danger-soft" size="sm" isDisabled={loading} onPress={() => updateStatus('rejected')}>
              {loading && <Spinner size="sm" />}
              Отклонить
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
