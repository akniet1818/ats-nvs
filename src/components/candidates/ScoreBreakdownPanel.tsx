'use client'

import { Accordion, Chip } from '@heroui/react'
import { ChevronDown, Check, X, AlertTriangle } from 'lucide-react'
import type { ScoreBreakdown, ScoreIssue } from '@/types/candidate'

const CATEGORY_LABELS: Record<keyof ScoreBreakdown, string> = {
  content: 'Содержание',
  sections: 'Разделы',
  ats_essentials: 'ATS',
  tailoring: 'Релевантность',
}

function scoreColor(score: number): 'success' | 'warning' | 'danger' {
  if (score >= 70) return 'success'
  if (score >= 45) return 'warning'
  return 'danger'
}

function IssueIcon({ status }: { status: ScoreIssue['status'] }) {
  if (status === 'ok') return <Check className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
  if (status === 'warning') return <AlertTriangle className="w-3.5 h-3.5 text-yellow-500 shrink-0 mt-0.5" />
  return <X className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
}

interface Props {
  breakdown: ScoreBreakdown
}

export default function ScoreBreakdownPanel({ breakdown }: Props) {
  const categories = Object.keys(CATEGORY_LABELS) as (keyof ScoreBreakdown)[]

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Разбивка по параметрам</p>
      <Accordion defaultExpandedKeys={['content']} className="w-full">
        {categories.map((key) => {
          const cat = breakdown[key]
          if (!cat) return null
          const color = scoreColor(cat.score)
          return (
            <Accordion.Item key={key} id={key}>
              <Accordion.Heading>
                <Accordion.Trigger>
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="text-sm font-medium">{CATEGORY_LABELS[key]}</span>
                    <Chip size="sm" variant="soft" color={color} className="shrink-0">
                      {cat.score}
                    </Chip>
                  </div>
                  <Accordion.Indicator>
                    <ChevronDown className="w-4 h-4" />
                  </Accordion.Indicator>
                </Accordion.Trigger>
              </Accordion.Heading>
              <Accordion.Panel>
                <Accordion.Body>
                  <ul className="flex flex-col gap-2 pb-1">
                    {cat.issues.map((issue, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <IssueIcon status={issue.status} />
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-medium text-gray-800">{issue.label}</span>
                            {issue.count > 0 && (
                              <span className="text-xs text-gray-400">×{issue.count}</span>
                            )}
                          </div>
                          <span className="text-xs text-gray-500">{issue.detail}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Accordion.Body>
              </Accordion.Panel>
            </Accordion.Item>
          )
        })}
      </Accordion>
    </div>
  )
}
