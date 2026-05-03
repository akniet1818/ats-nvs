import { NextRequest, NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { InterviewType } from '@/types/interview'

function verifySignature(body: string, header: string | null): boolean {
  if (!header) return false
  const secret = process.env.CALENDLY_WEBHOOK_SECRET
  if (!secret) return false
  const expected = createHmac('sha256', secret).update(body).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(header), Buffer.from(expected))
  } catch {
    return false
  }
}

function detectInterviewType(eventName: string): InterviewType {
  const name = eventName.toLowerCase()
  if (name.includes('welcome')) return 'welcome_call'
  if (name.includes('tech')) return 'tech_interview'
  if (name.includes('defence') || name.includes('defense')) return 'test_defence'
  return 'welcome_call'
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const rawBody = await req.text()
  const signature = req.headers.get('Calendly-Webhook-Signature')

  if (!verifySignature(rawBody, signature)) {
    console.error('[calendly] invalid signature')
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

      const calendlyEventUri = (p.uri as string) ?? null
      const scheduledAt = (scheduledEvent?.start_time as string) ?? null
      const meetingUrl = (location?.join_url as string) ?? null
      const email = (invitee?.email as string) ?? null
      const eventName = (scheduledEvent?.name as string) ?? ''

      if (!email) return NextResponse.json({ ok: true })

      // Deduplication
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
        .select('id, job_id, status')
        .eq('email', email)
        .order('applied_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!candidate) {
        console.warn('[calendly] no candidate found for email', email)
        return NextResponse.json({ ok: true })
      }

      const interviewType = detectInterviewType(eventName)

      await supabase.from('interviews').insert({
        candidate_id: candidate.id,
        job_id: candidate.job_id,
        type: interviewType,
        scheduled_at: scheduledAt,
        calendly_event_uri: calendlyEventUri,
        meeting_url: meetingUrl,
        status: 'scheduled',
      })

      const forwardStatuses = ['offer', 'hired', 'rejected']
      if (!forwardStatuses.includes(candidate.status)) {
        await supabase
          .from('candidates')
          .update({ status: 'interview' })
          .eq('id', candidate.id)
      }
    }

    if (event === 'invitee.canceled') {
      const p = payload.payload as Record<string, unknown>
      const calendlyEventUri = (p.uri as string) ?? null
      if (calendlyEventUri) {
        await supabase
          .from('interviews')
          .update({ status: 'cancelled' })
          .eq('calendly_event_uri', calendlyEventUri)
      }
    }
  } catch (err) {
    console.error('[calendly] error processing webhook', err)
  }

  return NextResponse.json({ ok: true })
}
