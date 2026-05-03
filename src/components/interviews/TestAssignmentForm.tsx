'use client'

import { useState } from 'react'
import {
  Button, Spinner,
  TextField, Label, Input, TextArea, Description,
  RadioGroup, Radio, Calendar, Popover,
} from '@heroui/react'
import { CalendarDays } from 'lucide-react'
import { today, getLocalTimeZone } from '@internationalized/date'
import type { DateValue } from '@internationalized/date'
import type { SentVia } from '@/types/interview'

interface Props {
  candidateId: string
  jobId: string
  onSent: () => void
}

export default function TestAssignmentForm({ candidateId, jobId, onSent }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState<DateValue | null>(null)
  const [sentVia, setSentVia] = useState<SentVia>('both')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit() {
    if (!title.trim() || !description.trim() || !deadline) return
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/interviews/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate_id: candidateId,
          job_id: jobId,
          title,
          description,
          deadline: deadline.toString(),
          sent_via: sentVia,
        }),
      })
      const json = await res.json()
      if (json.error) setError(json.error)
      else { setSuccess(true); onSent() }
    } catch {
      setError('Не удалось отправить задание. Попробуйте ещё раз.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex items-center gap-2 py-3 px-4 rounded-xl bg-green-50 text-green-700 text-sm">
        ✓ Тестовое задание отправлено
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Title */}
      <TextField value={title} onChange={setTitle} isDisabled={loading} isRequired className="w-full">
        <Label>Название задания</Label>
        <Input placeholder="Например: Landing page на React" />
      </TextField>

      {/* Deadline — placed before textarea so calendar has space below */}
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-gray-700">Дедлайн</span>
        <Popover>
          <Popover.Trigger>
            <button
              type="button"
              className="flex items-center gap-2 w-max px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm hover:border-gray-300 transition-colors"
            >
              <CalendarDays size={14} className="text-gray-400 shrink-0" />
              <span className={deadline ? 'text-gray-800' : 'text-gray-400'}>
                {deadline
                  ? deadline.toDate(getLocalTimeZone()).toLocaleDateString('ru', {
                      day: 'numeric', month: 'long', year: 'numeric',
                    })
                  : 'Выберите дату'}
              </span>
            </button>
          </Popover.Trigger>
          <Popover.Content placement="bottom start" className="p-2 bg-white rounded-2xl shadow-lg border border-gray-100 z-50">
            <Calendar
              aria-label="Дедлайн задания"
              value={deadline}
              onChange={setDeadline}
              minValue={today(getLocalTimeZone())}
              isDisabled={loading}
            >
              <Calendar.Header>
                <Calendar.NavButton slot="previous" />
                <Calendar.Heading />
                <Calendar.NavButton slot="next" />
              </Calendar.Header>
              <Calendar.Grid>
                <Calendar.GridHeader>
                  {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
                </Calendar.GridHeader>
                <Calendar.GridBody>
                  {(date) => <Calendar.Cell date={date} />}
                </Calendar.GridBody>
              </Calendar.Grid>
            </Calendar>
          </Popover.Content>
        </Popover>
      </div>

      {/* Description */}
      <TextField value={description} onChange={setDescription} isDisabled={loading} isRequired className="w-full">
        <Label>Описание задания</Label>
        <TextArea placeholder="Опишите задание подробно..." rows={4} />
        <Description>Поддерживается markdown-форматирование</Description>
      </TextField>

      {/* Send via */}
      <RadioGroup
        value={sentVia}
        onChange={(v) => setSentVia(v as SentVia)}
        orientation="horizontal"
        isDisabled={loading}
      >
        <Label>Отправить через</Label>
        {([
          { value: 'telegram', label: 'Telegram' },
          { value: 'email', label: 'Email' },
          { value: 'both', label: 'Оба' },
        ] as { value: SentVia; label: string }[]).map(({ value, label }) => (
          <Radio key={value} value={value}>
            <Radio.Control><Radio.Indicator /></Radio.Control>
            <Radio.Content><Label>{label}</Label></Radio.Content>
          </Radio>
        ))}
      </RadioGroup>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      <div className="flex justify-end pt-2 border-t border-gray-100">
        <Button
          variant="primary"
          onPress={handleSubmit}
          isDisabled={!title.trim() || !description.trim() || !deadline || loading}
        >
          {loading && <Spinner size="sm" />}
          {loading ? 'Отправляем...' : 'Отправить задание'}
        </Button>
      </div>
    </div>
  )
}
