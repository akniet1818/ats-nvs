import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { OfferWithDetails } from '@/types/offer'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
): Promise<NextResponse> {
  const { token } = await params
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('offers')
    .select(`
      *,
      candidate:candidates(full_name, email, telegram),
      job:jobs(title, grade, employment_type)
    `)
    .eq('token', token)
    .maybeSingle()

  if (error) {
    console.error('[offers/token] db error:', error)
    return NextResponse.json({ data: null, error: 'Database error' }, { status: 500 })
  }

  if (!data) {
    return NextResponse.json({ data: null, error: 'Offer not found' }, { status: 404 })
  }

  return NextResponse.json({ data: data as OfferWithDetails, error: null })
}
