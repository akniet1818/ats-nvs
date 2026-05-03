'use client'

import { Card, Chip } from '@heroui/react'
import TestAssignmentForm from '@/components/interviews/TestAssignmentForm'
import type { TestAssignment } from '@/types/interview'

interface Props {
  candidateId: string
  jobId: string
  testAssignment: TestAssignment | null
}

export default function CandidateTestSection({ candidateId, jobId, testAssignment }: Props) {
  return (
    <Card variant="default" className="mb-6">
      <Card.Content className="py-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
          Тестовое задание
        </p>

        {testAssignment ? (
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-800">{testAssignment.title}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                Дедлайн: {new Date(testAssignment.deadline).toLocaleDateString('ru', {
                  day: 'numeric', month: 'long', year: 'numeric',
                })}
              </p>
            </div>
            <Chip
              size="sm"
              variant="soft"
              color={
                testAssignment.status === 'submitted' ? 'success'
                : testAssignment.status === 'expired' ? 'danger'
                : testAssignment.status === 'evaluated' ? 'accent'
                : 'default'
              }
            >
              {testAssignment.status === 'sent' ? 'Отправлено'
                : testAssignment.status === 'submitted' ? 'Сдано'
                : testAssignment.status === 'evaluated' ? 'Проверено'
                : 'Истёк'}
            </Chip>
          </div>
        ) : (
          <TestAssignmentForm candidateId={candidateId} jobId={jobId} onSent={() => {}} />
        )}
      </Card.Content>
    </Card>
  )
}
