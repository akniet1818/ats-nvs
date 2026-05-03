import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { JobPublication } from '@/types/job'

async function notifyTelegramClosed(
  pub: JobPublication,
  jobTitle: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token || !pub.platform_post_id) return

  const closedText = `🔒 <b>Вакансия закрыта</b>\n\n<s>${jobTitle}</s>\n\nПозиция больше не активна. Следите за нашими обновлениями!`

  try {
    const messageIds = JSON.parse(pub.platform_post_id) as Array<{ chat_id: string; message_id: number }>
    await Promise.allSettled(
      messageIds.map((m) =>
        fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: m.chat_id,
            message_id: m.message_id,
            text: closedText,
            parse_mode: 'HTML',
          }),
        })
      )
    )
  } catch {
    // non-fatal
  }
}

async function notifySlackClosed(jobTitle: string): Promise<void> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL
  if (!webhookUrl) return

  await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `🔒 *Вакансия закрыта:* ${jobTitle}`,
    }),
  }).catch(() => {})
}

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function POST(_req: Request, { params }: RouteContext) {
  const { id } = await params
  const supabase = getSupabaseAdmin()

  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .select('id, title, status')
    .eq('id', id)
    .single()

  if (jobError || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  if (job.status === 'closed') {
    return NextResponse.json({ error: 'Already closed' }, { status: 400 })
  }

  const now = new Date().toISOString()

  const { error: updateError } = await supabase
    .from('jobs')
    .update({ status: 'closed', is_published: false, closed_at: now })
    .eq('id', id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  await supabase
    .from('job_publications')
    .update({ closed_at: now })
    .eq('job_id', id)
    .eq('status', 'success')

  const { data: pubs } = await supabase
    .from('job_publications')
    .select('*')
    .eq('job_id', id)
    .eq('status', 'success')

  if (pubs) {
    await Promise.allSettled([
      ...pubs
        .filter((p) => p.platform === 'telegram')
        .map((p) => notifyTelegramClosed(p as JobPublication, job.title)),
      notifySlackClosed(job.title),
    ])
  }

  return NextResponse.json({ closed: true })
}
