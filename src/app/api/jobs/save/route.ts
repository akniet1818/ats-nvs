import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { JobFormInput, GeneratedJobContent, ApiResponse } from '@/types/job'

interface SaveJobBody extends JobFormInput {
  generated_content: GeneratedJobContent
  raw_prompt_used: string
}

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse<{ id: string }>>> {
  let body: SaveJobBody

  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  const { generated_content, raw_prompt_used, ...formFields } = body

  const { data, error } = await getSupabaseAdmin()
    .from('jobs')
    .insert({
      title: formFields.title,
      grade: formFields.grade,
      stack: formFields.stack,
      experience_years: formFields.experience_years,
      department: formFields.department,
      employment_type: formFields.employment_type,
      status: 'draft',
      generated_content,
      raw_prompt_used,
    })
    .select('id')
    .single()

  if (error) {
    return NextResponse.json({ data: null, error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data: { id: data.id }, error: null })
}
