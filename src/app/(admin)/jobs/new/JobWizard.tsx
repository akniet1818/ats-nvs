'use client'

import { useState } from 'react'
import JobForm from '@/components/jobs/JobForm'
import JobPreview from '@/components/jobs/JobPreview'
import type { JobFormInput, GeneratedJobContent } from '@/types/job'

export default function JobWizard() {
  const [step, setStep] = useState<1 | 2>(1)
  const [generatedContent, setGeneratedContent] = useState<GeneratedJobContent | null>(null)
  const [savedFormData, setSavedFormData] = useState<JobFormInput | null>(null)
  const [rawPrompt, setRawPrompt] = useState('')

  function handleGenerated(content: GeneratedJobContent, formData: JobFormInput, prompt: string) {
    setGeneratedContent(content)
    setSavedFormData(formData)
    setRawPrompt(prompt)
    setStep(2)
  }

  if (step === 2 && generatedContent && savedFormData) {
    return (
      <JobPreview
        content={generatedContent}
        formData={savedFormData}
        rawPrompt={rawPrompt}
        onBack={() => setStep(1)}
      />
    )
  }

  return <JobForm onGenerated={handleGenerated} />
}
