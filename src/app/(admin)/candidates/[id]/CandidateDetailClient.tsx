'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, Chip, Button, Select, ListBox, Spinner } from '@heroui/react'
import { ChevronLeft, ChevronRight, Mail, CalendarPlus, ChevronDown, FileText } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import { ru } from 'date-fns/locale'
import type { Candidate, CandidateStatus, ScreeningResult } from '@/types/candidate'
import type { Job } from '@/types/job'
import type { Offer } from '@/types/offer'
import CreateOfferModal from '@/components/offers/CreateOfferModal'

const STATUS_LABELS: Record<CandidateStatus, string> = {
  new: 'Заявка',
  screening: 'Скрининг',
  invited: 'Приглашён',
  interview: 'Интервью',
  test: 'Тестовое',
  offer: 'Оффер',
  hired: 'Принят',
  rejected: 'Отклонён',
  reserve: 'Резерв',
  talent_pool: 'Пул талантов',
}

const STATUS_COLOR: Record<CandidateStatus, 'default' | 'warning' | 'success' | 'danger' | 'accent'> = {
  new: 'default',
  screening: 'warning',
  invited: 'accent',
  interview: 'accent',
  test: 'accent',
  offer: 'success',
  hired: 'success',
  rejected: 'danger',
  reserve: 'warning',
  talent_pool: 'accent',
}

const PIPELINE_STAGES: { status: CandidateStatus; label: string }[] = [
  { status: 'new', label: 'Заявка' },
  { status: 'screening', label: 'Скрининг' },
  { status: 'interview', label: 'Интервью' },
  { status: 'test', label: 'Тестовое' },
  { status: 'offer', label: 'Оффер' },
]

const STAGE_ORDER: CandidateStatus[] = [
  'new', 'screening', 'interview', 'test', 'offer',
]

function avatarColor(name: string) {
  const colors = ['#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#EF4444', '#06B6D4']
  return colors[name.charCodeAt(0) % colors.length]
}

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((n) => n[0]?.toUpperCase() ?? '').join('')
}

function scoreColor(score: number): 'success' | 'warning' | 'danger' {
  if (score >= 70) return 'success'
  if (score >= 50) return 'warning'
  return 'danger'
}

interface Props {
  candidate: Candidate & { jobs: Pick<Job, 'id' | 'title' | 'grade' | 'generated_content' | 'stack' | 'experience_years'> | null }
  prevId: string | null
  nextId: string | null
  positionLabel: string
  cvSignedUrl: string | null
  screeningResult: ScreeningResult | null
  /** Education block cut from CV text by headings (no AI). */
  educationFromCv: string | null
  welcomeCallSection: React.ReactNode
  interviewSection: React.ReactNode
  testSection: React.ReactNode | null
  latestOffer: Pick<Offer, 'id' | 'status' | 'start_date' | 'ip_required' | 'token' | 'sent_at' | 'responded_at'> | null
}

