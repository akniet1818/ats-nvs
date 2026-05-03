import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { sendResendEmail } from '@/lib/resend-send'
import type { SentVia } from '@/types/interview'
import type { Candidate } from '@/types/candidate'

function formatDateRu(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatDateLong(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function buildTelegramMessage(
  fullName: string,
  title: string,
  description: string,
  deadline: string
): string {
  return `Привет, ${fullName} 👋

Мы готовы перейти к следующему этапу — тестовому заданию.

📋 Задание: ${title}

${description}

⏰ Дедлайн: ${formatDateRu(deadline)}

Когда будешь готов — пришли результат сюда или по ссылке.

Удачи! Команда NVS`
}

function buildEmailHtml(
  fullName: string,
  title: string,
  description: string,
  deadline: string
): string {
  return `<p>Привет, ${fullName}!</p>
<p>Мы рады сообщить, что ты перешёл на следующий этап отбора в NVS.</p>
<p><strong>Тестовое задание: ${title}</strong></p>
<p style="white-space:pre-wrap">${description}</p>
<p><strong>Дедлайн:</strong> ${formatDateLong(deadline)}</p>
<p>Пришли результат ответным письмом или сообщи, если возникнут вопросы.</p>
<p>Команда NVS<br/>hr@nvs.team</p>`
}

async function sendTelegram(
  candidate: Candidate,
  title: string,
  description: string,
  deadline: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token || !candidate.telegram) return

  const handle = candidate.telegram.replace('@', '')
  const text = buildTelegramMessage(candidate.full_name, title, description, deadline)

  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: `@${handle}`, text }),
  })
}

async function sendEmail(
  candidate: Candidate,
  title: string,
  description: string,
  deadline: string
): Promise<void> {
  if (!candidate.email) return
  const key = process.env.RESEND_API_KEY
  if (!key) return

  await sendResendEmail(
    key,
    {
      from: process.env.RESEND_FROM_EMAIL ?? 'hr@nvs.team',
      to: candidate.email,
      subject: `Тестовое задание от NVS — ${title}`,
      html: buildEmailHtml(candidate.full_name, title, description, deadline),
    },
    { logPrefix: '[interviews/test]' }
  )
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: {
    candidate_id: string
    job_id: string
    title: string
    description: string
    deadline: string
    sent_via: SentVia
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { candidate_id, job_id, title, description, deadline, sent_via } = body
  if (!candidate_id || !job_id || !title || !description || !deadline || !sent_via) {
    return NextResponse.json({ data: null, error: 'Missing required fields' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const { data: assignment, error: insertErr } = await supabase
    .from('test_assignments')
    .insert({ candidate_id, job_id, title, description, deadline, sent_via, status: 'sent' })
    .select('id')
    .single()

  if (insertErr || !assignment) {
    return NextResponse.json({ data: null, error: insertErr?.message ?? 'Insert failed' }, { status: 500 })
  }

  const { data: candidateRow } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', candidate_id)
    .single()

  if (candidateRow) {
    const candidate = candidateRow as Candidate

    const sendTg = true // always try Telegram — it's the primary channel
    const sendMail = sent_via === 'email' || sent_via === 'both'

    const tasks: Promise<void>[] = []
    if (sendTg && candidate.telegram) {
      tasks.push(
        sendTelegram(candidate, title, description, deadline).catch((err) =>
          console.error('[test] telegram send failed', err)
        )
      )
    }
    if (sendMail && candidate.email) {
      tasks.push(
        sendEmail(candidate, title, description, deadline).catch((err) =>
          console.error('[test] email send failed', err)
        )
      )
    }
    await Promise.all(tasks)

    const forwardStatuses = ['offer', 'hired', 'rejected']
    if (!forwardStatuses.includes(candidate.status)) {
      await supabase.from('candidates').update({ status: 'test' }).eq('id', candidate_id)
    }
  }

  return NextResponse.json({ data: { id: assignment.id }, error: null })
}
