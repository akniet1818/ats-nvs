export type InterviewType = 'welcome_call' | 'tech_interview' | 'test_defence'
export type InterviewStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show'

export interface InterviewSummary {
  key_points: string[]
  red_flags: string[]
  strengths_observed: string[]
  candidate_impression: string
  energy_level: 'high' | 'medium' | 'low'
  communication_score: number
  recommendation: 'proceed_to_tech' | 'send_test' | 'reject' | 'on_hold'
  recommendation_reason: string
  next_step: string
}

export interface Interview {
  id: string
  candidate_id: string
  job_id: string
  type: InterviewType
  scheduled_at: string
  calendly_event_uri: string | null
  meeting_url: string | null
  interviewer: string | null
  transcript: string | null
  summary: InterviewSummary | null
  status: InterviewStatus
  created_at: string
}

export type TestAssignmentStatus = 'sent' | 'submitted' | 'evaluated' | 'expired'
export type SentVia = 'telegram' | 'email' | 'both'

export interface TestAssignment {
  id: string
  candidate_id: string
  job_id: string
  title: string
  description: string
  deadline: string
  sent_via: SentVia
  submitted_at: string | null
  submission_url: string | null
  evaluator_notes: string | null
  status: TestAssignmentStatus
  created_at: string
}
