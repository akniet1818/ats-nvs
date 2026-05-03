'use server'

import { getSupabaseAdmin } from '@/lib/supabase/server'
import { adaptForPlatform } from '@/lib/adapt-for-platform'
import type { Job, JobPublication, PublishPlatform, PublishResult } from '@/types/job'

type RecordPub = Omit<JobPublication, 'id' | 'created_at' | 'platform_post_id' | 'closed_at'> & {
  platform_post_id?: string | null
  closed_at?: string | null
}

async function recordPublication(pub: RecordPub): Promise<void> {
  await getSupabaseAdmin()
    .from('job_publications')
    .upsert(
      {
        job_id: pub.job_id,
        platform: pub.platform,
        status: pub.status,
        adapted_text: pub.adapted_text,
        post_url: pub.post_url,
        platform_post_id: pub.platform_post_id ?? null,
        error_message: pub.error_message,
        published_at: pub.published_at,
        closed_at: pub.closed_at ?? null,
      },
      { onConflict: 'job_id,platform' }
    )
}

export async function publishNvs(job: Job, lang: 'ru' | 'en' = 'ru'): Promise<PublishResult> {
  try {
    const applyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/careers/${job.id}`
    const adaptedText = adaptForPlatform(job, 'nvs', applyUrl, lang)

    const { error } = await getSupabaseAdmin()
      .from('jobs')
      .update({ is_published: true, status: 'active', published_lang: lang })
      .eq('id', job.id)

    if (error) throw new Error(error.message)

    await recordPublication({
      job_id: job.id,
      platform: 'nvs',
      status: 'success',
      adapted_text: adaptedText,
      post_url: applyUrl,
      error_message: null,
      published_at: new Date().toISOString(),
    })

    return { platform: 'nvs', status: 'success', url: applyUrl }
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error'
    await recordPublication({
      job_id: job.id,
      platform: 'nvs',
      status: 'error',
      adapted_text: null,
      post_url: null,
      error_message: error,
      published_at: null,
    })
    return { platform: 'nvs', status: 'error', error }
  }
}

interface LinkedInUgcPostBody {
  author: string
  lifecycleState: 'PUBLISHED'
  specificContent: {
    'com.linkedin.ugc.ShareContent': {
      shareCommentary: { text: string }
      shareMediaCategory: 'NONE'
    }
  }
  visibility: {
    'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC'
  }
}

export async function publishLinkedin(job: Job, lang: 'ru' | 'en' = 'ru'): Promise<PublishResult> {
  try {
    const applyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/careers/${job.id}`
    const adaptedText = adaptForPlatform(job, 'linkedin', applyUrl, lang)

    const token = process.env.LINKEDIN_ACCESS_TOKEN
    const author = process.env.LINKEDIN_AUTHOR_URN
    if (!token || !author) throw new Error('LinkedIn credentials not configured')

    const body: LinkedInUgcPostBody = {
      author,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text: adaptedText },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    }

    const res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const detail = await res.text()
      throw new Error(`LinkedIn API ${res.status}: ${detail}`)
    }

    const postId = res.headers.get('x-restli-id') ?? ''
    const postUrl = postId ? `https://www.linkedin.com/feed/update/${postId}/` : undefined

    await recordPublication({
      job_id: job.id,
      platform: 'linkedin',
      status: 'success',
      adapted_text: adaptedText,
      post_url: postUrl ?? null,
      error_message: null,
      published_at: new Date().toISOString(),
    })

    return { platform: 'linkedin', status: 'success', url: postUrl }
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error'
    await recordPublication({
      job_id: job.id,
      platform: 'linkedin',
      status: 'error',
      adapted_text: null,
      post_url: null,
      error_message: error,
      published_at: null,
    })
    return { platform: 'linkedin', status: 'error', error }
  }
}

export async function publishTelegram(job: Job, lang: 'ru' | 'en' = 'ru'): Promise<PublishResult> {
  try {
    const applyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/careers/${job.id}`
    const adaptedText = adaptForPlatform(job, 'telegram', applyUrl, lang)

    const token = process.env.TELEGRAM_BOT_TOKEN
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN not configured')

    const channelIds = (process.env.TELEGRAM_CHANNEL_IDS ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    if (channelIds.length === 0) throw new Error('No TELEGRAM_CHANNEL_IDS configured')

    const results = await Promise.allSettled(
      channelIds.map(async (chatId) => {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: adaptedText, parse_mode: 'HTML' }),
        })
        if (!res.ok) {
          const detail = (await res.json()) as { description?: string }
          throw new Error(`Telegram channel ${chatId}: ${detail.description ?? String(res.status)}`)
        }
        const json = (await res.json()) as { result?: { message_id: number } }
        return { chat_id: chatId, message_id: json.result?.message_id }
      })
    )

    const failures = results
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      .map((r) => (r.reason instanceof Error ? r.reason.message : String(r.reason)))

    if (failures.length > 0) throw new Error(failures.join('; '))

    const messageIds = results
      .filter((r): r is PromiseFulfilledResult<{ chat_id: string; message_id: number | undefined }> => r.status === 'fulfilled')
      .map((r) => r.value)
      .filter((m) => m.message_id != null)

    await recordPublication({
      job_id: job.id,
      platform: 'telegram',
      status: 'success',
      adapted_text: adaptedText,
      post_url: null,
      platform_post_id: messageIds.length > 0 ? JSON.stringify(messageIds) : null,
      error_message: null,
      published_at: new Date().toISOString(),
    })

    return { platform: 'telegram', status: 'success' }
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error'
    await recordPublication({
      job_id: job.id,
      platform: 'telegram',
      status: 'error',
      adapted_text: null,
      post_url: null,
      error_message: error,
      published_at: null,
    })
    return { platform: 'telegram', status: 'error', error }
  }
}

export async function publishSlack(job: Job, lang: 'ru' | 'en' = 'ru'): Promise<PublishResult> {
  try {
    const applyUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/careers/${job.id}`
    const adaptedText = adaptForPlatform(job, 'slack', applyUrl, lang)

    const webhookUrl = process.env.SLACK_WEBHOOK_URL
    if (!webhookUrl) throw new Error('SLACK_WEBHOOK_URL not configured')

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: adaptedText }),
    })

    if (!res.ok) {
      const detail = await res.text()
      throw new Error(`Slack webhook ${res.status}: ${detail}`)
    }

    await recordPublication({
      job_id: job.id,
      platform: 'slack',
      status: 'success',
      adapted_text: adaptedText,
      post_url: null,
      error_message: null,
      published_at: new Date().toISOString(),
    })

    return { platform: 'slack', status: 'success' }
  } catch (err) {
    const error = err instanceof Error ? err.message : 'Unknown error'
    await recordPublication({
      job_id: job.id,
      platform: 'slack',
      status: 'error',
      adapted_text: null,
      post_url: null,
      error_message: error,
      published_at: null,
    })
    return { platform: 'slack', status: 'error', error }
  }
}

export async function publishAll(job: Job, lang: 'ru' | 'en' = 'ru'): Promise<PublishResult[]> {
  const settled = await Promise.allSettled([
    publishNvs(job, lang),
    publishLinkedin(job, lang),
    publishTelegram(job, lang),
    publishSlack(job, lang),
  ])

  const platforms: PublishPlatform[] = ['nvs', 'linkedin', 'telegram', 'slack']
  return settled.map((result, i) => {
    if (result.status === 'fulfilled') return result.value
    return {
      platform: platforms[i],
      status: 'error' as const,
      error: result.reason instanceof Error ? result.reason.message : 'Unknown error',
    }
  })
}
