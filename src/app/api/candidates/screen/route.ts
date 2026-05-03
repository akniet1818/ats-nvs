import { NextRequest, NextResponse } from 'next/server'
import { callAI } from '@/lib/openrouter'

export const maxDuration = 60
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { ScreeningResult } from '@/types/candidate'
import type { GeneratedJobContent } from '@/types/job'

const SYSTEM_PROMPT = `You are a senior HR specialist and talent evaluator at NVS (Nomad Venture Studio) — a product IT company in Astana, Kazakhstan.
NVS builds digital products in education, career, and AI. The team is fast-moving and technical.
Core values: ownership, speed, direct communication, technical excellence, no bullshit.

Your job is to evaluate candidates fairly and precisely. Be specific — cite actual evidence from the CV.
Do not be generous. Do not pad scores. If something is missing, say so directly.
Return only valid JSON. No markdown fences, no preamble, no explanation outside the JSON.`

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { candidate_id: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  if (!body.candidate_id) {
    return NextResponse.json({ data: null, error: 'candidate_id обязателен' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const { data: candidate, error: candidateErr } = await supabase
    .from('candidates')
    .select('id, cv_url, cv_text, job_id, invited_at')
    .eq('id', body.candidate_id)
    .single()

  if (candidateErr || !candidate) {
    return NextResponse.json({ data: null, error: 'Кандидат не найден' }, { status: 404 })
  }

  let cvText: string = candidate.cv_text ?? ''

  if (!cvText && candidate.cv_url) {
    try {
      const { data: fileData } = await supabase.storage.from('cvs').download(candidate.cv_url)
      if (fileData) {
        const buffer = Buffer.from(await fileData.arrayBuffer())
        const { extractText } = await import('unpdf')
        const { text } = await extractText(new Uint8Array(buffer))
        cvText = text.join('\n').trim().slice(0, 10000)
        if (cvText) {
          await supabase.from('candidates').update({ cv_text: cvText }).eq('id', candidate.id)
        }
      }
    } catch (err) {
      console.warn('[screen] PDF extraction failed:', err)
    }
  }

  if (!cvText) {
    return NextResponse.json({ data: null, error: 'Текст резюме не найден' }, { status: 422 })
  }

  const { data: job, error: jobErr } = await supabase
    .from('jobs')
    .select('title, grade, stack, experience_years, generated_content, auto_invite_threshold, calendly_link')
    .eq('id', candidate.job_id)
    .single()

  if (jobErr || !job) {
    return NextResponse.json({ data: null, error: 'Вакансия не найдена' }, { status: 404 })
  }

  const content = job.generated_content as GeneratedJobContent
  const requirements = content?.ru?.requirements ?? []

  const userPrompt = `Job we are hiring for:
- Title: ${job.title}
- Grade: ${job.grade}
- Stack required: ${(job.stack as string[]).join(', ')}
- Experience required: ${job.experience_years}+ years
- Requirements:
${requirements.map((r: string) => `  • ${r}`).join('\n')}

Candidate CV text:
${cvText}

Evaluate this candidate against the job requirements. Be evidence-based — every weakness must reference something specific (or missing) from the CV.

Return ONLY this JSON:
{
  "match_score": <integer 0-100>,
  "summary": "<2-3 sentence overall impression of the candidate in Russian>",
  "strengths": [
    {
      "point": "<strength in Russian>",
      "evidence": "<direct quote or specific detail from the CV that proves this>"
    }
  ],
  "weaknesses": [
    {
      "point": "<weakness in Russian>",
      "evidence": "<exact phrase from CV or 'не упомянуто в резюме' if missing entirely>",
      "cv_phrase": "<the exact phrase to highlight in red in the CV viewer, or null if not mentioned>"
    }
  ],
  "recommendation": "invite" | "reserve" | "reject",
  "recommendation_reason": "<1-2 sentences in Russian explaining the recommendation directly and honestly>",
  "score_breakdown": {
    "content": {
      "score": <integer 0-100>,
      "issues": [
        { "label": "<issue name>", "status": "ok" | "warning" | "error", "count": <integer>, "detail": "<short description>" }
      ]
    },
    "sections": {
      "score": <integer 0-100>,
      "issues": [
        { "label": "<section name>", "status": "ok" | "warning" | "error", "count": <integer>, "detail": "<short description>" }
      ]
    },
    "ats_essentials": {
      "score": <integer 0-100>,
      "issues": [
        { "label": "<ats item>", "status": "ok" | "warning" | "error", "count": <integer>, "detail": "<short description>" }
      ]
    },
    "tailoring": {
      "score": <integer 0-100>,
      "issues": [
        { "label": "<tailoring item>", "status": "ok" | "warning" | "error", "count": <integer>, "detail": "<short description>" }
      ]
    }
  }
}

score_breakdown guide:
- content: quality of experience descriptions, achievements with numbers, impact shown (2-4 issues)
- sections: presence of key sections (summary, experience, skills, education, contacts) (3-5 issues)
- ats_essentials: keywords match, job title alignment, date formats, contact info completeness (2-4 issues)
- tailoring: how well CV is customized to THIS specific role and stack (2-3 issues)

Scoring guide for match_score:
- 85-100: Strong match, invite immediately
- 65-84: Decent match with gaps, consider inviting or reserve
- 40-64: Significant gaps, reserve or reject
- 0-39: Poor match, reject

Recommendation rules:
- "invite"  -> score >= 75 AND no critical requirements missing
- "reserve" -> score 50-74 OR score >= 75 with 1 critical gap
- "reject"  -> score < 50 OR multiple critical requirements missing`

  let raw: string
  try {
    raw = await callAI(SYSTEM_PROMPT, userPrompt)
    console.log('[screen] AI raw (first 500):', raw.slice(0, 500))
  } catch (err) {
    console.error('[screen] AI API error:', err)
    const msg = err instanceof Error ? err.message : 'Ошибка API. Попробуйте ещё раз.'
    return NextResponse.json({ data: null, error: msg }, { status: 502 })
  }

  let analysis: ScreeningResult
  try {
    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}')
    if (start === -1 || end === -1 || end <= start) {
      console.error('[screen] No JSON in response. Full raw:', raw)
      throw new Error('No JSON object found')
    }
    analysis = JSON.parse(raw.slice(start, end + 1)) as ScreeningResult
  } catch (err) {
    console.error('[screen] JSON parse error:', err)
    return NextResponse.json({ data: null, error: 'Не удалось разобрать ответ' }, { status: 500 })
  }

  await supabase
    .from('candidates')
    .update({
      match_score: analysis.match_score,
      screening_result: analysis,
      status: 'screening',
    })
    .eq('id', body.candidate_id)

  return NextResponse.json({ data: analysis, error: null })
}
