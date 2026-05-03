'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button, Spinner, TextField, Label, Input, FieldError } from '@heroui/react'

interface Props {
  jobId: string
  jobTitle: string
}

export default function ApplyForm({ jobId, jobTitle }: Props) {
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const formData = new FormData(e.currentTarget)
    formData.set('job_id', jobId)

    try {
      const res = await fetch('/api/candidates/apply', { method: 'POST', body: formData })
      const json = (await res.json()) as { data: { id: string } | null; error: string | null }
      if (json.error) setError(json.error)
      else setSubmitted(true)
    } catch {
      setError('Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Button variant="primary" onPress={() => setOpen(true)}>
        Откликнуться
      </Button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { if (!submitting) setOpen(false) }}
            />

            <motion.div
              className="fixed bottom-0 left-0 right-0 bg-background rounded-t-2xl z-50 shadow-2xl max-h-[90vh] overflow-y-auto"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 bg-gray-200 rounded-full" />
              </div>

              <div className="px-6 pb-10 pt-4">
                <h2 className="text-lg font-semibold mb-0.5">Откликнуться</h2>
                <p className="text-sm text-muted mb-6">{jobTitle}</p>

                {submitted ? (
                  <div className="flex flex-col items-center gap-3 py-10 text-center">
                    <div className="w-12 h-12 rounded-full bg-success-soft flex items-center justify-center text-success-soft-foreground text-xl font-bold">
                      ✓
                    </div>
                    <p className="font-semibold text-foreground">Заявка принята!</p>
                    <p className="text-sm text-muted max-w-xs">
                      Мы свяжемся с тобой в течение 2–3 рабочих дней.
                    </p>
                    <Button variant="ghost" size="sm" onPress={() => setOpen(false)} className="mt-2">
                      Закрыть
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <TextField name="full_name" isRequired isDisabled={submitting} className="w-full">
                      <Label>Имя и фамилия</Label>
                      <Input placeholder="Алексей Иванов" />
                      <FieldError />
                    </TextField>

                    <TextField name="email" type="email" isRequired isDisabled={submitting} className="w-full">
                      <Label>Email</Label>
                      <Input placeholder="you@example.com" />
                      <FieldError />
                    </TextField>

                    <TextField name="telegram" isRequired isDisabled={submitting} className="w-full">
                      <Label>Telegram</Label>
                      <Input placeholder="@username" />
                      <FieldError />
                    </TextField>

                    <TextField name="linkedin_url" type="url" isDisabled={submitting} className="w-full">
                      <Label>
                        LinkedIn{' '}
                        <span className="text-muted font-normal">(необязательно)</span>
                      </Label>
                      <Input placeholder="https://linkedin.com/in/yourname" />
                    </TextField>

                    {/* File upload */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-foreground">
                        Резюме (PDF, до 5 МБ) *
                      </span>
                      <label className="flex items-center gap-3 cursor-pointer rounded-xl border border-dashed border-gray-200 bg-surface px-4 py-3 hover:border-gray-400 transition-colors">
                        <svg className="w-5 h-5 text-muted shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span className="text-sm text-muted truncate">
                          {fileName ?? 'Выберите PDF файл'}
                        </span>
                        <input
                          name="cv"
                          type="file"
                          accept=".pdf,application/pdf"
                          required
                          disabled={submitting}
                          className="hidden"
                          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
                        />
                      </label>
                    </div>

                    {error && (
                      <div className="rounded-xl bg-danger-soft px-4 py-3">
                        <p className="text-sm text-danger">{error}</p>
                      </div>
                    )}

                    <Button
                      type="submit"
                      variant="primary"
                      isDisabled={submitting}
                      className="w-full mt-1"
                    >
                      {submitting && <Spinner size="sm" />}
                      {submitting ? 'Отправляем...' : 'Отправить заявку'}
                    </Button>
                  </form>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
