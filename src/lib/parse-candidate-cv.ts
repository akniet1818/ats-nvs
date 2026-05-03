import { getSupabaseAdmin } from '@/lib/supabase/server'
import { callAI } from '@/lib/openrouter'

export interface ParsedCV {
  education: { school: string; degree: string; year: string }[]
  experience: { company: string; role: string; period: string; bullets: string[] }[]
}

export async function parseCandidateCV(candidateId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseAdmin()

  const { data: candidate } = await supabase
    .from('candidates')
    .select('cv_text')
    .eq('id', candidateId)
    .maybeSingle()

  if (!candidate?.cv_text) return { ok: false, error: 'No CV text' }

  try {
    const raw = await callAI(
      'You are a CV parser. Return only valid JSON, no markdown, no explanation.',
      `Extract education and work experience from this CV. Return exactly:
{
  "education": [{"school": "...", "degree": "...", "year": "..."}],
  "experience": [{"company": "...", "role": "...", "period": "...", "bullets": ["..."]}]
}
Keep arrays concise (max 3 bullets per role). If a field is unknown use empty string.

CV text:
${candidate.cv_text.slice(0, 8000)}`
    )
    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}')
    const parsed = JSON.parse(raw.slice(start, end + 1)) as ParsedCV
    const { error: updateErr } = await supabase
      .from('candidates')
      .update({ parsed_cv: parsed })
      .eq('id', candidateId)
    if (updateErr) {
      console.error('[parseCandidateCV] db update failed:', updateErr.message)
      return { ok: false, error: updateErr.message }
    }
    return { ok: true }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[parseCandidateCV] failed:', msg)
    return { ok: false, error: msg }
  }
}
