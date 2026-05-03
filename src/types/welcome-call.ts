export interface WelcomeCallInterview {
  id: string
  candidate_id: string
  job_id: string
  type: string
  status: 'invited' | 'scheduled' | 'live' | 'completed' | 'cancelled'
  scheduled_at: string | null
  duration_minutes: number
  calendly_event_uri: string | null
  meeting_url: string | null
  daily_room_url: string | null
  daily_room_name: string | null
  join_token_candidate: string | null
  join_token_interviewer: string | null
  interviewer: string | null
  interviewer_role: string | null
  interviewer_photo_url: string | null
  interviewer_slack_id: string | null
  transcript: string | null
  summary: WelcomeCallSummary | null
  created_at: string
}

export interface WelcomeCallSummary {
  summary: string
  green_flags: string[]
  red_flags: string[]
  recommendation: 'proceed' | 'maybe' | 'pass'
  reasoning: string
}
