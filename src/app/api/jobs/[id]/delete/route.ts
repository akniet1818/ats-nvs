import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { JobPublication } from '@/types/job'

async function notifyTelegramDeleted(
  pub: JobPublication,
  jobTitle: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token || !pub.platform_post_id) return

  try {
    const messageIds = JSON.parse(pub.platform_post_id) as Array<{ chat_id: string; message_id: number }>
    await Promise.allSettled(
      messageIds.map((m) =>
        fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: m.chat_id, message_id: m.message_id }),
        })
      )
    )
  } catch {
    // fall back to edit
    const closedText = `🗑 <b>Вакансия удалена</b>\n\n<s>${jobTitle}</s>`
    const messageIds = JSON.parse(pub.platform_post_id) as Array<{ chat_id: string; message_id: number }>
    await Promise.allSettled(
      messageIds.map((m) =>
        fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: m.chat_id, message_id: m.message_id, text: closedText, parse_mode: 'HTML' }),
        })
      )
    )
  }
}

async function notifySlackDeleted(jobTitle: string): Promise<void> {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL
  if (!webhookUrl) return

  await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `🗑 *Вакансия удалена:* ${jobTitle}`,
    }),
  }).catch(() => {})
}

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function DELETE(_req: Request, { params }: RouteContext) {
  const { id } = await params
  const supabase = getSupabaseAdmin()

  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .select('id, title')
    .eq('id', id)
    .single()

  if (jobError || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  const { data: pubs } = await supabase
    .from('job_publications')
    .select('*')
    .eq('job_id', id)
    .eq('status', 'success')

  if (pubs) {
    await Promise.allSettled([
      ...pubs
        .filter((p) => p.platform === 'telegram')
        .map((p) => notifyTelegramDeleted(p as JobPublication, job.title)),
      notifySlackDeleted(job.title),
    ])
  }

  const { error: deleteError } = await supabase.from('jobs').delete().eq('id', id)
  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 })
  }

  return NextResponse.json({ deleted: true })
}
