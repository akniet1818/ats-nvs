'use client'

import { Card, Chip, Spinner } from '@heroui/react'

interface InterviewData {
  id: string
  status: 'invited' | 'scheduled' | 'live' | 'completed' | 'cancelled'
  scheduled_at: string | null
  meet_link: string | null
  join_token_interviewer: string | null
  daily_room_url: string | null
  ai_summary: {
    summary: string
    green_flags: string[]
    red_flags: string[]
    recommendation: 'proceed' | 'maybe' | 'pass'
    reasoning: string
  } | null
}

interface Props {
  candidateId: string
  welcomeToken: string | null
  invitedAt: string
  telegram?: string | null
  interview?: InterviewData | null
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Almaty',
  })
}

export default function WelcomeCallCard({ candidateId: _candidateId, welcomeToken, invitedAt, telegram, interview }: Props) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const welcomeUrl = welcomeToken ? `${appUrl}/welcome/${welcomeToken}` : null

  const inviteDate = new Date(invitedAt).toLocaleDateString('ru', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const status = interview?.status ?? 'invited'

  return (
    <Card variant="default" className="mb-6">
      <Card.Content className="py-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-gray-800">Велком-кол</p>
            {status === 'invited' && (
              <Chip size="sm" variant="soft" color="success">Приглашение отправлено</Chip>
            )}
            {status === 'scheduled' && (
              <Chip size="sm" variant="soft" color="accent">Запланирован</Chip>
            )}
            {status === 'live' && (
              <Chip size="sm" variant="soft" color="danger">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse inline-block" />
                  Идёт сейчас
                </span>
              </Chip>
            )}
            {status === 'completed' && (
              <Chip size="sm" variant="soft" color="success">Завершён</Chip>
            )}
            {status === 'cancelled' && (
              <Chip size="sm" variant="soft" color="default">Отменён</Chip>
            )}
          </div>

          {/* invited */}
          {status === 'invited' && (
            <>
              <p className="text-xs text-gray-500">Инвайт отправлен {inviteDate}</p>
              {welcomeUrl && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">Ссылка для кандидата:</span>
                  <a
                    href={welcomeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:text-blue-800 underline transition-colors truncate max-w-xs"
                  >
                    {welcomeUrl}
                  </a>
                </div>
              )}
              {telegram && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">Написать вручную:</span>
                  <a
                    href={`https://t.me/${telegram.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 hover:text-blue-800 underline transition-colors"
                  >
                    {telegram} ↗
                  </a>
                </div>
              )}
            </>
          )}

          {/* scheduled */}
          {status === 'scheduled' && interview && (
            <>
              {interview.scheduled_at && (
                <p className="text-sm text-gray-700">{formatDateTime(interview.scheduled_at)}</p>
              )}
              <div className="flex flex-wrap gap-2 mt-1">
                {interview.meet_link && (
                  <a
                    href={interview.meet_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Google Meet
                  </a>
                )}
                {interview.join_token_interviewer && (
                  <a
                    href={`/call/${interview.join_token_interviewer}`}
                    className="px-3 py-1.5 rounded-lg bg-gray-900 text-xs font-semibold text-white hover:bg-gray-700 transition-colors"
                  >
                    Войти в звонок
                  </a>
                )}
              </div>
            </>
          )}

          {/* live */}
          {status === 'live' && interview && (
            <>
              {interview.join_token_interviewer && (
                <a
                  href={`/call/${interview.join_token_interviewer}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-sm font-semibold text-white hover:bg-red-700 transition-colors w-fit"
                >
                  Войти в звонок
                </a>
              )}
            </>
          )}

          {/* completed */}
          {status === 'completed' && (
            <>
              {interview?.ai_summary ? (
                <div className="flex flex-col gap-3">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm text-gray-700">{interview.ai_summary.summary}</p>
                  </div>

                  {interview.ai_summary.green_flags.length > 0 && (
                    <div className="flex flex-col gap-1">
                      {interview.ai_summary.green_flags.map((flag, i) => (
                        <p key={i} className="text-sm text-green-700">✓ {flag}</p>
                      ))}
                    </div>
                  )}

                  {interview.ai_summary.red_flags.length > 0 && (
                    <div className="flex flex-col gap-1">
                      {interview.ai_summary.red_flags.map((flag, i) => (
                        <p key={i} className="text-sm text-red-600">✗ {flag}</p>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {interview.ai_summary.recommendation === 'proceed' && (
                      <Chip size="sm" variant="soft" color="success">Двигаться дальше</Chip>
                    )}
                    {interview.ai_summary.recommendation === 'maybe' && (
                      <Chip size="sm" variant="soft" color="warning">На рассмотрении</Chip>
                    )}
                    {interview.ai_summary.recommendation === 'pass' && (
                      <Chip size="sm" variant="soft" color="danger">Не подходит</Chip>
                    )}
                  </div>

                  <p className="text-xs text-gray-400 italic">{interview.ai_summary.reasoning}</p>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Spinner size="sm" />
                  Саммари генерируется...
                </div>
              )}
            </>
          )}
        </div>
      </Card.Content>
    </Card>
  )
}
