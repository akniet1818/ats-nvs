import { NextRequest, NextResponse } from 'next/server'
import { triggerOnboarding } from '@/lib/onboarding'

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { candidate_id: string; offer_id: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { candidate_id, offer_id } = body
  if (!candidate_id || !offer_id) {
    return NextResponse.json({ data: null, error: 'candidate_id and offer_id are required' }, { status: 400 })
  }

  await triggerOnboarding(candidate_id, offer_id)
  return NextResponse.json({ data: { ok: true }, error: null })
}
