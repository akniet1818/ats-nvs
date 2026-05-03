import { NextRequest, NextResponse } from 'next/server'
import { callAI } from '@/lib/openrouter'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { InterviewSummary } from '@/types/interview'

const SYSTEM_PROMPT = `You are an expert HR specialist working at NVS — a tech product company based in Astana, Kazakhstan.
NVS builds digital products for businesses. The team is young, international, and fast-moving.
Be specific, direct, and honest. Avoid generic corporate language and buzzwords.
Return only valid JSON. No markdown, no preamble, no explanation outside the JSON.`

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { interview_id: string; transcript: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { interview_id, transcript } = body
  if (!interview_id || !transcript?.trim()) {
    return NextResponse.json({ data: null, error: 'Missing interview_id or transcript' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const { data: interview, error: fetchErr } = await supabase
    .from('interviews')
    .select('id, type, job_id, jobs(title, grade)')
    .eq('id', interview_id)
    .single()

  if (fetchErr || !interview) {
    return NextResponse.json({ data: null, error: 'Interview not found' }, { status: 404 })
  }

  await supabase
    .from('interviews')
    .update({ transcript })
    .eq('id', interview_id)

  const job = (Array.isArray(interview.jobs) ? interview.jobs[0] : interview.jobs) as { title: string; grade: string } | null
  const roleText = job ? `${job.title} (${job.grade})` : 'Unknown role'

  const prompt = `Interview type: ${interview.type}
Role: ${roleText}

Transcript:
${transcript}

Summarise this interview. Return JSON only:
{
  "key_points": ["<key discussion point in Russian>"],
  "red_flags": ["<concern or red flag in Russian, empty array if none>"],
  "strengths_observed": ["<strength shown during the call in Russian>"],
  "candidate_impression": "<2-3 sentences overall impression in Russian>",
  "energy_level": "high" | "medium" | "low",
  "communication_score": <integer 1-10>,
  "recommendation": "proceed_to_tech" | "send_test" | "reject" | "on_hold",
  "recommendation_reason": "<1-2 sentences in Russian explaining the recommendation>",
  "next_step": "<specific next action in Russian>"
}`

  let summary: InterviewSummary
  try {
    const raw = await callAI(SYSTEM_PROMPT, prompt)
    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}')
    if (start === -1 || end === -1 || end <= start) throw new Error('No JSON found')
    summary = JSON.parse(raw.slice(start, end + 1)) as InterviewSummary
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate summary'
    return NextResponse.json({ data: null, error: message }, { status: 500 })
  }

  await supabase
    .from('interviews')
    .update({ summary, status: 'completed' })
    .eq('id', interview_id)

  return NextResponse.json({ data: summary, error: null })
}
