/**
 * Pulls the education block from plain CV text using section headers only (no AI).
 * Works with common RU/EN resume layouts.
 */

const EDUCATION_HEADER = [
  /^образование\s*:?\s*$/i,
  /^высшее образование\s*:?\s*$/i,
  /^education\s*:?\s*$/i,
  /^EDUCATION\s*:?\s*$/,
  /^academic(\s+(background|history|qualifications?))?\s*:?\s*$/i,
  /^учёба\s*:?\s*$/i,
  /^учеба\s*:?\s*$/i,
  /^training(\s+and\s+certifications?)?\s*:?\s*$/i,
  /^квалификация\s*:?\s*$/i,
]

/** Next major sections — line must look like a standalone header (short or title case). */
const NEXT_SECTION_HEADER = [
  /^опыт работы\s*:?\s*$/i,
  /^профессиональный опыт\s*:?\s*$/i,
  /^experience\s*:?\s*$/i,
  /^work experience\s*:?\s*$/i,
  /^employment\s*:?\s*$/i,
  /^career\s*:?\s*$/i,
  /^skills?\s*:?\s*$/i,
  /^навыки\s*:?\s*$/i,
  /^технические навыки\s*:?\s*$/i,
  /^projects?\s*:?\s*$/i,
  /^проекты\s*:?\s*$/i,
  /^certifications?\s*:?\s*$/i,
  /^сертификаты\s*:?\s*$/i,
  /^languages?\s*:?\s*$/i,
  /^языки\s*:?\s*$/i,
  /^summary\s*:?\s*$/i,
  /^обо мне\s*:?\s*$/i,
  /^about\s*:?\s*$/i,
  /^контакты\s*:?\s*$/i,
  /^contacts?\s*:?\s*$/i,
  /^дополнительно\s*:?\s*$/i,
  /^awards?\s*:?\s*$/i,
  /^публикации\s*:?\s*$/i,
]

function isEducationHeader(line: string): boolean {
  const t = line.trim()
  if (!t) return false
  return EDUCATION_HEADER.some((re) => re.test(t))
}

function isNextSectionHeader(line: string): boolean {
  const t = line.trim()
  if (!t) return false
  return NEXT_SECTION_HEADER.some((re) => re.test(t))
}

export function extractEducationSectionFromCvText(fullText: string): string | null {
  const normalized = fullText.replace(/\r\n/g, '\n').trim()
  if (!normalized) return null

  const lines = normalized.split('\n')
  let startContent = -1

  for (let i = 0; i < lines.length; i++) {
    if (isEducationHeader(lines[i])) {
      startContent = i + 1
      break
    }
  }

  if (startContent === -1) return null

  const out: string[] = []
  for (let j = startContent; j < lines.length; j++) {
    const raw = lines[j]
    if (isNextSectionHeader(raw)) break
    out.push(raw)
  }

  const block = out.join('\n').trim()
  return block.length > 0 ? block : null
}
