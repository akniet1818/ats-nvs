'use client'

import { useState } from 'react'
import { Button } from '@heroui/react'
import { Copy, Check } from 'lucide-react'
import type { Job, GeneratedJobContent } from '@/types/job'

interface Props {
  job: Job
  applyUrl: string
  lang: 'ru' | 'en'
}

function buildCopyText(job: Job, applyUrl: string, lang: 'ru' | 'en'): string {
  const content = (job.generated_content as GeneratedJobContent)[lang]
  const isRu = lang === 'ru'

  const lines: string[] = [
    `${job.title} (${job.grade}) — NVS`,
    '',
    content.description,
    '',
  ]

  if (content.requirements.length > 0) {
    lines.push(isRu ? 'Требования:' : 'Requirements:')
    content.requirements.forEach((r) => lines.push(`— ${r}`))
    lines.push('')
  }

  if (content.responsibilities.length > 0) {
    lines.push(isRu ? 'Обязанности:' : 'Responsibilities:')
    content.responsibilities.forEach((r) => lines.push(`— ${r}`))
    lines.push('')
  }

  if (content.nice_to_have.length > 0) {
    lines.push(isRu ? 'Будет плюсом:' : 'Nice to have:')
    content.nice_to_have.forEach((r) => lines.push(`— ${r}`))
    lines.push('')
  }

  if (job.stack.length > 0) {
    lines.push(isRu ? `Стек: ${job.stack.join(', ')}` : `Stack: ${job.stack.join(', ')}`)
    lines.push('')
  }

  lines.push(isRu ? `👉 Откликнуться: ${applyUrl}` : `👉 Apply: ${applyUrl}`)

  return lines.join('\n')
}

export default function CopyJobButton({ job, applyUrl, lang }: Props) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(buildCopyText(job, applyUrl, lang))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button variant="outline" onPress={handleCopy} size="sm">
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied
        ? lang === 'ru' ? 'Скопировано!' : 'Copied!'
        : lang === 'ru' ? 'Скопировать RU' : 'Copy EN'}
    </Button>
  )
}
