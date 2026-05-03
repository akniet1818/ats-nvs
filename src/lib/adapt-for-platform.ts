import type { Job, GeneratedJobContent, PublishPlatform } from '@/types/job'

function buildLinkedInPost(job: Job, applyUrl: string, lang: 'ru' | 'en'): string {
  const content = job.generated_content[lang]
  const isRu = lang === 'ru'
  const lines: string[] = []

  lines.push(`🚀 ${isRu ? 'Мы ищем' : "We're looking for"} ${job.title} (${job.grade}) ${isRu ? 'в NVS!' : 'to join NVS!'}`)
  lines.push('')
  lines.push(content.description)
  lines.push('')

  if (content.requirements.length > 0) {
    lines.push(isRu ? '✅ Требования:' : '✅ Requirements:')
    content.requirements.slice(0, 5).forEach((r) => lines.push(`• ${r}`))
    lines.push('')
  }

  if (content.responsibilities.length > 0) {
    lines.push(isRu ? '💼 Обязанности:' : '💼 Responsibilities:')
    content.responsibilities.slice(0, 4).forEach((r) => lines.push(`• ${r}`))
    lines.push('')
  }

  lines.push(isRu ? `👉 Откликнуться: ${applyUrl}` : `👉 Apply here: ${applyUrl}`)
  lines.push('')

  const tag = job.title.replace(/[\s/]/g, '')
  lines.push(
    isRu
      ? `#Вакансия #NVS #Астана #${tag} #Hiring`
      : `#Hiring #NVS #Astana #${tag} #Jobs`
  )

  return lines.join('\n')
}

function buildTelegramPost(
  job: Job,
  content: GeneratedJobContent['ru'] | GeneratedJobContent['en'],
  applyUrl: string,
  lang: 'ru' | 'en'
): string {
  const isRu = lang === 'ru'
  const lines: string[] = []

  lines.push(`🚀 <b>${job.title} (${job.grade}) — NVS</b>`)
  lines.push('')
  lines.push(content.description)
  lines.push('')

  if (content.requirements.length > 0) {
    lines.push(isRu ? '<b>Требования:</b>' : '<b>Requirements:</b>')
    content.requirements.slice(0, 6).forEach((r) => lines.push(`• ${r}`))
    lines.push('')
  }

  if (content.responsibilities.length > 0) {
    lines.push(isRu ? '<b>Обязанности:</b>' : '<b>Responsibilities:</b>')
    content.responsibilities.slice(0, 5).forEach((r) => lines.push(`• ${r}`))
    lines.push('')
  }

  if (job.stack?.length > 0) {
    lines.push(`${isRu ? 'Стек' : 'Stack'}: ${job.stack.join(', ')}`)
    lines.push('')
  }

  lines.push(`👉 ${isRu ? 'Откликнуться' : 'Apply'}: ${applyUrl}`)

  const tag = job.title.replace(/[\s/]/g, '')
  lines.push(
    isRu
      ? `\n#Вакансия #NVS #Астана #${tag}`
      : `\n#Hiring #NVS #Astana #${tag}`
  )

  return lines.join('\n')
}

function buildSlackPost(
  job: Job,
  content: GeneratedJobContent['ru'] | GeneratedJobContent['en'],
  applyUrl: string,
  lang: 'ru' | 'en'
): string {
  const isRu = lang === 'ru'
  const summary = content.description.slice(0, 200)
  const ellipsis = content.description.length > 200 ? '...' : ''
  return isRu
    ? `📢 *Новая вакансия: ${job.title} (${job.grade})*\n${summary}${ellipsis}\n👉 ${applyUrl}`
    : `📢 *New opening: ${job.title} (${job.grade})*\n${summary}${ellipsis}\n👉 ${applyUrl}`
}

export function adaptForPlatform(
  job: Job,
  platform: PublishPlatform,
  applyUrl: string,
  lang: 'ru' | 'en' = 'ru'
): string {
  const content = job.generated_content[lang]

  if (platform === 'nvs') return content.description
  if (platform === 'linkedin') return buildLinkedInPost(job, applyUrl, lang)
  if (platform === 'telegram') return buildTelegramPost(job, content, applyUrl, lang)
  if (platform === 'slack') return buildSlackPost(job, content, applyUrl, lang)

  return content.description
}
