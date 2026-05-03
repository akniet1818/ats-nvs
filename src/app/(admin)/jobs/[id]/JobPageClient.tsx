'use client'

import { useState } from 'react'
import JobHeader from './JobHeader'
import JobDetail from './JobDetail'
import PublishPanel from '@/components/jobs/PublishPanel'
import type { Job, JobPublication, GeneratedJobContent } from '@/types/job'

interface Props {
  job: Job
  applyUrl: string
  initialPublications: JobPublication[]
}

export default function JobPageClient({ job, applyUrl, initialPublications }: Props) {
  const [lang, setLang] = useState<'ru' | 'en'>('ru')

  return (
    <>
      <JobHeader job={job} applyUrl={applyUrl} lang={lang} />
      <JobDetail
        content={job.generated_content as GeneratedJobContent}
        onLangChange={setLang}
      />
      <PublishPanel job={job} initialPublications={initialPublications} lang={lang} />
    </>
  )
}
