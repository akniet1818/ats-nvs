import type { CreateEmailOptions, CreateEmailRequestOptions, CreateEmailResponse } from 'resend'

const RESEND_QUOTA_ERROR_NAMES = new Set([
  'rate_limit_exceeded',
  'daily_quota_exceeded',
  'monthly_quota_exceeded',
])

export function isResendQuotaError(error: CreateEmailResponse['error']): boolean {
  return error != null && RESEND_QUOTA_ERROR_NAMES.has(error.name)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Sends one transactional email via Resend with one retry on transient rate limits.
 * Logs quota/rate-limit errors with actionable hints (domain verification, plan, wait).
 */
export async function sendResendEmail(
  apiKey: string,
  payload: CreateEmailOptions,
  options?: { request?: CreateEmailRequestOptions; logPrefix?: string }
): Promise<CreateEmailResponse> {
  const { Resend } = await import('resend')
  const resend = new Resend(apiKey)
  const logPrefix = options?.logPrefix ?? '[resend]'
  const req = options?.request ?? {}

  // In dev, redirect all outbound mail to the override address
  const devTo = process.env.RESEND_DEV_TO
  const effectivePayload = devTo ? { ...payload, to: devTo } : payload

  let result = await resend.emails.send(effectivePayload, req)

  if (result.error?.name === 'rate_limit_exceeded') {
    const delayMs = 4000
    console.warn(`${logPrefix} rate_limit_exceeded, retrying after ${delayMs}ms`)
    await sleep(delayMs)
    result = await resend.emails.send(effectivePayload, req)
  }

  if (result.error) {
    if (isResendQuotaError(result.error)) {
      console.error(
        `${logPrefix} Resend ${result.error.name}: ${result.error.message}. ` +
          'Verify your sending domain at resend.com, upgrade the plan if needed, or wait for the quota window to reset.'
      )
    } else {
      console.error(`${logPrefix} Resend ${result.error.name}: ${result.error.message}`)
    }
  }

  return result
}
