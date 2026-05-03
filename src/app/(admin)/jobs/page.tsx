import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { Job } from '@/types/job'
import JobsClient from './JobsClient'

export default async function JobsPage() {
  const { data } = await getSupabaseAdmin()
    .from('jobs')
    .select('id, title, grade, department, employment_type, status, created_at, stack')
    .order('created_at', { ascending: false })

  const jobs = (data ?? []) as Job[]

  return <JobsClient jobs={jobs} />
}
