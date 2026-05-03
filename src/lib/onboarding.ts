import { getSupabaseAdmin } from '@/lib/supabase/server'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

export async function triggerOnboarding(candidateId: string, offerId: string): Promise<void> {
  console.log(`Onboarding triggered for candidate_id: ${candidateId}`)

  const supabase = getSupabaseAdmin()

  const [{ data: candidate }, { data: offer }] = await Promise.all([
    supabase.from('candidates').select('full_name, email').eq('id', candidateId).single(),
    supabase.from('offers').select('start_date').eq('id', offerId).single(),
  ])

  if (!candidate || !offer) {
    console.error('[onboarding] candidate or offer not found', { candidateId, offerId })
    return
  }

  const firstName = (candidate.full_name as string).split(' ')[0]
  const formattedDate = format(new Date(offer.start_date as string), 'd MMMM yyyy', { locale: ru })

  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey) {
    console.warn('[onboarding] RESEND_API_KEY not set, skipping welcome email')
    return
  }

  try {
    const { sendResendEmail } = await import('@/lib/resend-send')
    const to = process.env.RESEND_DEV_TO ?? (candidate.email as string)

    await sendResendEmail(
      resendKey,
      {
        from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
        to,
        subject: 'Добро пожаловать в NVS! 🎉',
        html: `
        <p>Привет, ${firstName}! 🎉</p>
        <p>Поздравляем — ты официально часть команды NVS!</p>
        <p>Дата выхода: <strong>${formattedDate}</strong></p>
        <p>До начала работы мы:</p>
        <ul>
          <li>Создадим тебе корпоративную почту @nvs.team</li>
          <li>Отправим онбординг-материалы и доступы</li>
          <li>Познакомим с командой</li>
        </ul>
        <p>Если появятся вопросы — пиши нам, мы на связи.</p>
        <p>До встречи,<br/>Команда NVS</p>
      `,
      },
      { logPrefix: '[onboarding]' }
    )
  } catch (err) {
    console.error('[onboarding] welcome email failed:', err)
  }
}
