import { callAI } from '@/lib/openrouter'
import type { WelcomeCallInterview } from '@/types/welcome-call'

interface Candidate {
  full_name: string
  email: string
  match_score: number | null
  cv_text: string | null
}

interface Job {
  title: string
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Almaty',
  })
}

async function buildAIBrief(candidate: Candidate, job: Job): Promise<string> {
  if (!candidate.cv_text) return '• CV не предоставлено'
  try {
    const raw = await callAI(
      'You write concise pre-interview briefs for HR. Be direct and specific. No fluff.',
      `Summarize this CV in exactly 3 bullet points for a quick pre-interview brief on the ${job.title} role.
Focus on: relevant experience, stack match, one standout thing.
One short sentence per bullet. Start each with "•".
CV: ${candidate.cv_text.slice(0, 4000)}`
    )
    return raw.trim()
  } catch {
    return '• Не удалось сгенерировать краткое резюме'
  }
}

async function postSlackMessage(slackId: string, blocks: unknown[]): Promise<void> {
  const token = process.env.SLACK_BOT_TOKEN
  if (!token) {
    console.warn('[notify-interviewer] SLACK_BOT_TOKEN not set')
    return
  }

  const res = await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ channel: slackId, blocks }),
  })

  const data = await res.json() as { ok: boolean; error?: string }
  if (!data.ok) {
    console.error('[notify-interviewer] Slack error:', data.error)
  }
}

export async function notifyInterviewer(
  interview: WelcomeCallInterview,
  candidate: Candidate,
  job: Job
): Promise<void> {
  if (!interview.interviewer_slack_id) {
    console.warn('[notify-interviewer] No interviewer_slack_id set for interview', interview.id)
    return
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const nvsLink = `${appUrl}/call/${interview.join_token_interviewer}`
  const scheduledStr = interview.scheduled_at ? formatDateTime(interview.scheduled_at) : '—'
  const duration = interview.duration_minutes ?? 20
  const scoreText = candidate.match_score !== null ? `${candidate.match_score}/100` : '—'

  const aiBrief = await buildAIBrief(candidate, job)

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `📅 Велком-кол — ${candidate.full_name} → ${job.title}`,
        emoji: true,
      },
    },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Дата:*\n${scheduledStr}` },
        { type: 'mrkdwn', text: `*Длительность:*\n${duration} мин` },
        { type: 'mrkdwn', text: `*Кандидат:*\n${candidate.full_name}` },
        { type: 'mrkdwn', text: `*Совпадение:*\n${scoreText}` },
      ],
    },
    { type: 'divider' },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Краткое резюме кандидата:*\n${aiBrief}`,
      },
    },
    { type: 'divider' },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: '🎥 Войти через NVS', emoji: true },
          style: 'primary',
          url: nvsLink,
        },
        ...(interview.meeting_url
          ? [{
              type: 'button',
              text: { type: 'plain_text', text: 'Google Meet', emoji: true },
              url: interview.meeting_url,
            }]
          : []),
      ],
    },
  ]

  await postSlackMessage(interview.interviewer_slack_id, blocks)
}
