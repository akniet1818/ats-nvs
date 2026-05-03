export type JobGrade = 'junior' | 'middle' | 'senior' | 'lead'
export type EmploymentType = 'full-time' | 'part-time' | 'contract'
export type JobStatus = 'draft' | 'active' | 'closed' | 'deleted'

export interface JobFormInput {
  title: string
  grade: JobGrade
  stack: string[]
  experience_years: number
  department: string
  employment_type: EmploymentType
}

export interface GeneratedJobContent {
  ru: {
    description: string
    requirements: string[]
    responsibilities: string[]
    nice_to_have: string[]
  }
  en: {
    description: string
    requirements: string[]
    responsibilities: string[]
    nice_to_have: string[]
  }
}

export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

export type PublishPlatform = 'nvs' | 'linkedin' | 'telegram' | 'slack'
export type PublishStatus = 'idle' | 'pending' | 'success' | 'error'

export interface Job {
  id: string
  title: string
  grade: JobGrade
  stack: string[]
  experience_years: number | null
  department: string
  employment_type: EmploymentType
  status: JobStatus
  generated_content: GeneratedJobContent
  raw_prompt_used: string | null
  created_at: string
  updated_at: string
  is_published: boolean
  published_lang: 'ru' | 'en' | null
  closed_at: string | null
  deleted_at: string | null
}

export interface JobPublication {
  id: string
  job_id: string
  platform: PublishPlatform
  status: PublishStatus
  adapted_text: string | null
  post_url: string | null
  platform_post_id: string | null
  error_message: string | null
  published_at: string | null
  closed_at: string | null
  created_at: string
}

export interface PublishResult {
  platform: PublishPlatform
  status: PublishStatus
  url?: string
  error?: string
}
