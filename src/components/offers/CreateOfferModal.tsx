'use client'

import { useState } from 'react'
import { Modal, Button, Spinner, Checkbox, DatePicker, DateField, Calendar, Label, toast } from '@heroui/react'
import { today, getLocalTimeZone } from '@internationalized/date'
import type { DateValue } from '@internationalized/date'

interface Props {
  candidateId: string
  jobId: string
  isOpen: boolean
  onClose: () => void
  onCreated?: () => void
}

export default function CreateOfferModal({ candidateId, jobId, isOpen, onClose, onCreated }: Props) {
  const [dateValue, setDateValue] = useState<DateValue | null>(null)
  const [ipRequired, setIpRequired] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const startDate = dateValue
    ? `${dateValue.year}-${String(dateValue.month).padStart(2, '0')}-${String(dateValue.day).padStart(2, '0')}`
    : ''

  async function handleSubmit() {
    if (!startDate) {
      setError('Укажите дату выхода')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/offers/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate_id: candidateId, job_id: jobId, start_date: startDate, ip_required: ipRequired }),
      })
      const json = await res.json() as { data: { id: string; token: string } | null; error: string | null }
      if (!res.ok || json.error) {
        setError(json.error ?? 'Не удалось создать оффер')
        setLoading(false)
        return
      }
      toast('Оффер отправлен', { description: 'Кандидат получил письмо с оффером', variant: 'success' })
      onCreated?.()
      onClose()
    } catch {
      setError('Ошибка соединения')
      setLoading(false)
    }
  }

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container>
        <Modal.Dialog className="sm:max-w-[420px]">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>Отправить оффер</Modal.Heading>
          </Modal.Header>

          <Modal.Body className="flex flex-col gap-5">
            <DatePicker
              value={dateValue}
              onChange={setDateValue}
              minValue={today(getLocalTimeZone())}
            >
              <Label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                Дата выхода
              </Label>
              <DateField.Group fullWidth>
                <DateField.Input>
                  {(segment) => <DateField.Segment segment={segment} />}
                </DateField.Input>
                <DateField.Suffix>
                  <DatePicker.Trigger>
                    <DatePicker.TriggerIndicator />
                  </DatePicker.Trigger>
                </DateField.Suffix>
              </DateField.Group>
              <DatePicker.Popover>
                <Calendar aria-label="Дата выхода">
                  <Calendar.Header>
                    <Calendar.YearPickerTrigger>
                      <Calendar.YearPickerTriggerHeading />
                      <Calendar.YearPickerTriggerIndicator />
                    </Calendar.YearPickerTrigger>
                    <Calendar.NavButton slot="previous" />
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
                  <Calendar.YearPickerGrid>
                    <Calendar.YearPickerGridBody>
                      {({ year }) => <Calendar.YearPickerCell year={year} />}
                    </Calendar.YearPickerGridBody>
                  </Calendar.YearPickerGrid>
                </Calendar>
              </DatePicker.Popover>
            </DatePicker>

            <Checkbox.Root
              isSelected={ipRequired}
              onChange={setIpRequired}
            >
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Content>
                Оформление как ИП
              </Checkbox.Content>
            </Checkbox.Root>

            {error && <p className="text-sm text-red-500">{error}</p>}
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" slot="close" isDisabled={loading}>
              Отмена
            </Button>
            <Button variant="primary" onPress={handleSubmit} isDisabled={loading || !startDate}>
              {loading && <Spinner size="sm" />}
              {loading ? 'Отправляем...' : 'Отправить оффер'}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
