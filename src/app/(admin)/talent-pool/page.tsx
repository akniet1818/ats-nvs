import { getSupabaseAdmin } from '@/lib/supabase/server'
import TalentPoolView from './TalentPoolView'
import type { Candidate } from '@/types/candidate'

type Row = Candidate & { jobs?: { id: string; title: string } | null }

export default async function TalentPoolPage() {
  const { data } = await getSupabaseAdmin()
    .from('candidates')
    .select('*, jobs(id, title)')
    .in('status', ['talent_pool', 'reserve'])
    .order('applied_at', { ascending: false })

  return <TalentPoolView rows={(data ?? []) as Row[]} />
}
