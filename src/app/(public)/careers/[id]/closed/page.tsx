import { getSupabaseAdmin } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Job } from '@/types/job'

interface Props {
  params: Promise<{ id: string }>
}

export default async function ClosedJobPage({ params }: Props) {
  const { id } = await params

  const { data: job, error } = await getSupabaseAdmin()
    .from('jobs')
    .select('id, title, grade, department, closed_at')
    .eq('id', id)
    .in('status', ['closed'])
    .single()

  if (error || !job) notFound()

  const typedJob = job as Pick<Job, 'id' | 'title' | 'grade' | 'department' | 'closed_at'>

  return (
    <main className="max-w-2xl mx-auto px-4 py-20 flex flex-col items-center text-center gap-6">
      <div className="text-5xl">🔒</div>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-gray-900">{typedJob.title}</h1>
        <p className="text-sm text-gray-500">{typedJob.grade} · {typedJob.department}</p>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-base text-gray-700 font-medium">Эта вакансия закрыта</p>
        <p className="text-sm text-gray-500 max-w-sm">
          Набор на эту позицию завершён. Следите за нашими актуальными вакансиями — возможно, скоро появится подходящая для вас.
        </p>
      </div>
      {typedJob.closed_at && (
        <p className="text-xs text-gray-400">
          Закрыта {new Date(typedJob.closed_at).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      )}
      <a
        href={process.env.NEXT_PUBLIC_NVS_SITE_URL ?? '/'}
        className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
      >
        Смотреть открытые вакансии →
      </a>
    </main>
  )
}
