'use client'

import dynamic from 'next/dynamic'
import type { AnalysisWeakness } from '@/types/candidate'

const CVPanelInner = dynamic(() => import('./CVPanelInner'), {
  ssr: false,
  loading: () => (
    <div className="animate-pulse bg-gray-100 rounded-lg" style={{ height: '75vh' }} />
  ),
})

interface Props {
  cvUrl: string
  cvDownloadUrl: string
  weaknesses: AnalysisWeakness[]
}

export default function CVPanel({ cvUrl, cvDownloadUrl, weaknesses }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Резюме</p>
        <a
          href={cvDownloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-gray-400 hover:text-gray-700 underline"
        >
          Скачать PDF
        </a>
      </div>
      <CVPanelInner cvUrl={cvUrl} weaknesses={weaknesses} />
      {weaknesses.filter((w) => w.cv_phrase).length > 0 && (
        <p className="text-xs text-gray-400 mt-1">
          Красным подчёркнуты фрагменты, связанные со слабыми сторонами
        </p>
      )}
    </div>
  )
}
