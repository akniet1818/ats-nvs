import { getSupabaseAdmin } from '@/lib/supabase/server'
import WelcomeContent from './WelcomeContent'

interface Props {
  params: Promise<{ token: string }>
}

export default async function WelcomePage({ params }: Props) {
  const { token } = await params
  const supabase = getSupabaseAdmin()

  const { data: candidate } = await supabase
    .from('candidates')
    .select('id, full_name, jobs(title, calendly_link, welcome_video_url)')
    .eq('welcome_token', token)
    .single()

  if (!candidate) {
    return <WelcomeContent variant="invalid" />
  }

  const job = (Array.isArray(candidate.jobs) ? candidate.jobs[0] : candidate.jobs) as {
    title: string
    calendly_link: string | null
    welcome_video_url: string | null
  } | null

  const firstName = candidate.full_name.split(' ')[0]
  const calendlyLink = (job?.calendly_link ?? process.env.NEXT_PUBLIC_CALENDLY_LINK ?? '') as string
  const videoUrl = job?.welcome_video_url ?? null

  return (
    <WelcomeContent
      variant="valid"
      firstName={firstName}
      jobTitle={job?.title ?? null}
      calendlyLink={calendlyLink}
      videoUrl={videoUrl}
    />
  )
}
