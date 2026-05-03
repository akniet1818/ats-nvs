'use client'

import React, { useState, useTransition, useOptimistic } from 'react'
import { Card, Chip, Button, Spinner, Separator } from '@heroui/react'
import {
  publishNvs,
  publishLinkedin,
  publishTelegram,
  publishSlack,
  publishAll,
} from '@/app/actions/publish'
import type { Job, JobPublication, PublishPlatform, PublishStatus, PublishResult } from '@/types/job'

// ── Icons ──────────────────────────────────────────────────────────────────

function NvsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="4" fill="#0F172A" />
      <path
        d="M4 14V6l4.5 6V6M9.5 6v8l4.5-8v8"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="3" fill="#0A66C2" />
      <circle cx="6" cy="6" r="1" fill="white" />
      <path
        d="M5 9v6M9 15v-3.5c0-1.1.9-2 2-2s2 .9 2 2V15M9 9v2"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function TelegramIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="10" fill="#26A5E4" />
      <path
        d="M4 10l11-4-4 9-2-3.5L4 10zm5 1.5L14 6.5"
        stroke="white"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SlackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect width="20" height="20" rx="4" fill="#4A154B" />
      <path
        d="M7 5v5.5M13 9.5V15M5 7.5h5.5M9.5 12.5H15"
        stroke="white"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="7" cy="12.5" r="1.5" fill="white" />
      <circle cx="13" cy="7.5" r="1.5" fill="white" />
    </svg>
  )
}

// ── Status chip ────────────────────────────────────────────────────────────

const STATUS_COLOR: Record<PublishStatus, 'default' | 'warning' | 'success' | 'danger'> = {
  idle: 'default',
  pending: 'warning',
  success: 'success',
  error: 'danger',
}

const STATUS_LABELS: Record<PublishStatus, string> = {
  idle: 'Не опубликовано',
  pending: 'Публикуем...',
  success: 'Опубликовано',
  error: 'Ошибка',
}

function StatusChip({ status }: { status: PublishStatus }) {
  return (
    <Chip color={STATUS_COLOR[status]} variant="soft" size="sm">
      {status === 'pending' && <Spinner size="sm" />}
      <Chip.Label>{STATUS_LABELS[status]}</Chip.Label>
    </Chip>
  )
}

// ── Copy button ─────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button variant="ghost" size="sm" onPress={handleCopy}>
      {copied ? '✓ Скопировано' : 'Копировать'}
    </Button>
  )
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function buildPubMap(pubs: JobPublication[]): Record<PublishPlatform, JobPublication | null> {
  const platforms: PublishPlatform[] = ['nvs', 'linkedin', 'telegram', 'slack']
  const map = Object.fromEntries(
    platforms.map((p) => [p, null])
  ) as Record<PublishPlatform, JobPublication | null>
  for (const pub of pubs) map[pub.platform] = pub
  return map
}

type OptimisticAction = { platform: PublishPlatform; status: PublishStatus }

function optimisticReducer(
  state: Record<PublishPlatform, JobPublication | null>,
  action: OptimisticAction
): Record<PublishPlatform, JobPublication | null> {
  const existing = state[action.platform]
  return {
    ...state,
    [action.platform]: {
      id: existing?.id ?? '',
      job_id: existing?.job_id ?? '',
      adapted_text: existing?.adapted_text ?? null,
      post_url: existing?.post_url ?? null,
      error_message: existing?.error_message ?? null,
      published_at: existing?.published_at ?? null,
      created_at: existing?.created_at ?? new Date().toISOString(),
      platform: action.platform,
      status: action.status,
    } as JobPublication,
  }
}

function makePlatformActions(lang: 'ru' | 'en'): Record<PublishPlatform, (job: Job) => Promise<PublishResult>> {
  return {
    nvs: (job) => publishNvs(job, lang),
    linkedin: (job) => publishLinkedin(job, lang),
    telegram: (job) => publishTelegram(job, lang),
    slack: (job) => publishSlack(job, lang),
  }
}

const PLATFORM_META: { id: PublishPlatform; label: string; Icon: () => React.ReactElement }[] = [
  { id: 'nvs', label: 'NVS Landing', Icon: NvsIcon },
  { id: 'linkedin', label: 'LinkedIn', Icon: LinkedInIcon },
  { id: 'telegram', label: 'Telegram', Icon: TelegramIcon },
  { id: 'slack', label: 'Slack', Icon: SlackIcon },
]

// ── Component ───────────────────────────────────────────────────────────────

