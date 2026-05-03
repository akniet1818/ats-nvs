import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function POST(_req: Request, { params }: RouteContext) {
  const { id } = await params
  const supabase = getSupabaseAdmin()

  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .select('id, status')
    .eq('id', id)
    .single()

  if (jobError || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  if (job.status !== 'closed') {
    return NextResponse.json({ error: 'Job is not closed' }, { status: 400 })
  }

  const { error: updateError } = await supabase
    .from('jobs')
    .update({ status: 'active', is_published: true, closed_at: null })
    .eq('id', id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ reopened: true })
}
