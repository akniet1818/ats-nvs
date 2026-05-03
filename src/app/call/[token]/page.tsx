import { getSupabaseAdmin } from '@/lib/supabase/server'
import CallClient from './CallClient'
import type { WelcomeCallInterview } from '@/types/welcome-call'

interface Props {
  params: Promise<{ token: string }>
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Almaty',
  })
}

export default async function CallPage({ params }: Props) {
  const { token } = await params
  const supabase = getSupabaseAdmin()

  const { data: byCandidate } = await supabase
    .from('interviews')
    .select('*, candidates(full_name, email, match_score), jobs(title)')
    .eq('join_token_candidate', token)
    .maybeSingle()

  const { data: byInterviewer } = !byCandidate
    ? await supabase
        .from('interviews')
        .select('*, candidates(full_name, email, match_score), jobs(title)')
        .eq('join_token_interviewer', token)
        .maybeSingle()
    : { data: null }

  const row = byCandidate ?? byInterviewer

  if (!row) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-3xl font-bold text-white mb-3">Ссылка недействительна</p>
          <p className="text-gray-400">Эта страница не найдена или срок ссылки истёк.</p>
        </div>
      </div>
    )
  }

  const role: 'candidate' | 'interviewer' = byCandidate ? 'candidate' : 'interviewer'
  const interview = row as WelcomeCallInterview

  // Set status to 'live' when interviewer opens the call page
  if (role === 'interviewer' && interview.status === 'scheduled') {
    const supabaseAdmin = getSupabaseAdmin()
    await supabaseAdmin.from('interviews').update({ status: 'live' }).eq('id', interview.id)
    interview.status = 'live'
  }
  const candidate = (Array.isArray(row.candidates) ? row.candidates[0] : row.candidates) as {
    full_name: string
    email: string
    match_score: number | null
  } | null
  const job = (Array.isArray(row.jobs) ? row.jobs[0] : row.jobs) as { title: string } | null

  const candidateName = candidate?.full_name ?? '—'
  const jobTitle = job?.title ?? 'NVS'
  const scheduledStr = interview.scheduled_at ? formatDateTime(interview.scheduled_at) : '—'

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white flex flex-col">
      {/* Top bar */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-[#1E1E1E]">
        <div className="flex items-center gap-4">
          <span className="text-lg font-bold tracking-tight">NVS</span>
          <span className="text-gray-600">|</span>
          <span className="text-sm text-gray-300">{jobTitle}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-400">{scheduledStr}</span>
          {interview.duration_minutes && (
            <span className="text-xs bg-[#1E1E1E] text-gray-400 px-2 py-1 rounded-full">
              {interview.duration_minutes} мин
            </span>
          )}
        </div>
      </div>

      <CallClient
        interview={interview}
        role={role}
        candidateName={candidateName}
        candidateScore={candidate?.match_score ?? null}
        jobTitle={jobTitle}
      />

      {/* Bottom fallback */}
      {interview.meeting_url && (
        <div className="shrink-0 flex items-center justify-center gap-2 py-3 border-t border-[#1E1E1E] text-xs text-gray-600">
          Проблемы с подключением?{' '}
          <a
            href={interview.meeting_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-white underline transition-colors"
          >
            Войти через Google Meet →
          </a>
        </div>
      )}
    </div>
  )
}