interface Props {
  job: Job
  initialPublications: JobPublication[]
  lang?: 'ru' | 'en'
}

export default function PublishPanel({ job, initialPublications, lang = 'ru' }: Props) {
  const [publicationMap, setPublicationMap] = useState(() =>
    buildPubMap(initialPublications)
  )
  const [optimisticMap, addOptimistic] = useOptimistic(publicationMap, optimisticReducer)
  const [, startTransition] = useTransition()
  const [loadingSet, setLoadingSet] = useState<Set<PublishPlatform>>(new Set())

  function applyResult(result: PublishResult) {
    setPublicationMap((prev) => {
      const existing = prev[result.platform]
      return {
        ...prev,
        [result.platform]: {
          id: existing?.id ?? '',
          job_id: job.id,
          adapted_text: existing?.adapted_text ?? null,
          post_url: result.url ?? existing?.post_url ?? null,
          error_message: result.error ?? null,
          published_at:
            result.status === 'success'
              ? (existing?.published_at ?? new Date().toISOString())
              : null,
          created_at: existing?.created_at ?? new Date().toISOString(),
          platform: result.platform,
          status: result.status,
        } as JobPublication,
      }
    })
    setLoadingSet((prev) => {
      const next = new Set(prev)
      next.delete(result.platform)
      return next
    })
  }

  const platformActions = makePlatformActions(lang)

  function handlePublish(platform: PublishPlatform) {
    setLoadingSet((prev) => new Set(prev).add(platform))
    startTransition(async () => {
      addOptimistic({ platform, status: 'pending' })
      const result = await platformActions[platform](job)
      applyResult(result)
    })
  }

  function handlePublishAll() {
    const platforms: PublishPlatform[] = ['nvs', 'linkedin', 'telegram', 'slack']
    setLoadingSet(new Set(platforms))
    startTransition(async () => {
      platforms.forEach((p) => addOptimistic({ platform: p, status: 'pending' }))
      const results = await publishAll(job, lang)
      results.forEach(applyResult)
    })
  }

  const allLoading = loadingSet.size === 4

  return (
    <Card variant="default">
      <Card.Header>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Card.Title>Публикация</Card.Title>
            <Chip size="sm" variant="soft" color="default">
              <Chip.Label>{lang.toUpperCase()}</Chip.Label>
            </Chip>
          </div>
          <Button
            variant="primary"
            size="sm"
            onPress={handlePublishAll}
            isDisabled={allLoading}
          >
            {allLoading && <Spinner size="sm" />}
            {allLoading ? 'Публикуем...' : 'Опубликовать везде'}
          </Button>
        </div>
      </Card.Header>

      <Card.Content>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PLATFORM_META.map(({ id, label, Icon }) => {
            const pub = optimisticMap[id]
            const status: PublishStatus = pub?.status ?? 'idle'
            const isLoading = loadingSet.has(id)

            return (
              <Card key={id} variant="secondary">
                <Card.Header>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon />
                      <Card.Title className="text-sm">{label}</Card.Title>
                    </div>
                    <StatusChip status={status} />
                  </div>
                </Card.Header>

                <Card.Content className="flex flex-col gap-2">
                  {status === 'error' && pub?.error_message && (
                    <p className="text-xs text-danger leading-snug">{pub.error_message}</p>
                  )}

                  {status === 'success' && pub?.post_url && (
                    <a
                      href={pub.post_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-accent hover:underline truncate"
                    >
                      {pub.post_url}
                    </a>
                  )}

                  {pub?.adapted_text && (
                    <details className="group">
                      <summary className="text-xs text-muted cursor-pointer list-none select-none flex items-center gap-1">
                        <span className="group-open:hidden">▶ Превью текста</span>
                        <span className="hidden group-open:inline">▼ Превью текста</span>
                      </summary>
                      <div className="mt-2 flex flex-col gap-1">
                        <p className="text-xs text-muted bg-surface rounded p-2 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                          {pub.adapted_text}
                        </p>
                        <div className="flex justify-end">
                          <CopyButton text={pub.adapted_text} />
                        </div>
                      </div>
                    </details>
                  )}
                </Card.Content>

                <Card.Footer>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onPress={() => handlePublish(id)}
                    isDisabled={isLoading || status === 'pending'}
                  >
                    {isLoading && <Spinner size="sm" />}
                    {isLoading
                      ? 'Публикуем...'
                      : status === 'success'
                        ? 'Переопубликовать'
                        : 'Опубликовать'}
                  </Button>
                </Card.Footer>
              </Card>
            )
          })}
        </div>
      </Card.Content>
    </Card>
  )
}
