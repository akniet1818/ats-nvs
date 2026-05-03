import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { Candidate } from '@/types/candidate'
import CandidatesPageClient from '@/components/candidates/CandidatesPageClient'

interface Props {
  searchParams: Promise<{ job_id?: string; view?: string }>
}

export default async function CandidatesPage({ searchParams }: Props) {
  const { job_id, view } = await searchParams

  const baseQuery = () =>
    getSupabaseAdmin()
      .from('candidates')
      .select('*, jobs(id, title)')
      .order('applied_at', { ascending: false })

  const activeQuery = baseQuery()
    .not('status', 'in', '("rejected","talent_pool","hired")')
  const rejectedQuery = baseQuery().eq('status', 'rejected')

  if (job_id) {
    activeQuery.eq('job_id', job_id)
    rejectedQuery.eq('job_id', job_id)
  }

  const [activeResult, rejectedResult] = await Promise.all([activeQuery, rejectedQuery])

  const candidates = (activeResult.data ?? []) as (Candidate & { jobs?: { title: string } | null })[]
  const rejectedCandidates = (rejectedResult.data ?? []) as (Candidate & { jobs?: { title: string } | null })[]

  const initialView = view === 'table' ? 'table' : 'kanban'

  return (
    <main className="px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Candidates</h1>
      </div>

      <CandidatesPageClient
        initialCandidates={candidates}
        rejectedCandidates={rejectedCandidates}
        initialView={initialView}
      />
    </main>
  )
}
