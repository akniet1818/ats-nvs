import { getSupabaseAdmin } from '@/lib/supabase/server'
import Link from 'next/link'
import type { Interview, InterviewType, InterviewStatus } from '@/types/interview'
import type { Candidate } from '@/types/candidate'

const TYPE_LABELS: Record<InterviewType, string> = {
  welcome_call: 'Велком кол',
  tech_interview: 'Тех интервью',
  test_defence: 'Защита',
}

const STATUS_LABELS: Record<InterviewStatus, string> = {
  scheduled: 'Запланировано',
  completed: 'Завершено',
  cancelled: 'Отменено',
  no_show: 'Не явился',
}

const STATUS_COLORS: Record<InterviewStatus, string> = {
  scheduled: 'bg-yellow-50 text-yellow-700',
  completed: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-600',
  no_show: 'bg-red-50 text-red-600',
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default async function InterviewsPage() {
  const { data } = await getSupabaseAdmin()
    .from('interviews')
    .select('*, candidates(id, full_name, email)')
    .order('scheduled_at', { ascending: false })

  const interviews = (data ?? []) as (Interview & {
    candidates: Pick<Candidate, 'id' | 'full_name' | 'email'> | null
  })[]

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-bold mb-6">Интервью</h1>

      {interviews.length === 0 ? (
        <p className="text-sm text-gray-400">Интервью пока нет. Они появятся здесь после бронирования через Calendly.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {interviews.map((interview) => (
            <div
              key={interview.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white px-4 py-3"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full whitespace-nowrap">
                  {TYPE_LABELS[interview.type]}
                </span>
                <div className="flex flex-col min-w-0">
                  {interview.candidates ? (
                    <Link
                      href={`/candidates/${interview.candidates.id}`}
                      className="text-sm font-medium hover:underline truncate"
                    >
                      {interview.candidates.full_name}
                    </Link>
                  ) : (
                    <span className="text-sm text-gray-400">—</span>
                  )}
                  <span className="text-xs text-gray-400">
                    {interview.scheduled_at ? formatDateTime(interview.scheduled_at) : '—'}
                    {interview.interviewer ? ` · ${interview.interviewer}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[interview.status]}`}>
                  {STATUS_LABELS[interview.status]}
                </span>
                {interview.meeting_url && interview.status === 'scheduled' && (
                  <a
                    href={interview.meeting_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs border border-gray-200 rounded-md px-2.5 py-1 hover:bg-gray-50 transition-colors"
                  >
                    Войти
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