export default function CandidateDetailClient({
  candidate,
  prevId,
  nextId,
  positionLabel,
  cvSignedUrl,
  screeningResult,
  educationFromCv,
  welcomeCallSection,
  interviewSection,
  testSection,
  latestOffer,
}: Props) {
  const router = useRouter()
  const [status, setStatus] = useState<CandidateStatus>(candidate.status)
  const [loadingStatus, setLoadingStatus] = useState(false)
  const [screening, setScreening] = useState<ScreeningResult | null>(screeningResult)
  const [screeningLoading, setScreeningLoading] = useState(false)
  const [screeningError, setScreeningError] = useState<string | null>(null)
  const [loadingInvite, setLoadingInvite] = useState(false)
  const [offerModalOpen, setOfferModalOpen] = useState(false)
  const offer = latestOffer

  const currentStageIdx = STAGE_ORDER.indexOf(status)

  async function patchStatus(newStatus: CandidateStatus) {
    setLoadingStatus(true)
    await fetch(`/api/candidates/${candidate.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    setStatus(newStatus)
    setLoadingStatus(false)
    if (newStatus === 'test') {
      setTimeout(() => {
        document.getElementById('test-section')?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    }
    router.refresh()
  }

  async function handleInvite() {
    setLoadingInvite(true)
    await fetch('/api/candidates/auto-invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidate_id: candidate.id, job_id: candidate.job_id }),
    })
    setStatus('invited')
    setLoadingInvite(false)
    router.refresh()
  }

  async function handleDisqualify() {
    if (!confirm('Отклонить кандидата?')) return
    await patchStatus('rejected')
  }

  async function runScreening() {
    setScreeningLoading(true)
    setScreeningError(null)
    const res = await fetch('/api/candidates/screen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidate_id: candidate.id }),
    })
    const json = await res.json() as { data: ScreeningResult | null; error: string | null }
    if (json.error) setScreeningError(json.error)
    else if (json.data) setScreening(json.data)
    setScreeningLoading(false)
  }


  return (
    <div className="max-w-[720px] mx-auto px-6 py-8">
      {/* Breadcrumb + navigation */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link href="/candidates" className="hover:text-gray-800 transition-colors">
            ← Кандидаты
          </Link>
          {candidate.jobs && (
            <>
              <span className="text-gray-300">/</span>
              <Link href={`/jobs/${candidate.jobs.id}`} className="hover:text-gray-800 transition-colors">
                {candidate.jobs.title}
              </Link>
            </>
          )}
          <span className="text-gray-300">/</span>
          <span className="text-gray-800 font-medium">{candidate.full_name}</span>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-400">
          <span>{positionLabel}</span>
          <button
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 transition-colors"
            disabled={!prevId}
            onClick={() => prevId && router.push(`/candidates/${prevId}`)}
            title="Предыдущий"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 transition-colors"
            disabled={!nextId}
            onClick={() => nextId && router.push(`/candidates/${nextId}`)}
            title="Следующий"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Candidate header */}
      <Card variant="default" className="mb-4">
        <Card.Content className="py-5">
          <div className="flex items-start gap-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-lg font-bold text-white shrink-0"
              style={{ backgroundColor: avatarColor(candidate.full_name) }}
            >
              {initials(candidate.full_name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl font-bold">{candidate.full_name}</h1>
                <Chip size="sm" variant="soft" color={STATUS_COLOR[status]}>
                  {STATUS_LABELS[status]}
                </Chip>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                <a href={`mailto:${candidate.email}`} className="hover:text-gray-800 transition-colors">
                  {candidate.email}
                </a>
                {candidate.telegram && (
                  <a
                    href={`https://t.me/${candidate.telegram.replace('@', '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-gray-800 transition-colors"
                  >
                    {candidate.telegram}
                  </a>
                )}
                {candidate.linkedin_url && (
                  <a
                    href={candidate.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-gray-800 transition-colors"
                  >
                    LinkedIn ↗
                  </a>
                )}
                <span className="text-gray-400">
                  Подал {formatDistanceToNow(new Date(candidate.applied_at), { addSuffix: true, locale: ru })}
                </span>
              </div>
            </div>
          </div>
        </Card.Content>
      </Card>

      {/* Action buttons row */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {candidate.email && (
          <Button
            variant="primary"
            size="sm"
            onPress={() => window.open(`mailto:${candidate.email}`, '_blank')}
          >
            <Mail size={14} />
            Написать
          </Button>
        )}
        {candidate.telegram && (
          <Button
            variant="outline"
            size="sm"
            onPress={() => window.open(`https://t.me/${candidate.telegram!.replace('@', '')}`, '_blank', 'noopener,noreferrer')}
          >
            Telegram
          </Button>
        )}

        {status === 'interview' && !candidate.invited_at && (
          <Button
            variant="outline"
            size="sm"
            onPress={handleInvite}
            isDisabled={loadingInvite}
          >
            {loadingInvite ? <Spinner size="sm" /> : <CalendarPlus size={14} />}
            Пригласить
          </Button>
        )}

        {status === 'offer' && candidate.jobs && (
          <Button
            variant="outline"
            size="sm"
            onPress={() => setOfferModalOpen(true)}
          >
            <FileText size={14} />
            {offer ? 'Переотправить оффер' : 'Отправить оффер'}
          </Button>
        )}

        {/* Move to stage */}
        <Select
          selectedKey={status}
          onSelectionChange={(key) => !loadingStatus && patchStatus(key as CandidateStatus)}
          isDisabled={loadingStatus}
          className="w-48"
        >
          <Select.Trigger>
            <Select.Value />
            <ChevronDown size={14} />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {STAGE_ORDER.map((s) => (
                <ListBox.Item key={s} id={s} textValue={STATUS_LABELS[s]}>
                  {STATUS_LABELS[s]}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        <div className="flex-1" />

        {status !== 'hired' && status !== 'rejected' && (
          <Button
            variant="outline"
            size="sm"
            onPress={handleDisqualify}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            ⊘ Отклонить
          </Button>
        )}
      </div>

      {/* Pipeline widget */}
      <Card variant="default" className="mb-6">
        <Card.Content className="py-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Воронка</p>
          <div className="flex flex-col gap-1">
            {PIPELINE_STAGES.map((stage) => {
              const stageIdx = STAGE_ORDER.indexOf(stage.status)
              const isDone = stageIdx < currentStageIdx
              const isCurrent = stageIdx === currentStageIdx
              return (
                <button
                  key={stage.status}
                  className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left w-full group"
                  onClick={() => patchStatus(stage.status)}
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 ${
                    isDone
                      ? 'bg-green-500 text-white'
                      : isCurrent
                        ? 'bg-blue-500 text-white'
                        : 'border-2 border-dashed border-gray-300'
                  }`}>
                    {isDone ? '✓' : isCurrent ? '→' : ''}
                  </div>
                  <span className={`text-sm ${isDone || isCurrent ? 'font-medium text-gray-800' : 'text-gray-400'}`}>
                    {stage.label}
                  </span>
                </button>
              )
            })}
          </div>

        </Card.Content>
      </Card>

      {/* Welcome call */}
      {welcomeCallSection}

      {/* AI Score section */}
      <Card variant="default" className="mb-6">
        <Card.Content className="py-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">AI Оценка резюме</p>

          {screeningLoading && (
            <div className="flex items-center gap-2 text-sm text-gray-400 py-4">
              <Spinner size="sm" />
              Анализируем резюме...
            </div>
          )}

          {!screeningLoading && !screening && (
            <div className="flex flex-col items-center gap-3 py-4">
              <p className="text-sm text-gray-500">Скрининг ещё не проведён</p>
              {screeningError && <p className="text-sm text-red-500">{screeningError}</p>}
              <Button variant="primary" size="sm" onPress={runScreening}>
                Запустить AI скрининг
              </Button>
            </div>
          )}

          {!screeningLoading && screening && (
            <div className="flex flex-col gap-4">
              {/* Score bar */}
              <div>
                <div className="flex items-end gap-2 mb-2">
                  <span className={`text-4xl font-bold ${
                    screening.match_score >= 70 ? 'text-green-600' : screening.match_score >= 50 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {screening.match_score}
                  </span>
                  <span className="text-sm text-gray-400 mb-1">из 100</span>
                  <Chip size="sm" variant="soft" color={scoreColor(screening.match_score)} className="ml-2">
                    {screening.match_score >= 70 ? 'Хорошее соответствие' : screening.match_score >= 50 ? 'Среднее' : 'Слабое'}
                  </Chip>
                </div>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      screening.match_score >= 70 ? 'bg-green-500' : screening.match_score >= 50 ? 'bg-yellow-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${screening.match_score}%` }}
                  />
                </div>
              </div>

              {/* Strengths */}
              {screening.strengths.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Сильные стороны</p>
                  <ul className="flex flex-col gap-1">
                    {screening.strengths.map((s, i) => (
                      <li key={i} className="flex gap-1.5 text-sm text-gray-700">
                        <span className="text-green-500 shrink-0">✓</span>
                        <span>{s.point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Weaknesses */}
              {screening.weaknesses.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Слабые стороны</p>
                  <ul className="flex flex-col gap-1">
                    {screening.weaknesses.map((w, i) => (
                      <li key={i} className="flex gap-1.5 text-sm text-gray-700">
                        <span className="text-red-400 shrink-0">✗</span>
                        <span>{w.point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommendation */}
              {screening.recommendation_reason && (
                <p className="text-xs text-gray-400 italic">{screening.recommendation_reason}</p>
              )}
            </div>
          )}
        </Card.Content>
      </Card>

      {/* Résumé section */}
      <Card variant="default" className="mb-6">
        <Card.Content className="py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Резюме</p>
            {cvSignedUrl && (
              <Button
                variant="outline"
                size="sm"
                onPress={() => window.open(cvSignedUrl, '_blank', 'noopener,noreferrer')}
              >
                Открыть оригинал ↗
              </Button>
            )}
          </div>

          {cvSignedUrl ? (
            <iframe
              src={cvSignedUrl}
              className="w-full h-[600px] rounded-lg border border-gray-100"
              title="Резюме"
            />
          ) : (
            <p className="text-sm text-gray-400 py-8 text-center">Резюме не загружено</p>
          )}
        </Card.Content>
      </Card>

      {educationFromCv && (
        <Card variant="default" className="mb-6">
          <Card.Content className="py-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Образование</p>
            <div className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{educationFromCv}</div>
          </Card.Content>
        </Card>
      )}

      {/* Interviews */}
      <div className="mb-4">{interviewSection}</div>

      {/* Test assignment */}
      <div id="test-section">{testSection}</div>

      {/* Offer section */}
      {offer && (
        <Card variant="default" className="mb-6 mt-4">
          <Card.Content className="py-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Оффер</p>
              <Chip
                size="sm"
                variant="soft"
                color={offer.status === 'accepted' ? 'success' : offer.status === 'rejected' ? 'danger' : 'warning'}
              >
                {offer.status === 'accepted' ? 'Принят' : offer.status === 'rejected' ? 'Отклонён' : 'Отправлен'}
              </Chip>
            </div>
            <div className="flex flex-col gap-2 text-sm text-gray-700">
              <div className="flex justify-between">
                <span className="text-gray-400">Дата выхода</span>
                <span className="font-medium">{format(new Date(offer.start_date), 'd MMMM yyyy', { locale: ru })}</span>
              </div>
              {offer.ip_required && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Оформление</span>
                  <span className="font-medium">ИП</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-400">Отправлен</span>
                <span className="text-gray-500">{formatDistanceToNow(new Date(offer.sent_at), { addSuffix: true, locale: ru })}</span>
              </div>
            </div>
            <div className="mt-3">
              <Button
                variant="outline"
                size="sm"
                onPress={() => window.open(`${window.location.origin}/offer/${offer.token}`, '_blank', 'noopener,noreferrer')}
              >
                Открыть оффер ↗
              </Button>
            </div>
          </Card.Content>
        </Card>
      )}

      {candidate.jobs && (
        <CreateOfferModal
          candidateId={candidate.id}
          jobId={candidate.jobs.id}
          isOpen={offerModalOpen}
          onClose={() => setOfferModalOpen(false)}
          onCreated={() => {
            router.refresh()
          }}
        />
      )}
    </div>
  )
}
