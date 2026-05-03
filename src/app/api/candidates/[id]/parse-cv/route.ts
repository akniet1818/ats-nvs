import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { parseCandidateCV } from '@/lib/parse-candidate-cv'
import type { ParsedCV } from '@/lib/parse-candidate-cv'

export type { ParsedCV }

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params
  const supabase = getSupabaseAdmin()

  const { data: candidate, error: dbErr } = await supabase
    .from('candidates')
    .select('parsed_cv, cv_text')
    .eq('id', id)
    .maybeSingle()

  if (dbErr) {
    console.error('[parse-cv] db error:', dbErr)
    return NextResponse.json({ data: null, error: dbErr.message }, { status: 500 })
  }

  if (!candidate) {
    return NextResponse.json({ data: null, error: 'Candidate not found' }, { status: 404 })
  }

  if (candidate.parsed_cv) {
    return NextResponse.json({ data: candidate.parsed_cv as ParsedCV, error: null })
  }

  if (!candidate.cv_text) {
    return NextResponse.json({ data: null, error: 'No CV text available' }, { status: 400 })
  }

  const result = await parseCandidateCV(id)

  if (!result.ok) {
    return NextResponse.json({ data: null, error: result.error ?? 'AI parsing failed' }, { status: 500 })
  }

  const { data: updated } = await supabase
    .from('candidates')
    .select('parsed_cv')
    .eq('id', id)
    .maybeSingle()

  if (!updated?.parsed_cv) {
    return NextResponse.json({ data: null, error: 'AI parsing failed' }, { status: 500 })
  }

  return NextResponse.json({ data: updated.parsed_cv as ParsedCV, error: null })
}
