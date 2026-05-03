'use client'

import { useState } from 'react'
import { Button, Label, Select, ListBox, ListBoxItem, Spinner, TagGroupRoot, TagGroupList, TagRoot, FieldErrorRoot } from '@heroui/react'
import TagInput from './TagInput'
import type { JobFormInput, GeneratedJobContent } from '@/types/job'

const ROLES = [
  { id: 'Frontend Developer',   stack: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Vite'] },
  { id: 'Backend Developer',    stack: ['Node.js', 'Python', 'PostgreSQL', 'Redis', 'REST API', 'Docker'] },
  { id: 'Full Stack Developer', stack: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Next.js'] },
  { id: 'Mobile Developer',     stack: ['React Native', 'TypeScript', 'Expo', 'iOS', 'Android'] },
  { id: 'DevOps Engineer',      stack: ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Terraform', 'Linux'] },
  { id: 'Data Analyst',         stack: ['Python', 'SQL', 'Power BI', 'Excel', 'Tableau'] },
  { id: 'ML/AI Engineer',       stack: ['Python', 'TensorFlow', 'PyTorch', 'scikit-learn', 'SQL', 'LangChain'] },
  { id: 'UX/UI Designer',       stack: ['Figma', 'Adobe XD', 'Sketch', 'Prototyping', 'User Research'] },
  { id: 'Product Manager',      stack: ['Figma', 'Jira', 'Google Analytics', 'Roadmapping', 'SQL'] },
  { id: 'Project Manager',      stack: ['Jira', 'Confluence', 'Scrum', 'Agile', 'MS Project'] },
  { id: 'QA Engineer',          stack: ['Selenium', 'Jest', 'Cypress', 'Postman', 'SQL', 'TestRail'] },
  { id: 'Business Analyst',     stack: ['SQL', 'Excel', 'Tableau', 'Jira', 'Power BI', 'BPMN'] },
  { id: 'Marketing Manager',    stack: ['Google Analytics', 'Meta Ads', 'SEO', 'Figma', 'Notion'] },
  { id: 'Security Engineer',    stack: ['OWASP', 'Burp Suite', 'Nmap', 'Python', 'Linux', 'Wireshark'] },
]

const GRADES = [
  { id: 'junior', label: 'Джуниор' },
  { id: 'middle', label: 'Мидл' },
  { id: 'senior', label: 'Сеньор' },
  { id: 'lead', label: 'Лид' },
]

const EXPERIENCE_OPTIONS = [
  { value: 1, label: '1 год' },
  { value: 2, label: '2 года' },
  { value: 3, label: '3 года' },
  { value: 4, label: '4 года' },
  { value: 5, label: '5 лет' },
  { value: 6, label: '6 лет' },
  { value: 7, label: '7+ лет' },
]

const DEPARTMENTS = [
  { id: 'Marketing',   label: 'Marketing' },
  { id: 'Development', label: 'Development' },
  { id: 'Product',     label: 'Product' },
  { id: 'Payment',     label: 'Payment' },
  { id: 'Operation',   label: 'Operation' },
  { id: 'Support',     label: 'Support' },
]

const EMPLOYMENT_TYPES = [
  { id: 'full-time', label: 'Полная занятость' },
  { id: 'part-time', label: 'Частичная занятость' },
  { id: 'contract',  label: 'Контракт' },
]

interface JobFormProps {
  onGenerated: (content: GeneratedJobContent, formData: JobFormInput, rawPrompt: string) => void
}

export default function JobForm({ onGenerated }: JobFormProps) {
  const [form, setForm] = useState<Partial<JobFormInput>>({ stack: [] })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function set<K extends keyof JobFormInput>(key: K, value: JobFormInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleRoleSelect(roleId: string) {
    const role = ROLES.find((r) => r.id === roleId)
    setForm((prev) => ({
      ...prev,
      title: roleId,
      stack: role?.stack ?? prev.stack ?? [],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const newErrors: Record<string, string> = {}
    if (!form.title) newErrors.title = 'Выберите должность'
    if (!form.grade) newErrors.grade = 'Выберите грейд'
    if (!form.stack || form.stack.length === 0) newErrors.stack = 'Добавьте хотя бы одну технологию'
    if (!form.experience_years) newErrors.experience_years = 'Укажите опыт'
    if (!form.department) newErrors.department = 'Выберите отдел'
    if (!form.employment_type) newErrors.employment_type = 'Выберите тип занятости'

    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setLoading(true)

    try {
      const res = await fetch('/api/jobs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const json = await res.json()

      if (json.error) {
        setErrors({ _form: json.error })
        return
      }

      const { raw_prompt, ...content } = json.data
      onGenerated(content as GeneratedJobContent, form as JobFormInput, raw_prompt as string)
    } catch {
      setErrors({ _form: 'Не удалось связаться с сервером. Попробуйте ещё раз.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

      {/* Title — role dropdown */}
      <Select
        selectedKey={form.title ?? null}
        onSelectionChange={(key) => { if (key) { handleRoleSelect(key as string); setErrors((e) => ({ ...e, title: '' })) } }}
        isDisabled={loading}
        isInvalid={!!errors.title}
        fullWidth
      >
        <Label>Название должности</Label>
        <Select.Trigger>
          <span>{form.title ?? 'Выберите должность'}</span>
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox items={ROLES}>
            {(item) => (
              <ListBoxItem id={item.id} textValue={item.id}>
                {item.id}
              </ListBoxItem>
            )}
          </ListBox>
        </Select.Popover>
        <FieldErrorRoot>{errors.title}</FieldErrorRoot>
      </Select>

      {/* Grade */}
      <Select
        selectedKey={form.grade ?? null}
        onSelectionChange={(key) => { if (key) { set('grade', key as JobFormInput['grade']); setErrors((e) => ({ ...e, grade: '' })) } }}
        isDisabled={loading}
        isInvalid={!!errors.grade}
        fullWidth
      >
        <Label>Грейд</Label>
        <Select.Trigger>
          <span>{GRADES.find((g) => g.id === form.grade)?.label ?? 'Выберите грейд'}</span>
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox items={GRADES}>
            {(item) => (
              <ListBoxItem id={item.id} textValue={item.label}>
                {item.label}
              </ListBoxItem>
            )}
          </ListBox>
        </Select.Popover>
        <FieldErrorRoot>{errors.grade}</FieldErrorRoot>
      </Select>

      {/* Stack — auto-populated from role, editable */}
      <div className="flex flex-col gap-1">
        <TagInput
          label="Стек / технологии"
          value={form.stack ?? []}
          onChange={(tags) => { set('stack', tags); if (tags.length > 0) setErrors((e) => ({ ...e, stack: '' })) }}
        />
        {errors.stack && <p className="text-sm text-red-600">{errors.stack}</p>}
      </div>

      {/* Experience — tag group selector */}
      <TagGroupRoot
        selectionMode="single"
        selectedKeys={form.experience_years ? new Set([String(form.experience_years)]) : new Set()}
        onSelectionChange={(keys) => {
          const key = [...keys][0]
          if (key) { set('experience_years', Number(key)); setErrors((e) => ({ ...e, experience_years: '' })) }
        }}
        disabledKeys={loading ? new Set(EXPERIENCE_OPTIONS.map((o) => String(o.value))) : new Set()}
      >
        <Label>Опыт (лет)</Label>
        <TagGroupList items={EXPERIENCE_OPTIONS} className="flex flex-wrap gap-2 mt-1">
          {(item) => <TagRoot id={String(item.value)}>{item.label}</TagRoot>}
        </TagGroupList>
      </TagGroupRoot>
      {errors.experience_years && <p className="-mt-3 text-sm text-red-600">{errors.experience_years}</p>}

      {/* Department */}
      <Select
        selectedKey={form.department ?? null}
        onSelectionChange={(key) => { if (key) { set('department', key as string); setErrors((e) => ({ ...e, department: '' })) } }}
        isDisabled={loading}
        isInvalid={!!errors.department}
        fullWidth
      >
        <Label>Отдел</Label>
        <Select.Trigger>
          <span>{form.department ?? 'Выберите отдел'}</span>
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox items={DEPARTMENTS}>
            {(item) => (
              <ListBoxItem id={item.id} textValue={item.label}>
                {item.label}
              </ListBoxItem>
            )}
          </ListBox>
        </Select.Popover>
        <FieldErrorRoot>{errors.department}</FieldErrorRoot>
      </Select>

      {/* Employment type */}
      <Select
        selectedKey={form.employment_type ?? null}
        onSelectionChange={(key) => { if (key) { set('employment_type', key as JobFormInput['employment_type']); setErrors((e) => ({ ...e, employment_type: '' })) } }}
        isDisabled={loading}
        isInvalid={!!errors.employment_type}
        fullWidth
      >
        <Label>Тип занятости</Label>
        <Select.Trigger>
          <span>{EMPLOYMENT_TYPES.find((t) => t.id === form.employment_type)?.label ?? 'Выберите тип'}</span>
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox items={EMPLOYMENT_TYPES}>
            {(item) => (
              <ListBoxItem id={item.id} textValue={item.label}>
                {item.label}
              </ListBoxItem>
            )}
          </ListBox>
        </Select.Popover>
        <FieldErrorRoot>{errors.employment_type}</FieldErrorRoot>
      </Select>

      {errors._form && <p className="text-sm text-red-600">{errors._form}</p>}

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isDisabled={loading}
      >
        {loading && <Spinner size="sm" />}
        {loading ? 'Claude генерирует вакансию...' : 'Сгенерировать'}
      </Button>
    </form>
  )
}
