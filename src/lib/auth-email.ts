/**
 * HR login is restricted by email domain. Default: nvs.team only.
 * For local/staging access, set AUTH_ALLOWED_EMAIL_DOMAINS=nvs.team,yourdomain.com
 * (comma-separated, no @ prefix).
 */
export function getAllowedAuthEmailDomains(): string[] {
  const raw = process.env.AUTH_ALLOWED_EMAIL_DOMAINS?.trim()
  if (!raw) return ['nvs.team']
  return raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
}

export function isAllowedAuthEmail(email: string | undefined | null): boolean {
  if (!email) return false
  const lower = email.toLowerCase()
  return getAllowedAuthEmailDomains().some((d) => lower.endsWith(`@${d}`))
}

export function formatAllowedDomainsHint(domains: string[]): string {
  return domains.map((d) => `@${d}`).join(', ')
}

export function emailMatchesAllowedDomains(email: string, domains: string[]): boolean {
  const e = email.toLowerCase().trim()
  return domains.some((d) => e.endsWith(`@${d}`))
}
