export interface Offer {
  id: string
  candidate_id: string
  job_id: string
  start_date: string
  ip_required: boolean
  token: string
  status: 'sent' | 'accepted' | 'rejected'
  sent_at: string
  responded_at?: string
  created_at: string
}

export interface OfferWithDetails extends Offer {
  candidate: {
    full_name: string
    email: string
    telegram?: string | null
  }
  job: {
    title: string
    grade: string
    employment_type: string
  }
}
