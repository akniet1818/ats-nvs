import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { callAI } from '@/lib/openrouter'

export async function POST(req: NextRequest): Promise<NextResponse> {
  let payload: Record<string, unknown>
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ ok: true })
  }

  const action = payload.action as string
  if (action !== 'recording.ready') return NextResponse.json({ ok: true })

  const properties = payload.properties as Record<string, unknown> | null
  const roomName = (properties?.room_name as string) ?? null
  const recordingId = (properties?.recording_id as string) ?? null

  if (!roomName) return NextResponse.json({ ok: true })

  const supabase = getSupabaseAdmin()

  const { data: interview } = await supabase
    .from('interviews')
    .select('id, candidate_id, transcript')
    .eq('daily_room_name', roomName)
    .maybeSingle()

  if (!interview) return NextResponse.json({ ok: true })

  let transcript: string | null = null

  if (recordingId && process.env.DAILY_API_KEY) {
    try {
      const transcriptRes = await fetch(
        `https://api.daily.co/v1/recordings/${recordingId}/transcript`,
        { headers: { Authorization: `Bearer ${process.env.DAILY_API_KEY}` } }
      )
      if (transcriptRes.ok) {
        const transcriptData = await transcriptRes.json() as { text?: string; transcription?: string }
        transcript = transcriptData.text ?? transcriptData.transcription ?? null
      }
    } catch (err) {
      console.error('[webhooks/daily] transcript fetch failed:', err)
    }
  }

  let aiSummary: Record<string, unknown> | null = null

  if (transcript) {
    try {
      const raw = await callAI(
        'You are an HR analyst. Return only valid JSON, no markdown.',
        `Analyze this welcome call transcript between an NVS recruiter and a candidate.\nReturn exactly:\n{\n  "summary": "3-4 sentences of key impressions",\n  "green_flags": ["...", "..."],\n  "red_flags": ["...", "..."],\n  "recommendation": "proceed" | "maybe" | "pass",\n  "reasoning": "1-2 sentences explaining the recommendation"\n}\nTranscript:\n${transcript}`
      )
      const start = raw.indexOf('{')
      const end = raw.lastIndexOf('}')
      if (start !== -1 && end !== -1) {
        aiSummary = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>
      }
    } catch (err) {
      console.error('[webhooks/daily] AI summary failed:', err)
    }
  }

  await supabase
    .from('interviews')
    .update({
      status: 'completed',
      ...(transcript ? { transcript } : {}),
      ...(aiSummary ? { ai_summary: aiSummary } : {}),
    })
    .eq('id', interview.id)

  return NextResponse.json({ ok: true })
}
