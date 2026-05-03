import { callAI } from './openrouter'
import type { JobFormInput } from '@/types/job'

export const SYSTEM_PROMPT = `You are an HR specialist at NVS (Nomad Venture Studio) — a product IT company based in Astana, Kazakhstan.
NVS builds digital products in education, career, and AI. The team is young, fast-moving, no bureaucracy.
Core values: ownership, speed, direct communication, technical excellence, no bullshit.

Your job is to write job postings in TWO languages: Russian and English.
Be specific and direct. No corporate clichés, no fluff, no vague abstractions.

When returning JSON — return only valid JSON. No markdown fences, no preamble, no explanation.`

export function buildJobPrompt(
  input: JobFormInput,
  templates: { title: string; grade: string; content: string }[]
): string {
  const examples =
    templates.length > 0
      ? templates
          .map((t, i) => `[EXAMPLE ${i + 1} — ${t.title}, ${t.grade}]\n${t.content}`)
          .join('\n\n---\n\n')
      : '[No examples available — generate based on NVS values and the parameters below]'

  return `Here are real examples of our past job postings. Study the tone, structure, and style — your output must match this voice.

---

${examples}

---

Now generate a new job posting for NVS with these parameters:

Role: ${input.title}
Grade: ${input.grade}
Stack / tools: ${input.stack.join(', ')}
Experience: ${input.experience_years}+ years
Department: ${input.department}
Employment type: ${input.employment_type}

Rules:
- "About us" — 2–3 sentences max, who we are and what we build, no hype
- Requirements — specific to the stack and grade above, not generic
- Responsibilities — real day-to-day tasks, not abstract duties
- Nice to have — 3–5 genuine bonuses, not disguised requirements
- No corporate buzzwords, no filler

Return ONLY this JSON, no markdown:
{
  "ru": {
    "description": "string",
    "requirements": ["string"],
    "responsibilities": ["string"],
    "nice_to_have": ["string"]
  },
  "en": {
    "description": "string",
    "requirements": ["string"],
    "responsibilities": ["string"],
    "nice_to_have": ["string"]
  }
}`
}

export async function generateJobContent(systemPrompt: string, userPrompt: string): Promise<string> {
  return callAI(systemPrompt, userPrompt)
}
