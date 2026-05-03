'use client'

import { Card, Tabs } from '@heroui/react'
import type { GeneratedJobContent } from '@/types/job'
import IconRussia from '@/components/icons/IconRussia'
import IconUnitedStates from '@/components/icons/IconUnitedStates'

interface Props {
  content: GeneratedJobContent
  onLangChange?: (lang: 'ru' | 'en') => void
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold text-muted uppercase tracking-widest">{title}</h3>
      <ul className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm">
            <span className="text-muted mt-0.5 shrink-0">—</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function JobDetail({ content, onLangChange }: Props) {
  return (
    <Card variant="default" className="mb-6">
      <Card.Content className="pt-4">
        <Tabs
          defaultSelectedKey="ru"
          onSelectionChange={(key) => onLangChange?.(key as 'ru' | 'en')}
        >
          <Tabs.ListContainer>
            <Tabs.List aria-label="Язык">
              <Tabs.Tab id="ru">
                <IconRussia size="16px" className="mr-1.5" />
                RU
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="en">
                <IconUnitedStates size="16px" className="mr-1.5" />
                EN
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>

          <Tabs.Panel id="ru">
            <div className="flex flex-col gap-5 pt-5">
              {content.ru.description && (
                <div>
                  <h3 className="text-xs font-semibold text-muted uppercase tracking-widest mb-2">О нас</h3>
                  <p className="text-sm leading-relaxed">{content.ru.description}</p>
                </div>
              )}
              <Section title="Требования" items={content.ru.requirements} />
              <Section title="Обязанности" items={content.ru.responsibilities} />
              <Section title="Будет плюсом" items={content.ru.nice_to_have} />
            </div>
          </Tabs.Panel>

          <Tabs.Panel id="en">
            <div className="flex flex-col gap-5 pt-5">
              {content.en.description && (
                <div>
                  <h3 className="text-xs font-semibold text-muted uppercase tracking-widest mb-2">About us</h3>
                  <p className="text-sm leading-relaxed">{content.en.description}</p>
                </div>
              )}
              <Section title="Requirements" items={content.en.requirements} />
              <Section title="Responsibilities" items={content.en.responsibilities} />
              <Section title="Nice to have" items={content.en.nice_to_have} />
            </div>
          </Tabs.Panel>
        </Tabs>
      </Card.Content>
    </Card>
  )
}
