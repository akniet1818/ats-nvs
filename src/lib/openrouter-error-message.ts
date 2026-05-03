type OpenRouterErrorJson = {
  error?: {
    message?: string
    code?: number
    metadata?: { raw?: string; provider_name?: string }
  }
  user_id?: string
}

/**
 * Turn OpenRouter JSON error bodies into a short message for the UI (no user_id, no nested dump).
 */
export function humanizeOpenRouterError(status: number, responseBody: string): string {
  const trimmed = responseBody.trim()
  let parsed: OpenRouterErrorJson | null = null
  try {
    parsed = JSON.parse(trimmed) as OpenRouterErrorJson
  } catch {
    /* plain text body */
  }

  const metaRaw = parsed?.error?.metadata?.raw?.trim()
  const errMsg = parsed?.error?.message?.trim()

  if (status === 429) {
    if (metaRaw) {
      return metaRaw
    }
    return 'Слишком много запросов к AI. Подождите минуту или подключите свой ключ в OpenRouter: openrouter.ai/settings/integrations'
  }

  if (metaRaw) {
    return metaRaw.length > 500 ? `${metaRaw.slice(0, 497)}…` : metaRaw
  }
  if (errMsg && errMsg !== 'Provider returned error') {
    return errMsg.length > 500 ? `${errMsg.slice(0, 497)}…` : errMsg
  }

  if (trimmed && trimmed.length < 400 && !trimmed.startsWith('{')) {
    return trimmed
  }

  return `Ошибка AI (HTTP ${status}). Попробуйте позже.`
}
