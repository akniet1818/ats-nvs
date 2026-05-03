'use client'

import { useState } from 'react'
import { Button, Spinner, Tabs, TextField, Label, TextArea } from '@heroui/react'
import { Copy, Check } from 'lucide-react'
import IconRussia from '@/components/icons/IconRussia'
import IconUnitedStates from '@/components/icons/IconUnitedStates'
import { useRouter } from 'next/navigation'
import type { JobFormInput, GeneratedJobContent } from '@/types/job'

interface JobPreviewProps {
  content: GeneratedJobContent
  formData: JobFormInput
  rawPrompt: string
  onBack: () => void
}

function arrToText(arr: string[]): string {
  return arr.join('\n')
}

function textToArr(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
}

type LangFields = {
  description: string
  requirements: string
  responsibilities: string
  nice_to_have: string
}

export default function JobPreview({ content, formData, rawPrompt, onBack }: JobPreviewProps) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeLang, setActiveLang] = useState<'ru' | 'en'>('ru')
  const [copied, setCopied] = useState(false)

  function buildCopyText(lang: 'ru' | 'en'): string {
    const values = lang === 'ru' ? ru : en
    const isRu = lang === 'ru'
    const lines: string[] = [
      `${formData.title} (${formData.grade}) — NVS`,
      '',
      values.description,
      '',
    ]
    if (values.requirements) {
      lines.push(isRu ? 'Требования:' : 'Requirements:')
      textToArr(values.requirements).forEach((r) => lines.push(`— ${r}`))
      lines.push('')
    }
    if (values.responsibilities) {
      lines.push(isRu ? 'Обязанности:' : 'Responsibilities:')
      textToArr(values.responsibilities).forEach((r) => lines.push(`— ${r}`))
      lines.push('')
    }
    if (values.nice_to_have) {
      lines.push(isRu ? 'Будет плюсом:' : 'Nice to have:')
      textToArr(values.nice_to_have).forEach((r) => lines.push(`— ${r}`))
    }
    return lines.join('\n')
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(buildCopyText(activeLang))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const [ru, setRu] = useState<LangFields>({
    description: content.ru.description,
    requirements: arrToText(content.ru.requirements),
    responsibilities: arrToText(content.ru.responsibilities),
    nice_to_have: arrToText(content.ru.nice_to_have),
  })

  const [en, setEn] = useState<LangFields>({
    description: content.en.description,
    requirements: arrToText(content.en.requirements),
    responsibilities: arrToText(content.en.responsibilities),
    nice_to_have: arrToText(content.en.nice_to_have),
  })

  function buildContent(): GeneratedJobContent {
    return {
      ru: {
        description: ru.description,
        requirements: textToArr(ru.requirements),
        responsibilities: textToArr(ru.responsibilities),
        nice_to_have: textToArr(ru.nice_to_have),
      },
      en: {
        description: en.description,
        requirements: textToArr(en.requirements),
        responsibilities: textToArr(en.responsibilities),
        nice_to_have: textToArr(en.nice_to_have),
      },
    }
  }

  async function handleSave() {
    setError(null)
    setSaving(true)

    try {
      const res = await fetch('/api/jobs/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          generated_content: buildContent(),
          raw_prompt_used: rawPrompt,
        }),
      })

      const json = await res.json()

      if (json.error) {
        setError(json.error)
        return
      }

      router.push(`/jobs/${json.data.id}`)
    } catch {
      setError('Не удалось сохранить вакансию. Попробуйте ещё раз.')
    } finally {
      setSaving(false)
    }
  }

  function FieldGroup({
    values,
    setValues,
    hintLang,
  }: {
    values: LangFields
    setValues: (v: LangFields) => void
    hintLang: 'ru' | 'en'
  }) {
    const isRu = hintLang === 'ru'
    const hint = isRu ? 'Каждый пункт с новой строки' : 'One item per line'

    return (
      <div className="flex flex-col gap-4 pt-4">
        <TextField
          value={values.description}
          onChange={(v) => setValues({ ...values, description: v })}
          isDisabled={saving}
        >
          <Label>{isRu ? 'Описание' : 'Description'}</Label>
          <TextArea rows={4} />
        </TextField>

        <TextField
          value={values.requirements}
          onChange={(v) => setValues({ ...values, requirements: v })}
          isDisabled={saving}
        >
          <Label>{isRu ? 'Требования' : 'Requirements'}</Label>
          <TextArea rows={6} />
          <p className="text-xs text-gray-400 mt-1">{hint}</p>
        </TextField>

        <TextField
          value={values.responsibilities}
          onChange={(v) => setValues({ ...values, responsibilities: v })}
          isDisabled={saving}
        >
          <Label>{isRu ? 'Обязанности' : 'Responsibilities'}</Label>
          <TextArea rows={6} />
          <p className="text-xs text-gray-400 mt-1">{hint}</p>
        </TextField>

        <TextField
          value={values.nice_to_have}
          onChange={(v) => setValues({ ...values, nice_to_have: v })}
          isDisabled={saving}
        >
          <Label>{isRu ? 'Будет плюсом' : 'Nice to have'}</Label>
          <TextArea rows={4} />
          <p className="text-xs text-gray-400 mt-1">{hint}</p>
        </TextField>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">{formData.title}</h2>
        <p className="text-sm text-gray-500">
          {formData.grade} · {formData.department} · {formData.employment_type}
        </p>
      </div>

      <Tabs
        defaultSelectedKey="ru"
        onSelectionChange={(key) => setActiveLang(key as 'ru' | 'en')}
      >
        <Tabs.ListContainer>
          <div className="flex items-center justify-between w-full">
            <Tabs.List aria-label="Язык">
              <Tabs.Tab id="ru"><IconRussia size="18px" className="mr-1.5" />RU<Tabs.Indicator /></Tabs.Tab>
              <Tabs.Tab id="en"><IconUnitedStates size="18px" className="mr-1.5" />EN<Tabs.Indicator /></Tabs.Tab>
            </Tabs.List>
            <Button variant="outline" size="sm" onPress={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied
                ? activeLang === 'ru' ? 'Скопировано!' : 'Copied!'
                : activeLang === 'ru' ? 'Скопировать RU' : 'Copy EN'}
            </Button>
          </div>
        </Tabs.ListContainer>
        <Tabs.Panel id="ru">
          <FieldGroup values={ru} setValues={setRu} hintLang="ru" />
        </Tabs.Panel>
        <Tabs.Panel id="en">
          <FieldGroup values={en} setValues={setEn} hintLang="en" />
        </Tabs.Panel>
      </Tabs>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3 justify-between pt-2 border-t border-gray-100">
        <Button
          variant="outline"
          onPress={onBack}
          isDisabled={saving}
        >
          ← Назад
        </Button>
        <Button
          variant="primary"
          onPress={handleSave}
          isDisabled={saving}
        >
          {saving && <Spinner size="sm" />}
          {saving ? 'Сохраняем...' : 'Сохранить как черновик'}
        </Button>
      </div>
    </div>
  )
}
