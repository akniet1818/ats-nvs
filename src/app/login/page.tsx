import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getAllowedAuthEmailDomains, isAllowedAuthEmail } from '@/lib/auth-email'
import LoginForm from './LoginForm'

interface Props {
  searchParams: Promise<{ next?: string; error?: string }>
}

export default async function LoginPage({ searchParams }: Props) {
  const { next, error } = await searchParams

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user && isAllowedAuthEmail(user.email)) {
    redirect(next ?? '/candidates')
  }

  const allowedDomains = getAllowedAuthEmailDomains()
  const authError =
    error === 'domain' ? 'domain' : error === 'invalid_link' ? 'invalid_link' : undefined

  return <LoginForm next={next} allowedDomains={allowedDomains} authError={authError} />
}
