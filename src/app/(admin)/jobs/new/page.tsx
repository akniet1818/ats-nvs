import JobWizard from './JobWizard'

export const metadata = { title: 'Новая вакансия — NVS HR' }

export default function NewJobPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-2">Создать вакансию</h1>
      <p className="text-gray-500 text-sm mb-8">
        AI сгенерирует текст на основе ваших параметров
      </p>
      <JobWizard />
    </div>
  )
}
