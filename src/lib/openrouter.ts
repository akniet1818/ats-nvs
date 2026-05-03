import { humanizeOpenRouterError } from '@/lib/openrouter-error-message'

export async function callAI(
  systemPrompt: string,
  userPrompt: string,
  retries = 3,
): Promise<string> {
  const anthropicKey = process.env.ANTHROPIC_API_KEY
  if (anthropicKey && anthropicKey !== 'your-key-here') {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    const client = new Anthropic({ apiKey: anthropicKey })
    const msg = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })
    const block = msg.content[0]
    return block.type === 'text' ? block.text : ''
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://hr.nvs.team',
        'X-Title': 'NVS HR System',
      },
      body: JSON.stringify({
        model: 'anthropic/claude-sonnet-4-5',
        max_tokens: 2000,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    })

    if (res.status === 429) {
      const waitMs = attempt * 2000
      console.warn(`[openrouter] rate limited. Attempt ${attempt}/${retries}. Waiting ${waitMs}ms...`)
      await new Promise((resolve) => setTimeout(resolve, waitMs))
      continue
    }

    if (!res.ok) {
      const errBody = await res.text()
      throw new Error(humanizeOpenRouterError(res.status, errBody))
    }

    const data = await res.json() as { choices?: { message?: { content?: string } }[] }
    return data.choices?.[0]?.message?.content ?? ''
  }

  throw new Error('OpenRouter: all retries exhausted')
}
