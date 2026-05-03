'use client'

import { useState } from 'react'
import { Button, Spinner } from '@heroui/react'
import type { OfferWithDetails } from '@/types/offer'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

interface Props {
  offer: OfferWithDetails
}

export default function OfferResponse({ offer }: Props) {
  const [step, setStep] = useState<'view' | 'confirm-accept' | 'confirm-reject'>('view')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState<'accepted' | 'rejected' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const formattedDate = format(new Date(offer.start_date), 'd MMMM yyyy', { locale: ru })
  const firstName = offer.candidate.full_name.split(' ')[0]

  async function respond(decision: 'accepted' | 'rejected') {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/offers/${offer.token}/respond`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      })
      const json = await res.json() as { data: { status: string } | null; error: string | null }
      if (!res.ok || json.error) {
        setError(json.error ?? 'Не удалось обработать ответ')
        setLoading(false)
        return
      }
      setDone(decision)
    } catch {
      setError('Ошибка соединения')
      setLoading(false)
    }
  }

  if (done === 'accepted') {
    return (
      <div className="text-center">
        <div className="text-5xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold mb-2">Поздравляем, {firstName}!</h2>
        <p className="text-gray-400 mb-1">Ты принял оффер. Добро пожаловать в команду NVS!</p>
        <p className="text-gray-400">Ждём тебя <strong className="text-white">{formattedDate}</strong>.</p>
      </div>
    )
  }

  if (done === 'rejected') {
    return (
      <div className="text-center">
        <div className="text-5xl mb-4">😔</div>
        <h2 className="text-2xl font-bold mb-2">Жаль, {firstName}</h2>
        <p className="text-gray-400">Ты отклонил оффер. Если передумаешь — напиши нам.</p>
      </div>
    )
  }

  if (step === 'confirm-accept') {
    return (
      <div className="text-center">
        <h2 className="text-xl font-bold mb-3">Принять оффер?</h2>
        <p className="text-gray-400 mb-6">
          Ты принимаешь позицию <strong className="text-white">{offer.job.title}</strong>{' '}
          с датой выхода <strong className="text-white">{formattedDate}</strong>.
        </p>
        {error && <p className="text-sm text-red-400 mb-4">{error}</p>}
        <div className="flex justify-center gap-3">
          <Button variant="secondary" onPress={() => setStep('view')} isDisabled={loading}>
            Назад
          </Button>
          <Button variant="primary" onPress={() => respond('accepted')} isDisabled={loading}>
            {loading && <Spinner size="sm" />}
            {loading ? 'Сохраняем...' : 'Да, принимаю'}
          </Button>
        </div>
      </div>
    )
  }

  if (step === 'confirm-reject') {
    return (
      <div className="text-center">
        <h2 className="text-xl font-bold mb-3">Отклонить оффер?</h2>
        <p className="text-gray-400 mb-6">Ты уверен, что хочешь отклонить предложение?</p>
        {error && <p className="text-sm text-red-400 mb-4">{error}</p>}
        <div className="flex justify-center gap-3">
          <Button variant="secondary" onPress={() => setStep('view')} isDisabled={loading}>
            Назад
          </Button>
          <Button variant="danger" onPress={() => respond('rejected')} isDisabled={loading}>
            {loading && <Spinner size="sm" />}
            {loading ? 'Сохраняем...' : 'Да, отклоняю'}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-1">
        {firstName}, это твой оффер 🎁
      </h2>
      <p className="text-gray-400 mb-8">Ознакомься с деталями и дай нам знать своё решение.</p>

      <div className="bg-white/5 rounded-xl p-5 mb-8 flex flex-col gap-3 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Позиция</span>
          <span className="font-medium">{offer.job.title} · {offer.job.grade}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Формат</span>
          <span className="font-medium">{offer.job.employment_type}</span>
        </div>
        {offer.ip_required && (
          <div className="flex justify-between">
            <span className="text-gray-400">Оформление</span>
            <span className="font-medium">ИП</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-gray-400">Дата выхода</span>
          <span className="font-medium text-white">{formattedDate}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Button variant="primary" className="w-full" onPress={() => setStep('confirm-accept')}>
          Принять оффер
        </Button>
        <Button variant="secondary" className="w-full" onPress={() => setStep('confirm-reject')}>
          Отклонить
        </Button>
      </div>
    </div>
  )
}
