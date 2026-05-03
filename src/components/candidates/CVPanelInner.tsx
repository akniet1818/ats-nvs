'use client'

import { Worker, Viewer } from '@react-pdf-viewer/core'
import { searchPlugin } from '@react-pdf-viewer/search'
import '@react-pdf-viewer/core/lib/styles/index.css'
import '@react-pdf-viewer/search/lib/styles/index.css'
import type { AnalysisWeakness } from '@/types/candidate'

interface Props {
  cvUrl: string
  weaknesses: AnalysisWeakness[]
}

const WORKER_URL = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js'

export default function CVPanelInner({ cvUrl, weaknesses }: Props) {
  const phrases = weaknesses
    .filter((w) => w.cv_phrase !== null && w.cv_phrase.length > 0)
    .map((w) => w.cv_phrase as string)

  const searchPluginInstance = searchPlugin({
    keyword: phrases.length > 0 ? phrases : undefined,
  })

  return (
    <Worker workerUrl={WORKER_URL}>
      <style>{`
        .rpv-search__highlight {
          background: rgba(243, 18, 96, 0.2) !important;
          border-bottom: 2px solid #F31260 !important;
          border-radius: 2px;
        }
      `}</style>
      <div style={{ height: '75vh', overflow: 'hidden', borderRadius: '8px' }}>
        <Viewer fileUrl={cvUrl} plugins={[searchPluginInstance]} />
      </div>
    </Worker>
  )
}
