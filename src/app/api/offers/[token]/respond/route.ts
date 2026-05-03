import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { triggerOnboarding } from '@/lib/onboarding'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
): Promise<NextResponse> {
  const { token } = await params

  let body: { decision: 'accepted' | 'rejected' }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { decision } = body
  if (decision !== 'accepted' && decision !== 'rejected') {
    return NextResponse.json({ data: null, error: 'decision must be accepted or rejected' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const { data: offer, error: fetchErr } = await supabase
    .from('offers')
    .select('id, candidate_id, status')
    .eq('token', token)
    .maybeSingle()

  if (fetchErr || !offer) {
    return NextResponse.json({ data: null, error: 'Offer not found' }, { status: 404 })
  }

  if (offer.status !== 'sent') {
    return NextResponse.json({ data: null, error: 'Offer already responded to' }, { status: 400 })
  }

  const { error: updateErr } = await supabase
    .from('offers')
    .update({ status: decision, responded_at: new Date().toISOString() })
    .eq('id', offer.id)

  if (updateErr) {
    return NextResponse.json({ data: null, error: 'Failed to update offer' }, { status: 500 })
  }

  if (decision === 'accepted') {
    await supabase.from('candidates').update({ status: 'hired' }).eq('id', offer.candidate_id)
    triggerOnboarding(offer.candidate_id as string, offer.id as string).catch((err) =>
      console.error('[offers/respond] onboarding error:', err)
    )
  } else {
    await supabase.from('candidates').update({ status: 'rejected' }).eq('id', offer.candidate_id)
  }

  return NextResponse.json({ data: { status: decision }, error: null })
}
