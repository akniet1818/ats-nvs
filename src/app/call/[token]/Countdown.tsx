'use client'

import { useEffect, useState } from 'react'

interface Props {
  scheduledAt: string
  onReady: () => void
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export default function Countdown({ scheduledAt, onReady }: Props) {
  const [timeLeft, setTimeLeft] = useState(() => {
    const diff = new Date(scheduledAt).getTime() - Date.now() - 5 * 60 * 1000
    return Math.max(0, Math.floor(diff / 1000))
  })

  useEffect(() => {
    if (timeLeft === 0) {
      onReady()
      return
    }
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1
        if (next <= 0) {
          clearInterval(interval)
          onReady()
          return 0
        }
        return next
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [timeLeft, onReady])

  const hours = Math.floor(timeLeft / 3600)
  const minutes = Math.floor((timeLeft % 3600) / 60)
  const seconds = timeLeft % 60

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-gray-400 text-sm uppercase tracking-widest">Звонок начнётся через</p>
      <div className="flex items-center gap-3">
        {hours > 0 && (
          <>
            <TimeBlock value={hours} label="ч" />
            <span className="text-4xl text-gray-600 font-light">:</span>
          </>
        )}
        <TimeBlock value={minutes} label="мин" />
        <span className="text-4xl text-gray-600 font-light">:</span>
        <TimeBlock value={seconds} label="сек" />
      </div>
      <p className="text-gray-500 text-sm">Страница обновится автоматически</p>
    </div>
  )
}

function TimeBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-6xl font-bold text-white tabular-nums">{pad(value)}</span>
      <span className="text-xs text-gray-500 uppercase tracking-wide">{label}</span>
    </div>
  )
}
