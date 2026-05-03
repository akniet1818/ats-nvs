import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { VALID_STATUSES } from '@/types/candidate'
import type { CandidateStatus } from '@/types/candidate'
import type { ApiResponse } from '@/types/job'

async function sendTalentPoolNotifications(
  candidate: { email: string; full_name: string; telegram: string | null },
  jobTitle: string,
): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY
  const tgToken = process.env.TELEGRAM_BOT_TOKEN
  const firstName = candidate.full_name.split(' ')[0]

  const emailPromise = resendKey
    ? (async () => {
        const { sendResendEmail } = await import('@/lib/resend-send')
        await sendResendEmail(
          resendKey,
          {
            from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
            to: candidate.email,
            subject: 'Обновление по вашей заявке — NVS',
            html: `
              <p>Привет, ${firstName}!</p>
              <p>Спасибо за интерес к позиции <strong>${jobTitle}</strong> в NVS.</p>
              <p>На данный момент мы приняли решение не продолжать рассмотрение твоей кандидатуры на эту роль.</p>
              <p>Однако твоё резюме произвело на нас хорошее впечатление — мы сохраняем твои данные в нашей базе и можем вернуться к тебе при открытии подходящей вакансии.</p>
              <p>Удачи! 👋<br/>Команда NVS</p>
            `,
          },
          { logPrefix: '[candidates/status]' },
        )
      })()
    : Promise.resolve()

  const tgPromise =
    tgToken && candidate.telegram
      ? fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: `@${candidate.telegram.replace('@', '')}`,
            text: `Привет, ${firstName}!\n\nСпасибо за интерес к позиции *${jobTitle}* в NVS.\n\nНа данный момент мы решили не продолжать рассмотрение на эту роль.\n\nНо мы сохранили твоё резюме в нашей базе — и можем вернуться к тебе при открытии подходящей вакансии. 👋\n\nКоманда NVS`,
            parse_mode: 'Markdown',
          }),
        })
      : Promise.resolve()

  await Promise.allSettled([emailPromise, tgPromise])
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<ApiResponse<{ id: string; status: CandidateStatus }>>> {
  const { id } = await params

  let body: { status?: string; rejection_reason?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { data: null, error: 'Неверный формат запроса' },
      { status: 400 }
    )
  }

  const { status, rejection_reason } = body

  if (!status || !(VALID_STATUSES as string[]).includes(status)) {
    return NextResponse.json(
      { data: null, error: `Недопустимый статус: ${status}` },
      { status: 400 }
    )
  }

  const validStatus = status as CandidateStatus
  const supabase = getSupabaseAdmin()

  // Rejections go to talent pool instead of hard reject
  if (validStatus === 'rejected') {
    const { data: candidate } = await supabase
      .from('candidates')
      .select('email, full_name, telegram, job_id')
      .eq('id', id)
      .single()

    if (!candidate) {
      return NextResponse.json({ data: null, error: 'Кандидат не найден' }, { status: 404 })
    }

    const { data: job } = await supabase
      .from('jobs')
      .select('title')
      .eq('id', candidate.job_id)
      .maybeSingle()

    const { data, error } = await supabase
      .from('candidates')
      .update({
        status: 'talent_pool',
        added_to_pool_at: new Date().toISOString(),
        talent_pool_note: 'Автоматически добавлен при отклонении',
        rejection_reason: rejection_reason ?? null,
      })
      .eq('id', id)
      .select('id, status')
      .single()

    if (error || !data) {
      return NextResponse.json(
        { data: null, error: error?.message ?? 'Кандидат не найден' },
        { status: error ? 500 : 404 }
      )
    }

    const jobTitle = (job?.title as string | undefined) ?? 'позиция в NVS'
    sendTalentPoolNotifications(
      {
        email: candidate.email as string,
        full_name: candidate.full_name as string,
        telegram: candidate.telegram as string | null,
      },
      jobTitle,
    ).catch((err) => console.error('[candidates/status] talent pool notification failed:', err))

    return NextResponse.json({
      data: { id: data.id as string, status: data.status as CandidateStatus },
      error: null,
    })
  }

  const updatePayload: Record<string, unknown> = { status: validStatus }
  if (validStatus === 'invited') {
    updatePayload.invited_at = new Date().toISOString()
  }

  const { data, error } = await supabase
    .from('candidates')
    .update(updatePayload)
    .eq('id', id)
    .select('id, status')
    .single()

  if (error || !data) {
    return NextResponse.json(
      { data: null, error: error?.message ?? 'Кандидат не найден' },
      { status: error ? 500 : 404 }
    )
  }

  return NextResponse.json({
    data: { id: data.id as string, status: data.status as CandidateStatus },
    error: null,
  })
}
