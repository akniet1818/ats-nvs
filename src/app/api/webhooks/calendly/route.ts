import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { createDailyRoom } from '@/lib/daily'
import { notifyCandidate } from '@/lib/notifications/notify-candidate'
import { notifyInterviewer } from '@/lib/notifications/notify-interviewer'
import type { WelcomeCallInterview } from '@/types/welcome-call'

function verifySignature(body: string, header: string | null): boolean {
  const secret = process.env.CALENDLY_WEBHOOK_SECRET
  if (!secret || !header) return false
  const expected = createHmac('sha256', secret).update(body).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(header), Buffer.from(expected))
  } catch {
    return false
  }
}

async function sendCancellationEmail(email: string, fullName: string): Promise<void> {
  const key = process.env.RESEND_API_KEY
  if (!key) return
  const { sendResendEmail } = await import('@/lib/resend-send')
  await sendResendEmail(
    key,
    {
      from: process.env.RESEND_FROM_EMAIL ?? 'hr@nvs.team',
      to: email,
      subject: 'Велком-кол отменён — NVS',
      html: `<p>Здравствуйте, ${fullName}!</p><p>Ваш велком-кол с NVS был отменён. Если это произошло по ошибке — напишите нам, и мы подберём другое время.</p><p>С уважением,<br/>Команда NVS</p>`,
    },
    { logPrefix: '[webhooks/calendly]' }
  )
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const rawBody = await req.text()
  const signature = req.headers.get('Calendly-Webhook-Signature')

  if (process.env.CALENDLY_WEBHOOK_SECRET && !verifySignature(rawBody, signature)) {
    console.error('[webhooks/calendly] invalid signature')
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ ok: true })
  }

  const event = payload.event as string
  const supabase = getSupabaseAdmin()

  try {
    if (event === 'invitee.created') {
      const p = payload.payload as Record<string, unknown>
      const scheduledEvent = p.scheduled_event as Record<string, unknown>
      const invitee = p.invitee as Record<string, unknown>
      const location = scheduledEvent?.location as Record<string, unknown> | null

      console.log('[webhooks/calendly] invitee.created payload keys:', Object.keys(p))
      console.log('[webhooks/calendly] location data:', JSON.stringify(location, null, 2))

      const calendlyEventUri = (p.uri as string) ?? null
      const scheduledAt = (scheduledEvent?.start_time as string) ?? null
      const endTime = (scheduledEvent?.end_time as string) ?? null
      const meetLink = (location?.join_url as string) ?? null
      const email = (invitee?.email as string) ?? null

      if (!email) return NextResponse.json({ ok: true })

      // Deduplication — already processed this event
      if (calendlyEventUri) {
        const { data: existing } = await supabase
          .from('interviews')
          .select('id')
          .eq('calendly_event_uri', calendlyEventUri)
          .maybeSingle()
        if (existing) return NextResponse.json({ ok: true })
      }

      // Find candidate
      const { data: candidate } = await supabase
        .from('candidates')
        .select('id, job_id, status, full_name, email, telegram, match_score, cv_text')
        .eq('email', email)
        .order('applied_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!candidate) {
        console.warn('[webhooks/calendly] no candidate for email', email)
        return NextResponse.json({ ok: true })
      }

      const { data: job } = await supabase
        .from('jobs')
        .select('id, title')
        .eq('id', candidate.job_id)
        .single()

      let durationMinutes = 20
      if (scheduledAt && endTime) {
        durationMinutes = Math.round(
          (new Date(endTime).getTime() - new Date(scheduledAt).getTime()) / 60000
        )
      }

      // Create Daily.co room
      let dailyRoomUrl: string | null = null
      let dailyRoomName: string | null = null
      if (process.env.DAILY_API_KEY) {
        try {
          const roomId = crypto.randomUUID()
          const room = await createDailyRoom(roomId)
          dailyRoomUrl = room.url
          dailyRoomName = room.name
        } catch (err) {
          console.error('[webhooks/calendly] Daily.co room creation failed:', err)
        }
      }

      const updates = {
        status: 'scheduled',
        scheduled_at: scheduledAt,
        duration_minutes: durationMinutes,
        meet_link: meetLink,
        meeting_url: meetLink,
        calendly_event_uri: calendlyEventUri,
        daily_room_url: dailyRoomUrl,
        daily_room_name: dailyRoomName,
      }

      // Try to UPDATE an existing 'invited' row first
      const { data: existingInvited } = await supabase
        .from('interviews')
        .select('id')
        .eq('candidate_id', candidate.id)
        .eq('status', 'invited')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      let interview: WelcomeCallInterview | null = null

      if (existingInvited) {
        const { data: updated } = await supabase
          .from('interviews')
          .update(updates)
          .eq('id', existingInvited.id)
          .select()
          .single()
        interview = updated as WelcomeCallInterview
      } else {
        // Fallback: INSERT if no existing 'invited' row (Calendly used without auto-invite)
        const { data: inserted } = await supabase
          .from('interviews')
          .insert({
            candidate_id: candidate.id,
            job_id: candidate.job_id,
            type: 'welcome_call',
            ...updates,
          })
          .select()
          .single()
        interview = inserted as WelcomeCallInterview
      }

      // Update candidate status
      const skipStatuses = ['offer', 'hired', 'rejected', 'talent_pool']
      if (!skipStatuses.includes(candidate.status as string)) {
        await supabase
          .from('candidates')
          .update({ status: 'interview' })
          .eq('id', candidate.id)
      }

      if (interview) {
        const candidateRow = {
          full_name: candidate.full_name as string,
          email: candidate.email as string,
          telegram: candidate.telegram as string | null,
          match_score: candidate.match_score as number | null,
          cv_text: candidate.cv_text as string | null,
        }
        const jobRow = { title: (job?.title as string) ?? 'позиция в NVS' }

        Promise.allSettled([
          notifyCandidate(interview, candidateRow, jobRow),
          notifyInterviewer(interview, candidateRow, jobRow),
        ]).catch((err) => console.error('[webhooks/calendly] notification error:', err))
      }
    }

    if (event === 'invitee.canceled') {
      const p = payload.payload as Record<string, unknown>
      const calendlyEventUri = (p.uri as string) ?? null

      if (calendlyEventUri) {
        const { data: interview } = await supabase
          .from('interviews')
          .update({ status: 'cancelled' })
          .eq('calendly_event_uri', calendlyEventUri)
          .select('candidate_id')
          .single()

        if (interview) {
          const { data: candidate } = await supabase
            .from('candidates')
            .select('email, full_name')
            .eq('id', interview.candidate_id)
            .single()

          if (candidate) {
            sendCancellationEmail(candidate.email, candidate.full_name).catch((err) =>
              console.error('[webhooks/calendly] cancellation email failed:', err)
            )
          }
        }
      }
    }
  } catch (err) {
    console.error('[webhooks/calendly] processing error:', err)
  }

  return NextResponse.json({ ok: true })
}
