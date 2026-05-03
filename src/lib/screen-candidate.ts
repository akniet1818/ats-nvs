import { callAI } from './openrouter'
import { getSupabaseAdmin } from './supabase/server'
import type { Candidate, MatchSummary } from '@/types/candidate'
import type { Job } from '@/types/job'

const PASS_THRESHOLD = parseInt(process.env.SCREENING_PASS_THRESHOLD ?? '70', 10)

const SCREENING_SYSTEM = `Ты — AI-рекрутер NVS (Nomad Venture Studio), IT-компании из Астаны.
Оцени соответствие кандидата вакансии по шкале от 0 до 100.
Будь конкретным и честным. Верни ТОЛЬКО валидный JSON без markdown-разметки и без пояснений.`

function buildPrompt(candidate: Candidate, job: Job): string {
  const ru = job.generated_content.ru
  return `Вакансия: ${job.title} (${job.grade})
Стек: ${job.stack.join(', ')}
Опыт: ${job.experience_years ?? '?'}+ лет

Требования:
${ru.requirements.join('\n')}

Обязанности:
${ru.responsibilities.join('\n')}

---

CV кандидата (${candidate.full_name}):
${candidate.cv_text ?? '(CV не предоставлен — оценивай только по доступным данным)'}

---

Верни строго этот JSON:
{
  "match_score": <целое число от 0 до 100>,
  "strengths": ["<сильная сторона>"],
  "weaknesses": ["<слабая сторона>"],
  "recommendation": "<1-2 предложения на русском>"
}`
}

async function sendRejectionEmail(
  email: string,
  fullName: string,
  jobTitle: string
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.warn('[screen-candidate] RESEND_API_KEY not set, skipping rejection email')
    return
  }

  const { sendResendEmail } = await import('@/lib/resend-send')

  await sendResendEmail(
    apiKey,
    {
      from: process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev',
      to: email,
      subject: `Ваша заявка на позицию ${jobTitle}`,
      html: `<p>Здравствуйте, ${fullName}!</p>
<p>Спасибо за интерес к NVS и время, которое вы потратили на отклик.</p>
<p>К сожалению, на этот раз ваша кандидатура не подошла на позицию <strong>${jobTitle}</strong>. Мы рекомендуем следить за нашими вакансиями — возможно, в будущем появится позиция, которая подойдёт лучше.</p>
<p>Желаем успехов!</p>
<p>С уважением,<br/>Команда NVS</p>`,
    },
    { logPrefix: '[screen-candidate]' }
  )
}

export async function screenCandidate(candidateId: string): Promise<void> {
  const supabase = getSupabaseAdmin()

  const { data, error: fetchError } = await supabase
    .from('candidates')
    .select('*, jobs(*)')
    .eq('id', candidateId)
    .single()

  if (fetchError || !data) {
    console.error('[screen-candidate] Failed to fetch candidate:', fetchError)
    return
  }

  const row = data as Candidate & { jobs: Job }
  const candidate: Candidate = {
    id: row.id,
    job_id: row.job_id,
    full_name: row.full_name,
    email: row.email,
    telegram: row.telegram,
    linkedin_url: row.linkedin_url,
    cv_url: row.cv_url,
    cv_text: row.cv_text,
    match_score: row.match_score,
    match_summary: row.match_summary,
    screening_result: row.screening_result ?? null,
    status: row.status,
    rejection_reason: row.rejection_reason,
    welcome_token: row.welcome_token,
    invited_at: row.invited_at,
    applied_at: row.applied_at,
    updated_at: row.updated_at,
    added_to_pool_at: row.added_to_pool_at ?? null,
    talent_pool_note: row.talent_pool_note ?? null,
  }
  const job: Job = row.jobs

  if (!candidate.cv_text) {
    console.warn('[screen-candidate] No CV text for candidate', candidateId, '— skipping auto-screening')
    return
  }

  await supabase
    .from('candidates')
    .update({ status: 'screening' })
    .eq('id', candidateId)

  let matchScore = 0
  let matchSummary: MatchSummary = {
    strengths: [],
    weaknesses: [],
    recommendation: '',
  }

  try {
    const rawText = await callAI(SCREENING_SYSTEM, buildPrompt(candidate, job))
    const start = rawText.indexOf('{')
    const end = rawText.lastIndexOf('}')
    if (start === -1 || end === -1 || end <= start) throw new Error('No JSON found')
    const parsed = JSON.parse(rawText.slice(start, end + 1)) as {
      match_score: number
      strengths: string[]
      weaknesses: string[]
      recommendation: string
    }

    matchScore = Math.min(100, Math.max(0, Math.round(parsed.match_score)))
    matchSummary = {
      strengths: parsed.strengths ?? [],
      weaknesses: parsed.weaknesses ?? [],
      recommendation: parsed.recommendation ?? '',
    }
  } catch (err) {
    console.error('[screen-candidate] AI parse failed:', err)
    await supabase
      .from('candidates')
      .update({ status: 'new' })
      .eq('id', candidateId)
    return
  }

  const passed = matchScore >= PASS_THRESHOLD

  await supabase
    .from('candidates')
    .update({
      match_score: matchScore,
      match_summary: matchSummary,
      status: passed ? 'interview' : 'rejected',
      rejection_reason: passed
        ? null
        : 'AI-скрининг: недостаточное соответствие требованиям',
    })
    .eq('id', candidateId)

  if (!passed) {
    await sendRejectionEmail(candidate.email, candidate.full_name, job.title).catch(
      (err) => console.error('[screen-candidate] Failed to send rejection email:', err)
    )
  }
}
