import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { candidate_id: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { candidate_id } = body
  if (!candidate_id) {
    return NextResponse.json({ data: null, error: 'candidate_id is required' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const { data: candidate, error: candidateErr } = await supabase
    .from('candidates')
    .select('id, full_name, email, telegram, job_id, invited_at')
    .eq('id', candidate_id)
    .single()

  if (candidateErr || !candidate) {
    return NextResponse.json({ data: null, error: 'Candidate not found' }, { status: 404 })
  }

  if (candidate.invited_at) {
    return NextResponse.json({ data: null, error: 'Candidate already invited' }, { status: 400 })
  }

  const { data: job } = await supabase
    .from('jobs')
    .select('title, calendly_link')
    .eq('id', candidate.job_id)
    .maybeSingle()

  const welcomeToken = randomUUID()
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const welcomeUrl = `${baseUrl}/welcome/${welcomeToken}`
  const calendlyLink =
    (job?.calendly_link as string | null) ?? process.env.NEXT_PUBLIC_CALENDLY_LINK ?? ''
  const firstName = (candidate.full_name as string).split(' ')[0]
  const jobTitle = (job?.title as string) ?? 'роль в NVS'

  // Update candidate
  await supabase
    .from('candidates')
    .update({
      welcome_token: welcomeToken,
      invited_at: new Date().toISOString(),
      status: 'invited',
    })
    .eq('id', candidate_id)

  // Create interview row
  await supabase.from('interviews').insert({
    candidate_id,
    job_id: candidate.job_id,
    type: 'welcome_call',
    status: 'invited',
  })

  const sentVia: string[] = []

  const emailTask = async () => {
    const key = process.env.RESEND_API_KEY
    if (!key || !candidate.email) return
    const { sendResendEmail } = await import('@/lib/resend-send')
    const cta = calendlyLink
      ? `<p style="margin:24px 0"><a href="${calendlyLink}" style="background:#000;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;display:inline-block;font-weight:600">Pick a time →</a></p>`
      : ''
    const result = await sendResendEmail(
      key,
      {
        from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
        to: candidate.email as string,
        subject: 'Welcome Call Invitation — NVS',
        html: `<p>Hi ${firstName}!</p>
<p>Your CV for the <strong>${jobTitle}</strong> position passed our screening — we'd love to meet you.</p>
<p>Book a short welcome call (15–20 min):</p>
${cta}
<p>Or open your welcome page: <a href="${welcomeUrl}">${welcomeUrl}</a></p>
<p>Talk soon,<br/>NVS Team</p>`,
      },
      { logPrefix: '[candidates/invite]' }
    )
    if (!result.error) sentVia.push('email')
  }

  const telegramTask = async () => {
    const token = process.env.TELEGRAM_BOT_TOKEN
    if (!token || !candidate.telegram) return
    const username = (candidate.telegram as string).replace('@', '')
    const text = [
      `Hi ${firstName}! 👋`,
      '',
      `Your CV for *${jobTitle}* passed our screening.`,
      '',
      `Book your welcome call (15–20 min):`,
      calendlyLink || welcomeUrl,
      '',
      `Or open your welcome page:`,
      welcomeUrl,
      '',
      'NVS Team',
    ].join('\n')
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: `@${username}`, text, parse_mode: 'Markdown' }),
    })
    sentVia.push('telegram')
  }

  const results = await Promise.allSettled([emailTask(), telegramTask()])
  results.forEach((r, i) => {
    if (r.status === 'rejected') {
      console.error(`[candidates/invite] ${i === 0 ? 'email' : 'telegram'} failed:`, r.reason)
    }
  })

  return NextResponse.json({ data: { sent_via: sentVia }, error: null })
}
