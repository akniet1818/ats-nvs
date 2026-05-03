import { callAI } from '@/lib/openrouter'
import type { WelcomeCallInterview } from '@/types/welcome-call'

interface Candidate {
  full_name: string
  email: string
  telegram: string | null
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

async function sendEmail(interview: WelcomeCallInterview, candidate: Candidate, job: Job): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey) {
    console.warn('[notify-candidate] RESEND_API_KEY not set')
    return
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const nvsLink = `${appUrl}/call/${interview.join_token_candidate}`
  const meetLink = interview.meeting_url ?? ''
  const interviewerName = interview.interviewer ?? 'команда NVS'
  const interviewerRole = interview.interviewer_role ?? 'HR'
  const scheduledStr = interview.scheduled_at ? formatDateTime(interview.scheduled_at) : '—'
  const duration = interview.duration_minutes ?? 20

  const systemPrompt = `You write warm, personal emails for a startup. Return only the HTML email body — no <html>, <head>, or <body> tags. Use simple inline styles. Write in Russian.`

  const userPrompt = `Write a friendly confirmation email for ${candidate.full_name}.
They just booked a welcome call at NVS (Nomad Venture Studio — product IT company in Astana).

Details:
- Interviewer: ${interviewerName}, ${interviewerRole}
- Date/time: ${scheduledStr} (Almaty time)
- Duration: ${duration} minutes
- Join via NVS: {{NVS_LINK}}
- Join via Google Meet: {{MEET_LINK}}

Tone: casual startup, not corporate. Include:
1. Who they'll talk to (name + role)
2. "This is a relaxed ${duration}-minute chat — not a hard interview"
3. Two sentences about NVS (product IT company, young team, Astana)
4. "Just be yourself, no special prep needed"
5. A prominent CTA button styled with background #000, white text, border-radius 6px, padding 12px 24px: "Войти через NVS" → {{NVS_LINK}}
6. A plain text fallback: "или через Google Meet: {{MEET_LINK}}"

Return only the HTML body content.`

  let htmlBody: string
  try {
    htmlBody = await callAI(systemPrompt, userPrompt)
    htmlBody = htmlBody
      .replace(/{{NVS_LINK}}/g, nvsLink)
      .replace(/{{MEET_LINK}}/g, meetLink || nvsLink)
  } catch (err) {
    console.error('[notify-candidate] AI email generation failed:', err)
    htmlBody = `<p>Здравствуйте, ${candidate.full_name}!</p>
<p>Ваш велком-кол с NVS подтверждён.</p>
<p>Дата: ${scheduledStr}</p>
<p><a href="${nvsLink}" style="background:#000;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;">Войти через NVS</a></p>
${meetLink ? `<p>или через <a href="${meetLink}">Google Meet</a></p>` : ''}`
  }

  const { sendResendEmail } = await import('@/lib/resend-send')

  await sendResendEmail(
    resendKey,
    {
      from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
      to: candidate.email,
      subject: `Велком-кол подтверждён — NVS`,
      html: htmlBody,
    },
    { logPrefix: '[notify-candidate]' }
  )
}

async function sendTelegram(interview: WelcomeCallInterview, candidate: Candidate): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token || !candidate.telegram) return

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const nvsLink = `${appUrl}/call/${interview.join_token_candidate}`
  const scheduledStr = interview.scheduled_at ? formatDateTime(interview.scheduled_at) : '—'

  const text = `✅ Велком-кол с NVS подтверждён!\n\n📅 ${scheduledStr}\n👤 ${interview.interviewer ?? 'команда NVS'}\n\n🔗 Войти через NVS:\n${nvsLink}${interview.meeting_url ? `\n\n🎥 Google Meet:\n${interview.meeting_url}` : ''}\n\nДо встречи!`

  const username = candidate.telegram.replace('@', '')
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: `@${username}`, text, parse_mode: 'HTML' }),
  })
}

export async function notifyCandidate(
  interview: WelcomeCallInterview,
  candidate: Candidate,
  job: Job
): Promise<void> {
  await Promise.allSettled([
    sendEmail(interview, candidate, job),
    sendTelegram(interview, candidate),
  ])
}
