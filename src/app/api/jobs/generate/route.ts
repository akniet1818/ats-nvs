import { NextRequest, NextResponse } from 'next/server'
import { generateJobContent, buildJobPrompt } from '@/lib/gemini'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { JobFormInput, GeneratedJobContent, ApiResponse } from '@/types/job'

export async function POST(req: NextRequest): Promise<NextResponse<ApiResponse<GeneratedJobContent & { raw_prompt: string }>>> {
  let input: JobFormInput

  try {
    input = await req.json()
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid request body' }, { status: 400 })
  }

  if (!input.title || !input.grade || !input.employment_type) {
    return NextResponse.json({ data: null, error: 'Missing required fields' }, { status: 400 })
  }

  const [{ data: matchedTemplates }, { data: recentTemplates }] = await Promise.all([
    getSupabaseAdmin()
      .from('job_templates')
      .select('title, grade, content, stack')
      .or(`grade.eq.${input.grade},stack.ov.{${input.stack.join(',')}}`)
      .limit(3),
    getSupabaseAdmin()
      .from('job_templates')
      .select('title, grade, content, stack')
      .order('created_at', { ascending: false })
      .limit(3),
  ])

  const matched = matchedTemplates ?? []
  const templates = matched.length >= 2 ? matched : (recentTemplates ?? [])

  const prompt = buildJobPrompt(input, templates)

  let content: GeneratedJobContent
  try {
    const raw = await generateJobContent(prompt)
    const clean = raw.replace(/```json|```/g, '').trim()
    content = JSON.parse(clean) as GeneratedJobContent
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate content'
    return NextResponse.json({ data: null, error: message }, { status: 500 })
  }

  return NextResponse.json({ data: { ...content, raw_prompt: prompt }, error: null })
}
