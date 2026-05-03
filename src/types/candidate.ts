export type CandidateStatus =
  | 'new'
  | 'screening'
  | 'interview'
  | 'test'
  | 'offer'
  | 'hired'
  | 'rejected'
  | 'reserve'
  | 'invited'
  | 'talent_pool'

export interface MatchSummary {
  strengths: string[]
  weaknesses: string[]
  recommendation: string
}

export interface AnalysisStrength {
  point: string
  evidence: string
}

export interface AnalysisWeakness {
  point: string
  evidence: string
  cv_phrase: string | null
}

export interface ScoreIssue {
  label: string
  status: 'ok' | 'warning' | 'error'
  count: number
  detail: string
}

export interface ScoreCategory {
  score: number
  issues: ScoreIssue[]
}

export interface ScoreBreakdown {
  content: ScoreCategory
  sections: ScoreCategory
  ats_essentials: ScoreCategory
  tailoring: ScoreCategory
}

export interface ScreeningResult {
  match_score: number
  summary: string
  strengths: AnalysisStrength[]
  weaknesses: AnalysisWeakness[]
  recommendation: 'invite' | 'reserve' | 'reject'
  recommendation_reason: string
  score_breakdown?: ScoreBreakdown
}

export interface Candidate {
  id: string
  job_id: string
  full_name: string
  email: string
  telegram: string | null
  linkedin_url: string | null
  cv_url: string | null
  cv_text: string | null
  match_score: number | null
  match_summary: MatchSummary | null
  screening_result: ScreeningResult | null
  status: CandidateStatus
  rejection_reason: string | null
  welcome_token: string | null
  invited_at: string | null
  added_to_pool_at: string | null
  talent_pool_note: string | null
  applied_at: string
  updated_at: string
  parsed_cv?: { education: { school: string; degree: string; year: string }[]; experience: { company: string; role: string; period: string; bullets: string[] }[] } | null
}

export interface KanbanColumnDef {
  id: CandidateStatus
  label: string
}

export const KANBAN_COLUMNS: KanbanColumnDef[] = [
  { id: 'new', label: 'Новые' },
  { id: 'screening', label: 'Скрининг' },
  { id: 'interview', label: 'Интервью' },
  { id: 'test', label: 'Тест' },
  { id: 'offer', label: 'Оффер' },
] satisfies { id: CandidateStatus; label: string }[]

export const VALID_STATUSES: CandidateStatus[] = [
  'new',
  'screening',
  'invited',
  'interview',
  'test',
  'offer',
  'hired',
  'rejected',
  'reserve',
  'talent_pool',
]
