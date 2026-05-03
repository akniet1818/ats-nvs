'use client'

import { useState } from 'react'
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd'
import { Button, Chip } from '@heroui/react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { KANBAN_COLUMNS } from '@/types/candidate'
import type { Candidate, CandidateStatus } from '@/types/candidate'
import CandidateCard from './CandidateCard'

type ColumnsMap = Record<CandidateStatus, (Candidate & { jobs?: { title: string } | null })[]>

function groupByStatus(
  candidates: (Candidate & { jobs?: { title: string } | null })[]
): ColumnsMap {
  const map = Object.fromEntries(
    [...KANBAN_COLUMNS.map((c) => c.id), 'rejected', 'reserve'].map((s) => [s, []])
  ) as unknown as ColumnsMap
  for (const c of candidates) {
    if (map[c.status]) map[c.status].push(c)
  }
  return map
}

function scoreColor(score: number): 'success' | 'warning' | 'danger' {
  if (score >= 70) return 'success'
  if (score >= 50) return 'warning'
  return 'danger'
}

interface Props {
  initialCandidates: (Candidate & { jobs?: { title: string } | null })[]
  rejectedCandidates: (Candidate & { jobs?: { title: string } | null })[]
}

export default function KanbanBoard({ initialCandidates, rejectedCandidates }: Props) {
  const [columns, setColumns] = useState<ColumnsMap>(() => groupByStatus(initialCandidates))
  const [rejectedOpen, setRejectedOpen] = useState(false)
  const [dragError, setDragError] = useState<string | null>(null)

  async function onDragEnd(result: DropResult) {
    const { destination, source, draggableId } = result
    if (!destination) return
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    )
      return

    setDragError(null)
    const newStatus = destination.droppableId as CandidateStatus
    const oldStatus = source.droppableId as CandidateStatus

    setColumns((prev) => {
      const sourceList = [...prev[oldStatus]]
      const destList = oldStatus === newStatus ? sourceList : [...prev[newStatus]]
      const [moved] = sourceList.splice(source.index, 1)
      const updated = { ...moved, status: newStatus }
      destList.splice(destination.index, 0, updated)
      return {
        ...prev,
        [oldStatus]: oldStatus === newStatus ? destList : sourceList,
        [newStatus]: destList,
      }
    })

    const res = await fetch(`/api/candidates/${draggableId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })

    if (!res.ok) {
      setDragError('Не удалось обновить статус. Попробуйте ещё раз.')
      setColumns((prev) => {
        const destList = [...prev[newStatus]]
        const srcList = newStatus === oldStatus ? destList : [...prev[oldStatus]]
        const movedIdx = destList.findIndex((c) => c.id === draggableId)
        if (movedIdx !== -1) {
          const [moved] = destList.splice(movedIdx, 1)
          const reverted = { ...moved, status: oldStatus }
          srcList.splice(source.index, 0, reverted)
        }
        return {
          ...prev,
          [newStatus]: newStatus === oldStatus ? srcList : destList,
          [oldStatus]: srcList,
        }
      })
    }
  }

  return (
    <div>
      {dragError && (
        <div className="mb-3 px-4 py-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center justify-between">
          <span>{dragError}</span>
          <button onClick={() => setDragError(null)} className="text-red-400 hover:text-red-600 ml-4">✕</button>
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4">
          {KANBAN_COLUMNS.map((col) => {
            const cards = columns[col.id] ?? []
            return (
              <div key={col.id} className="flex-shrink-0 w-72">
                {/* Column header */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-800">{col.label}</span>
                    <span className="text-xs font-medium text-gray-400 bg-gray-100 rounded-full px-2 py-0.5">
                      {cards.length}
                    </span>
                  </div>
                </div>

                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`min-h-32 rounded-2xl p-2 transition-colors ${
                        snapshot.isDraggingOver ? 'bg-gray-100' : 'bg-gray-50'
                      }`}
                    >
                      {cards.length === 0 && !snapshot.isDraggingOver && (
                        <div className="border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center h-24">
                          <span className="text-xs text-gray-400">Нет кандидатов</span>
                        </div>
                      )}

                      {cards.map((candidate, index) => (
                        <Draggable
                          key={candidate.id}
                          draggableId={candidate.id}
                          index={index}
                        >
                          {(p, snap) => (
                            <div
                              ref={p.innerRef}
                              {...p.draggableProps}
                              {...p.dragHandleProps}
                              style={{
                                ...p.draggableProps.style,
                                opacity: snap.isDragging ? 0.85 : 1,
                                cursor: snap.isDragging ? 'grabbing' : 'grab',
                              }}
                            >
                              <CandidateCard candidate={candidate} />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            )
          })}
        </div>
      </DragDropContext>

      {/* Rejected section */}
      {rejectedCandidates.length > 0 && (
        <div className="mt-6">
          <Button
            variant="ghost"
            size="sm"
            onPress={() => setRejectedOpen((p) => !p)}
          >
            {rejectedOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            Отклонённые ({rejectedCandidates.length})
          </Button>

          {rejectedOpen && (
            <div className="mt-3 bg-white border border-gray-100 rounded-xl divide-y divide-gray-100">
              {rejectedCandidates.map((c) => (
                <div key={c.id} className="flex items-center justify-between px-4 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-medium">{c.full_name}</span>
                    {c.jobs?.title && (
                      <Chip size="sm" variant="secondary">{c.jobs.title}</Chip>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {c.match_score !== null && (
                      <Chip size="sm" variant="soft" color={scoreColor(c.match_score)}>
                        {c.match_score}/100
                      </Chip>
                    )}
                    <span className="text-xs text-muted">
                      {new Date(c.applied_at).toLocaleDateString('ru')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
