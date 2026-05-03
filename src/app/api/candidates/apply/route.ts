import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import { screenCandidate } from '@/lib/screen-candidate'
import { parseCandidateCV } from '@/lib/parse-candidate-cv'
import type { ApiResponse } from '@/types/job'

export async function POST(
  req: NextRequest
): Promise<NextResponse<ApiResponse<{ id: string }>>> {
  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json(
      { data: null, error: 'Неверный формат запроса' },
      { status: 400 }
    )
  }

  const full_name = (formData.get('full_name') as string | null)?.trim()
  const email = (formData.get('email') as string | null)?.trim().toLowerCase()
  const job_id = (formData.get('job_id') as string | null)?.trim()
  const telegram = (formData.get('telegram') as string | null)?.trim() || null
  const linkedin_url = (formData.get('linkedin_url') as string | null)?.trim() || null
  const cvFile = formData.get('cv') as File | null

  if (!full_name || !email || !job_id || !telegram) {
    return NextResponse.json(
      { data: null, error: 'Заполните обязательные поля: имя, email, Telegram, вакансия' },
      { status: 400 }
    )
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { data: null, error: 'Некорректный email' },
      { status: 400 }
    )
  }

  if (!cvFile) {
    return NextResponse.json(
      { data: null, error: 'Прикрепите резюме в формате PDF' },
      { status: 400 }
    )
  }

  if (cvFile.type !== 'application/pdf') {
    return NextResponse.json(
      { data: null, error: 'Резюме должно быть в формате PDF' },
      { status: 400 }
    )
  }

  if (cvFile.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { data: null, error: 'Размер файла не должен превышать 5 МБ' },
      { status: 400 }
    )
  }

  // Duplicate check
  const { data: existing } = await getSupabaseAdmin()
    .from('candidates')
    .select('id')
    .eq('email', email)
    .eq('job_id', job_id)
    .maybeSingle()

  if (existing) {
    return NextResponse.json(
      { data: null, error: 'Вы уже подавали заявку на эту вакансию' },
      { status: 409 }
    )
  }

  const candidateId = randomUUID()
  const buffer = Buffer.from(await cvFile.arrayBuffer())
  const storagePath = `${job_id}/${candidateId}.pdf`

  // Upload CV to Supabase Storage
  const { error: uploadError } = await getSupabaseAdmin()
    .storage.from('cvs')
    .upload(storagePath, buffer, { contentType: 'application/pdf' })

  if (uploadError) {
    console.error('[apply] Storage upload failed:', uploadError)
    return NextResponse.json(
      { data: null, error: 'Ошибка загрузки файла. Попробуйте ещё раз.' },
      { status: 500 }
    )
  }

  // Extract PDF text
  let cvText: string | null = null
  try {
    const { extractText } = await import('unpdf')
    const { text } = await extractText(new Uint8Array(buffer))
    const extracted = text.join('\n').trim().slice(0, 10000)
    if (extracted.length > 0) cvText = extracted
  } catch (err) {
    console.warn('[apply] PDF text extraction failed:', err)
  }

  // Insert candidate
  const { error: insertError } = await getSupabaseAdmin()
    .from('candidates')
    .insert({
      id: candidateId,
      job_id,
      full_name,
      email,
      telegram,
      linkedin_url,
      cv_url: storagePath,
      cv_text: cvText,
      status: 'new',
    })

  if (insertError) {
    console.error('[apply] Insert failed:', insertError)
    return NextResponse.json(
      { data: null, error: 'Ошибка сохранения заявки. Попробуйте ещё раз.' },
      { status: 500 }
    )
  }

  // Fire screening + CV parse in background — don't await
  void screenCandidate(candidateId).catch((err) =>
    console.error('[apply] screenCandidate failed:', err)
  )
  void parseCandidateCV(candidateId).catch((err) =>
    console.error('[apply] parseCandidateCV failed:', err)
  )

  return NextResponse.json({ data: { id: candidateId }, error: null }, { status: 201 })
}
