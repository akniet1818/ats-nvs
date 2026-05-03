import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params
  const supabase = getSupabaseAdmin()

  const { data: candidate } = await supabase
    .from('candidates')
    .select('cv_url')
    .eq('id', id)
    .single()

  if (!candidate?.cv_url) {
    return NextResponse.json({ data: null, error: 'No CV on file' }, { status: 404 })
  }

  const { data: signed } = await supabase.storage
    .from('cvs')
    .createSignedUrl(candidate.cv_url, 3600)

  if (!signed?.signedUrl) {
    return NextResponse.json({ data: null, error: 'Could not generate signed URL' }, { status: 500 })
  }

  return NextResponse.json({ data: signed.signedUrl, error: null })
}
