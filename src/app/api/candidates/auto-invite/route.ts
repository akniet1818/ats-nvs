import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { candidate_id: string; job_id: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { candidate_id, job_id } = body
  if (!candidate_id || !job_id) {
    return NextResponse.json({ data: null, error: 'candidate_id and job_id are required' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const [{ data: candidate, error: candidateErr }, { data: job, error: jobErr }] = await Promise.all([
    supabase
      .from('candidates')
      .select('id, full_name, email, telegram, invited_at, welcome_token')
      .eq('id', candidate_id)
      .single(),
    supabase
      .from('jobs')
      .select('title, calendly_link')
      .eq('id', job_id)
      .single(),
  ])

  if (candidateErr || !candidate) {
    return NextResponse.json({ data: null, error: 'Candidate not found' }, { status: 404 })
  }
  if (jobErr || !job) {
    return NextResponse.json({ data: null, error: 'Job not found' }, { status: 404 })
  }

  if (candidate.invited_at) {
    return NextResponse.json({ data: { sent_via: [] }, error: null })
  }

  const welcomeToken = candidate.welcome_token as string | null
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const welcomeUrl = welcomeToken ? `${appUrl}/welcome/${welcomeToken}` : appUrl
  const calendlyLink = (job.calendly_link as string | null) ?? process.env.NEXT_PUBLIC_CALENDLY_LINK ?? ''

  const sentVia: string[] = []

  const resendApiKey = process.env.RESEND_API_KEY
  if (resendApiKey) {
    try {
      const { sendResendEmail } = await import('@/lib/resend-send')

      const calendlySection = calendlyLink
        ? `<p><a href="${calendlyLink}?name=${encodeURIComponent(candidate.full_name)}&email=${encodeURIComponent(candidate.email)}" style="background:#000;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block;font-weight:600;">Записаться на встречу</a></p>`
        : ''

      const to = process.env.RESEND_DEV_TO ?? candidate.email
      const result = await sendResendEmail(
        resendApiKey,
        {
          from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
          to,
          subject: `Приглашение на велком-кол — NVS`,
          html: `<p>Здравствуйте, ${candidate.full_name}!</p>
<p>Мы рассмотрели ваше резюме на позицию <strong>${job.title}</strong> в NVS и хотим познакомиться лично.</p>
<p>Велком-кол — короткая 15-минутная встреча, чтобы рассказать о команде, задачах и ответить на ваши вопросы.</p>
${calendlySection}
<p>Или перейдите на страницу: <a href="${welcomeUrl}">${welcomeUrl}</a></p>
<p>С уважением,<br/>Команда NVS</p>`,
        },
        { logPrefix: '[auto-invite]' }
      )
      if (!result.error) {
        console.log('[auto-invite] Resend OK id:', result.data?.id, 'to:', candidate.email)
        sentVia.push('email')
      }
    } catch (err) {
      console.error('[auto-invite] Resend threw:', err)
    }
  } else {
    console.warn('[auto-invite] RESEND_API_KEY not set, skipping email')
  }

  await supabase
    .from('candidates')
    .update({ status: 'invited', invited_at: new Date().toISOString() })
    .eq('id', candidate_id)

  await supabase.from('interviews').insert({
    candidate_id,
    job_id,
    type: 'welcome_call',
    status: 'invited',
  })

  return NextResponse.json({ data: { sent_via: sentVia }, error: null })
}
