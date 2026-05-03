'use client'

import { useState } from 'react'
import { Button, Spinner } from '@heroui/react'

interface Props {
  candidateId: string
  onInvited?: () => void
}

export default function InviteButton({ candidateId, onInvited }: Props) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function handleInvite() {
    setStatus('loading')
    setErrorMsg(null)
    try {
      const res = await fetch('/api/candidates/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate_id: candidateId }),
      })
      const json = await res.json() as { data: unknown; error: string | null }
      if (json.error) {
        setErrorMsg(json.error)
        setStatus('error')
      } else {
        setStatus('done')
        onInvited?.()
      }
    } catch {
      setErrorMsg('Не удалось отправить. Попробуйте ещё раз.')
      setStatus('error')
    }
  }

  if (status === 'done') {
    return (
      <Button variant="outline" size="sm" isDisabled className="text-green-600 border-green-200">
        ✓ Приглашение отправлено
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        variant="primary"
        size="sm"
        onPress={handleInvite}
        isDisabled={status === 'loading'}
      >
        {status === 'loading' && <Spinner size="sm" />}
        {status === 'loading' ? 'Отправляем...' : 'Пригласить на велком-кол'}
      </Button>
      {status === 'error' && (
        <p className="text-xs text-red-500">{errorMsg}</p>
      )}
    </div>
  )
}
