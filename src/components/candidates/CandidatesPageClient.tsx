'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { Button, TextField, Input } from '@heroui/react'
import { LayoutGrid, LayoutList } from 'lucide-react'
import type { Candidate } from '@/types/candidate'
import CandidatesTable from './CandidatesTable'

const KanbanBoard = dynamic(() => import('./KanbanBoard'), { ssr: false })

interface Props {
  initialCandidates: (Candidate & { jobs?: { title: string } | null })[]
  rejectedCandidates: (Candidate & { jobs?: { title: string } | null })[]
  initialView: 'kanban' | 'table'
}

export default function CandidatesPageClient({ initialCandidates, rejectedCandidates, initialView }: Props) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [view, setViewState] = useState<'kanban' | 'table'>(initialView)

  function setView(v: 'kanban' | 'table') {
    setViewState(v)
    router.replace(`/candidates?view=${v}`, { scroll: false })
  }

  const searchLower = search.toLowerCase()

  function applySearch<T extends Candidate & { jobs?: { title: string } | null }>(list: T[]): T[] {
    if (!searchLower) return list
    return list.filter(
      (c) =>
        c.full_name.toLowerCase().includes(searchLower) ||
        c.email.toLowerCase().includes(searchLower) ||
        (c.jobs?.title?.toLowerCase().includes(searchLower) ?? false)
    )
  }

  const displayCandidates = applySearch(initialCandidates)
  const displayRejected = rejectedCandidates

  return (
    <div className="flex flex-col gap-4">
      {/* Top bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-48 max-w-xs">
          <TextField value={search} onChange={setSearch}>
            <Input placeholder="Поиск кандидатов..." />
          </TextField>
        </div>

        <div className="flex-1" />

        <div className="flex gap-1">
          <Button
            variant={view === 'kanban' ? 'secondary' : 'ghost'}
            size="sm"
            onPress={() => setView('kanban')}
          >
            <LayoutGrid size={16} />
          </Button>
          <Button
            variant={view === 'table' ? 'secondary' : 'ghost'}
            size="sm"
            onPress={() => setView('table')}
          >
            <LayoutList size={16} />
          </Button>
        </div>
      </div>

      {view === 'kanban' ? (
        <KanbanBoard
          initialCandidates={displayCandidates}
          rejectedCandidates={displayRejected}
        />
      ) : (
        <CandidatesTable
          candidates={displayCandidates}
          rejectedCandidates={displayRejected}
        />
      )}
    </div>
  )
}
