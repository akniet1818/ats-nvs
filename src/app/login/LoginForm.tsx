'use client'

import { useState } from 'react'
import { createBrowserSupabaseClient } from '@/lib/supabase/browser'
import { emailMatchesAllowedDomains, formatAllowedDomainsHint } from '@/lib/auth-email'

interface Props {
  next?: string
  allowedDomains: string[]
  authError?: 'domain' | 'invalid_link'
}

function initialAuthMessage(
  authError: Props['authError'],
  allowedDomains: string[]
): string | null {
  if (authError === 'domain') {
    return `Доступ разрешён только для: ${formatAllowedDomainsHint(allowedDomains)}`
  }
  if (authError === 'invalid_link') {
    return 'Ссылка входа недействительна или устарела. Запросите новую ссылку ниже.'
  }
  return null
}

export default function LoginForm({ next, allowedDomains, authError }: Props) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(initialAuthMessage(authError, allowedDomains))
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!emailMatchesAllowedDomains(email, allowedDomains)) {
      setError(`Укажите email с одним из доменов: ${formatAllowedDomainsHint(allowedDomains)}`)
      return
    }

    setLoading(true)
    const supabase = createBrowserSupabaseClient()
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next ?? '/candidates')}`

    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    })

    setLoading(false)

    if (signInError) {
      setError(signInError.message)
      return
    }

    setSent(true)
  }

  if (sent) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <div className="mb-8">
            <span className="text-xl font-bold tracking-tight text-white">NVS</span>
            <span className="text-gray-500 text-sm ml-2">HR System</span>
          </div>
          <div className="bg-[#1A1A1A] rounded-2xl p-8">
            <div className="text-4xl mb-4">📬</div>
            <h2 className="text-white font-semibold text-lg mb-2">Проверьте почту</h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              Мы отправили ссылку для входа на{' '}
              <span className="text-white font-medium">{email}</span>.
              Перейдите по ней, чтобы войти в систему.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <span className="text-xl font-bold tracking-tight text-white">NVS</span>
          <span className="text-gray-500 text-sm ml-2">HR System</span>
        </div>

        <div className="bg-[#1A1A1A] rounded-2xl p-8">
          <h1 className="text-white font-semibold text-lg mb-1">Войти в систему</h1>
          <p className="text-gray-500 text-sm mb-6">Введите корпоративный email для входа</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={allowedDomains[0] ? `you@${allowedDomains[0]}` : 'email'}
                required
                autoComplete="email"
                autoFocus
                className={`w-full bg-[#0F0F0F] border rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 outline-none transition-colors focus:border-white/30 ${
                  error ? 'border-red-500/60' : 'border-white/10'
                }`}
              />
              {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-white text-black font-semibold py-3 rounded-xl text-sm hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Отправка...' : 'Получить ссылку для входа'}
            </button>
          </form>
        </div>

        <p className="text-center text-gray-600 text-xs mt-6">
          Доступ только для команды NVS
        </p>
      </div>
    </div>
  )
}
