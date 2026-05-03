import { getSupabaseAdmin } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Candidate, ScreeningResult } from '@/types/candidate'
import type { Job } from '@/types/job'
import type { Interview, TestAssignment } from '@/types/interview'
import type { Offer } from '@/types/offer'
import CandidateDetailClient from './CandidateDetailClient'
import CandidateTestSection from './CandidateTestSection'
import InterviewSection from '@/components/interviews/InterviewSection'
import WelcomeCallCard from '@/components/candidates/WelcomeCallCard'
import { getCandidateCvPlainText } from '@/lib/candidate-cv-text'
import { extractEducationSectionFromCvText } from '@/lib/cv-extract-education'

interface Props {
  params: Promise<{ id: string }>
}

export default async function CandidateDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = getSupabaseAdmin()

  const [candidateResult, interviewsResult, testResult, welcomeCallResult, offerResult] = await Promise.all([
    supabase
      .from('candidates')
      .select('*, jobs(id, title, grade, generated_content, stack, experience_years)')
      .eq('id', id)
      .single(),
    supabase
      .from('interviews')
      .select('*')
      .eq('candidate_id', id)
      .order('scheduled_at', { ascending: true }),
    supabase
      .from('test_assignments')
      .select('*')
      .eq('candidate_id', id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('interviews')
      .select('id, status, scheduled_at, meet_link, join_token_interviewer, daily_room_url, ai_summary')
      .eq('candidate_id', id)
      .eq('type', 'welcome_call')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('offers')
      .select('id, status, start_date, ip_required, token, sent_at, responded_at')
      .eq('candidate_id', id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  if (candidateResult.error || !candidateResult.data) notFound()

  const candidate = candidateResult.data as Candidate & {
    jobs: Pick<Job, 'id' | 'title' | 'grade' | 'generated_content' | 'stack' | 'experience_years'> | null
  }

  // Fetch sibling candidates for prev/next navigation
  let prevId: string | null = null
  let nextId: string | null = null
  let positionLabel = ''

  if (candidate.job_id) {
    const { data: siblings } = await supabase
      .from('candidates')
      .select('id')
      .eq('job_id', candidate.job_id)
      .neq('status', 'rejected')
      .order('applied_at', { ascending: false })

    if (siblings) {
      const idx = siblings.findIndex((s) => s.id === id)
      if (idx !== -1) {
        prevId = siblings[idx - 1]?.id ?? null
        nextId = siblings[idx + 1]?.id ?? null
        positionLabel = `${idx + 1} из ${siblings.length}`
      }
    }
  }

  const interviews = (interviewsResult.data ?? []) as Interview[]
  const testAssignment = testResult.data as TestAssignment | null
  const latestOffer = offerResult.data as Pick<Offer, 'id' | 'status' | 'start_date' | 'ip_required' | 'token' | 'sent_at' | 'responded_at'> | null
  const welcomeCallInterview = welcomeCallResult.data as {
    id: string
    status: 'invited' | 'scheduled' | 'live' | 'completed' | 'cancelled'
    scheduled_at: string | null
    meet_link: string | null
    join_token_interviewer: string | null
    daily_room_url: string | null
    ai_summary: {
      summary: string
      green_flags: string[]
      red_flags: string[]
      recommendation: 'proceed' | 'maybe' | 'pass'
      reasoning: string
    } | null
  } | null

  let cvSignedUrl: string | null = null
  if (candidate.cv_url) {
    const { data: signedData } = await supabase.storage
      .from('cvs')
      .createSignedUrl(candidate.cv_url, 3600)
    cvSignedUrl = signedData?.signedUrl ?? null
  }

  const screeningResult = candidate.screening_result as ScreeningResult | null

  const cvPlainText = await getCandidateCvPlainText(candidate.id, candidate.cv_text, candidate.cv_url)
  const educationFromCv = cvPlainText ? extractEducationSectionFromCvText(cvPlainText) : null

  const welcomeCallSection = candidate.invited_at ? (
    <WelcomeCallCard
      candidateId={candidate.id}
      welcomeToken={candidate.welcome_token ?? null}
      invitedAt={candidate.invited_at}
      telegram={candidate.telegram}
      interview={welcomeCallInterview}
    />
  ) : null

  const testSection =
    (candidate.status === 'interview' || candidate.status === 'test') && candidate.jobs ? (
      <CandidateTestSection
        candidateId={candidate.id}
        jobId={candidate.jobs.id}
        testAssignment={testAssignment}
      />
    ) : null

  return (
    <CandidateDetailClient
      candidate={candidate}
      prevId={prevId}
      nextId={nextId}
      positionLabel={positionLabel}
      cvSignedUrl={cvSignedUrl}
      screeningResult={screeningResult}
      educationFromCv={educationFromCv}
      welcomeCallSection={welcomeCallSection}
      interviewSection={<InterviewSection interviews={interviews} />}
      testSection={testSection}
      latestOffer={latestOffer}
    />
  )
}
