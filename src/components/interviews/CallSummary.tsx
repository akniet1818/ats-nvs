'use client'

import { Chip } from '@heroui/react'
import type { InterviewSummary } from '@/types/interview'

const RECOMMENDATION_CONFIG = {
  proceed_to_tech: { label: 'Техническое интервью', color: 'success' as const },
  send_test: { label: 'Отправить тест', color: 'warning' as const },
  reject: { label: 'Отказать', color: 'danger' as const },
  on_hold: { label: 'Отложить', color: 'default' as const },
  // legacy fallback
  proceed: { label: 'Продолжить', color: 'success' as const },
}

const ENERGY_CONFIG = {
  high: { label: 'Высокая', color: 'success' as const },
  medium: { label: 'Средняя', color: 'warning' as const },
  low: { label: 'Низкая', color: 'danger' as const },
}

interface Props {
  summary: InterviewSummary
}

function BulletList({ items, emptyText = '—' }: { items: string[]; emptyText?: string }) {
  if (!items?.length) return <p className="text-sm text-gray-400">{emptyText}</p>
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2 text-sm">
          <span className="text-gray-400 shrink-0 mt-0.5">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export default function CallSummary({ summary }: Props) {
  const rec = RECOMMENDATION_CONFIG[summary.recommendation] ?? RECOMMENDATION_CONFIG.on_hold
  const energy = summary.energy_level ? ENERGY_CONFIG[summary.energy_level] : null
  const commScore = summary.communication_score ?? null

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
        <p className="text-sm font-semibold text-gray-700">Саммари звонка</p>
      </div>

      {/* Energy + communication score */}
      {(energy || commScore !== null) && (
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-4 flex-wrap">
          {energy && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Энергия:</span>
              <Chip size="sm" variant="soft" color={energy.color}>{energy.label}</Chip>
            </div>
          )}
          {commScore !== null && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">Коммуникация:</span>
              <div className="flex items-center gap-1.5">
                <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500"
                    style={{ width: `${commScore * 10}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-gray-700">{commScore}/10</span>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 divide-x divide-gray-100">
        <div className="p-4 flex flex-col gap-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Ключевые моменты</p>
          <BulletList items={summary.key_points} />
        </div>
        <div className="p-4 flex flex-col gap-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Red flags</p>
          <BulletList items={summary.red_flags} emptyText="—" />
        </div>
      </div>

      {/* Strengths observed */}
      {summary.strengths_observed?.length > 0 && (
        <div className="border-t border-gray-100 p-4 flex flex-col gap-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Сильные стороны</p>
          <BulletList items={summary.strengths_observed} />
        </div>
      )}

      <div className="border-t border-gray-100 p-4 flex flex-col gap-1">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Впечатление о кандидате</p>
        <p className="text-sm text-gray-700 leading-relaxed">{summary.candidate_impression}</p>
      </div>

      <div className="border-t border-gray-100 p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Рекомендация:</span>
          <Chip color={rec.color} variant="soft" size="sm">{rec.label}</Chip>
        </div>
        {summary.recommendation_reason && (
          <p className="text-sm text-gray-600 italic">{summary.recommendation_reason}</p>
        )}
        <p className="text-sm text-gray-700">
          <span className="font-medium">Следующий шаг:</span> {summary.next_step}
        </p>
      </div>
    </div>
  )
}
