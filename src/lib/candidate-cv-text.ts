import { getSupabaseAdmin } from '@/lib/supabase/server'

/**
 * Returns plain text from candidate.cv_text, or extracts from PDF in storage and optionally caches to DB.
 */
export async function getCandidateCvPlainText(
  candidateId: string,
  cvText: string | null | undefined,
  cvUrl: string | null | undefined
): Promise<string> {
  const existing = cvText?.trim()
  if (existing) return existing

  if (!cvUrl) return ''

  const supabase = getSupabaseAdmin()
  try {
    const { data: fileData, error: dlErr } = await supabase.storage.from('cvs').download(cvUrl)
    if (dlErr || !fileData) {
      console.warn('[candidate-cv-text] download failed:', dlErr?.message)
      return ''
    }
    const buffer = Buffer.from(await fileData.arrayBuffer())
    const { extractText } = await import('unpdf')
    const { text } = await extractText(new Uint8Array(buffer))
    const joined = text.join('\n').trim()
    if (!joined) return ''

    await supabase.from('candidates').update({ cv_text: joined }).eq('id', candidateId)

    return joined
  } catch (err) {
    console.warn('[candidate-cv-text] extract failed:', err)
    return ''
  }
}
