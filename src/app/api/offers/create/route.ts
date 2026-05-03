import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { candidate_id: string; job_id: string; start_date: string; ip_required: boolean }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { candidate_id, job_id, start_date, ip_required } = body
  if (!candidate_id || !job_id || !start_date) {
    return NextResponse.json({ data: null, error: 'candidate_id, job_id, start_date are required' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const [{ data: candidate }, { data: job }] = await Promise.all([
    supabase.from('candidates').select('full_name, email').eq('id', candidate_id).single(),
    supabase.from('jobs').select('title, grade, employment_type').eq('id', job_id).single(),
  ])

  if (!candidate || !job) {
    return NextResponse.json({ data: null, error: 'Candidate or job not found' }, { status: 404 })
  }

  // Upsert: replace any existing sent offer for this candidate
  const { data: existing } = await supabase
    .from('offers')
    .select('id')
    .eq('candidate_id', candidate_id)
    .eq('status', 'sent')
    .maybeSingle()

  let offerId: string
  let offerToken: string

  if (existing) {
    const { data: updated, error } = await supabase
      .from('offers')
      .update({ job_id, start_date, ip_required, sent_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select('id, token')
      .single()
    if (error || !updated) {
      return NextResponse.json({ data: null, error: 'Failed to update offer' }, { status: 500 })
    }
    offerId = updated.id as string
    offerToken = updated.token as string
  } else {
    const { data: inserted, error } = await supabase
      .from('offers')
      .insert({ candidate_id, job_id, start_date, ip_required: ip_required ?? false })
      .select('id, token')
      .single()
    if (error || !inserted) {
      return NextResponse.json({ data: null, error: 'Failed to create offer' }, { status: 500 })
    }
    offerId = inserted.id as string
    offerToken = inserted.token as string
  }

  // Update candidate status to 'offer'
  await supabase.from('candidates').update({ status: 'offer' }).eq('id', candidate_id)

  // Send email
  const resendKey = process.env.RESEND_API_KEY
  if (resendKey && candidate.email) {
    try {
      const { sendResendEmail } = await import('@/lib/resend-send')
      const to = process.env.RESEND_DEV_TO ?? (candidate.email as string)
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
      const offerUrl = `${baseUrl}/offer/${offerToken}`
      const firstName = (candidate.full_name as string).split(' ')[0]
      const formattedDate = format(new Date(start_date), 'd MMMM yyyy', { locale: ru })

      const result = await sendResendEmail(
        resendKey,
        {
          from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
          to,
          subject: 'Оффер от NVS — ждём твоего ответа',
          html: `
          <p>Привет, ${firstName}!</p>
          <p>Мы рады предложить тебе место в команде NVS на позицию <strong>${job.title} (${job.grade})</strong>.</p>
          <p>Дата выхода: <strong>${formattedDate}</strong></p>
          ${ip_required ? '<p>Условие: оформление как ИП.</p>' : ''}
          <p style="margin:24px 0">
            <a href="${offerUrl}" style="background:#000;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;display:inline-block;font-weight:600">
              Посмотреть оффер →
            </a>
          </p>
          <p>Жди тебя,<br/>Команда NVS</p>
        `,
        },
        { logPrefix: '[offers/create]' }
      )
      if (!result.error) {
        console.log('[offers/create] email sent:', result.data?.id)
      }
    } catch (err) {
      console.error('[offers/create] email exception:', err)
    }
  }

  return NextResponse.json({ data: { id: offerId, token: offerToken }, error: null })
}
