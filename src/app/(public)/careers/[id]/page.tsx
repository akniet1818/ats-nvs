import { getSupabaseAdmin } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import type { Job, GeneratedJobContent } from '@/types/job'
import ApplyForm from './ApplyForm'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const { data: job } = await getSupabaseAdmin()
    .from('jobs')
    .select('title, grade, department')
    .eq('id', id)
    .eq('is_published', true)
    .single()

  if (!job) return { title: 'Вакансия — NVS' }
  return { title: `${job.title} (${job.grade}) — NVS` }
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">{title}</h3>
      <ul className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm text-gray-700">
            <span className="text-gray-400 mt-0.5">—</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default async function CareerJobPage({ params }: Props) {
  const { id } = await params

  const { data: job, error } = await getSupabaseAdmin()
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !job) notFound()

  if (job.status === 'closed') redirect(`/careers/${id}/closed`)
  if (job.status !== 'active' || !job.is_published) notFound()

  const typedJob = job as Job
  const lang = (typedJob.published_lang ?? 'ru') as 'ru' | 'en'
  const content = (typedJob.generated_content as GeneratedJobContent)[lang]

  const labels = lang === 'ru'
    ? { about: 'О нас', requirements: 'Требования', responsibilities: 'Обязанности', nice_to_have: 'Будет плюсом', experience: 'лет' }
    : { about: 'About us', requirements: 'Requirements', responsibilities: 'Responsibilities', nice_to_have: 'Nice to have', experience: 'years' }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <a
            href={process.env.NEXT_PUBLIC_NVS_SITE_URL ?? '/'}
            className="text-xs font-medium uppercase tracking-wider text-gray-400 hover:text-gray-600 transition-colors"
          >
            NVS
          </a>
          <span className="text-xs text-gray-300">·</span>
          <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
            {typedJob.department}
          </span>
        </div>
        <h1 className="text-3xl font-bold mb-2">{typedJob.title}</h1>
        <p className="text-sm text-gray-500">
          {typedJob.grade} · {typedJob.employment_type}
          {typedJob.experience_years ? ` · ${typedJob.experience_years}+ ${labels.experience}` : ''}
        </p>

        {typedJob.stack?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {typedJob.stack.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="mt-5">
          <ApplyForm jobId={id} jobTitle={typedJob.title} />
        </div>
      </div>

      {/* Job content */}
      <div className="flex flex-col gap-6">
        {content.description && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">
              {labels.about}
            </h3>
            <p className="text-sm text-gray-700 leading-relaxed">{content.description}</p>
          </div>
        )}
        <Section title={labels.requirements} items={content.requirements} />
        <Section title={labels.responsibilities} items={content.responsibilities} />
        <Section title={labels.nice_to_have} items={content.nice_to_have} />
      </div>

    </main>
  )
}
