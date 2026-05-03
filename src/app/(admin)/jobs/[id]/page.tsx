import { getSupabaseAdmin } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Job, JobPublication } from '@/types/job'
import JobPageClient from './JobPageClient'
import JobActions from './JobActions'

interface Props {
  params: Promise<{ id: string }>
}

export default async function JobDetailPage({ params }: Props) {
  const { id } = await params

  const [jobResult, pubResult] = await Promise.all([
    getSupabaseAdmin().from('jobs').select('*').eq('id', id).single(),
    getSupabaseAdmin()
      .from('job_publications')
      .select('*')
      .eq('job_id', id)
      .order('created_at', { ascending: true }),
  ])

  if (jobResult.error || !jobResult.data) notFound()

  const job = jobResult.data as Job
  const publications = (pubResult.data ?? []) as JobPublication[]
  const applyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/careers/${job.id}`

  return (
    <main className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Link
          href="/jobs"
          className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          ← Вакансии
        </Link>
      </div>

      <JobPageClient job={job} applyUrl={applyUrl} initialPublications={publications} />
      <JobActions job={job} />
    </main>
  )
}
