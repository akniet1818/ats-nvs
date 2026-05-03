'use client'

import dynamic from 'next/dynamic'
import type { Candidate } from '@/types/candidate'

const KanbanBoard = dynamic(() => import('./KanbanBoard'), { ssr: false })

interface Props {
  initialCandidates: (Candidate & { jobs?: { title: string } | null })[]
  rejectedCandidates: (Candidate & { jobs?: { title: string } | null })[]
}

export default function KanbanBoardClient(props: Props) {
  return <KanbanBoard {...props} />
}
