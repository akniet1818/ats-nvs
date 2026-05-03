'use client'

import { Button, Card, Description } from '@heroui/react'
import { Calendar } from 'lucide-react'

type WelcomeContentProps =
  | { variant: 'invalid' }
  | {
      variant: 'valid'
      firstName: string
      jobTitle: string | null
      calendlyLink: string
      videoUrl: string | null
    }

const EXPECT_ITEMS = [
  'Расскажем о компании, команде и культуре без шаблонных фраз',
  'Объясним, какие задачи вас ждут в первые месяцы',
  'Ответим на ваши вопросы честно',
] as const

export default function WelcomeContent(props: WelcomeContentProps) {
  if (props.variant === 'invalid') {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-4 py-16">
        <Card
          variant="secondary"
          className="w-full max-w-md border border-white/10 bg-[#141414] shadow-none"
        >
          <Card.Header>
            <Card.Title className="text-2xl font-bold text-white">Ссылка недействительна</Card.Title>
            <Card.Description className="text-gray-400 text-base leading-relaxed">
              Эта страница больше не доступна или срок приглашения истёк.
            </Card.Description>
          </Card.Header>
        </Card>
      </div>
    )
  }

  const { firstName, jobTitle, calendlyLink, videoUrl } = props

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 sm:py-20">
        <div className="w-full max-w-xl flex flex-col items-center text-center">
          <header className="mb-10 sm:mb-12">
            <span className="text-xl font-bold tracking-tight text-white">NVS</span>
            <span className="text-gray-500 text-sm ml-2">Nomad Venture Studio</span>
          </header>

          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-4 tracking-tight text-balance">
            {firstName}, рады познакомиться 👋
          </h1>

          <p className="text-gray-400 text-base sm:text-lg mb-10 max-w-lg leading-relaxed text-pretty">
            {jobTitle ? `Вы откликнулись на позицию ${jobTitle}. ` : 'Спасибо за отклик. '}
            Мы хотим пообщаться лично — это займёт всего 15 минут.
          </p>

          {videoUrl ? (
            <Card
              variant="secondary"
              className="w-full mb-10 overflow-hidden p-0 border border-white/10 bg-black shadow-none rounded-2xl"
            >
              <div className="aspect-video w-full">
                <iframe
                  src={videoUrl}
                  className="h-full w-full border-0"
                  allowFullScreen
                  title="Приветствие от команды NVS"
                />
              </div>
            </Card>
          ) : null}

          <Card
            variant="secondary"
            className="w-full mb-10 border border-white/10 bg-[#161616] shadow-none text-left rounded-2xl"
          >
            <Card.Header className="pb-2">
              <Card.Title className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">
                Что будет на встрече
              </Card.Title>
            </Card.Header>
            <Card.Content className="pt-0">
              <ul className="flex flex-col gap-4">
                {EXPECT_ITEMS.map((text) => (
                  <li key={text} className="flex gap-3 text-sm sm:text-base text-gray-200 leading-snug">
                    <span className="text-white shrink-0 font-medium" aria-hidden>
                      →
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </Card.Content>
          </Card>

          {calendlyLink ? (
            <div className="w-full max-w-md flex flex-col items-stretch gap-3">
              <Button
                fullWidth
                size="lg"
                className="h-14 rounded-2xl bg-white text-black font-semibold text-base hover:bg-gray-100 border-0 shadow-none data-[pressed]:bg-gray-200"
                onPress={() => window.open(calendlyLink, '_blank', 'noopener,noreferrer')}
              >
                <Calendar aria-hidden className="size-5 shrink-0" />
                Записаться на велком-кол
              </Button>
              <Description className="text-center text-gray-500 text-sm">
                Выберите удобное время в календаре
              </Description>
            </div>
          ) : (
            <Card variant="transparent" className="w-full max-w-md bg-transparent shadow-none">
              <Card.Content className="py-0">
                <p className="text-center text-gray-500 text-sm leading-relaxed">
                  Мы свяжемся с вами в ближайшее время для согласования времени встречи.
                </p>
              </Card.Content>
            </Card>
          )}
        </div>
      </main>

      <footer className="px-6 pb-6 pt-2 flex justify-start">
        <div
          className="flex size-9 items-center justify-center rounded-full bg-white text-black text-xs font-bold"
          aria-hidden
        >
          N
        </div>
      </footer>
    </div>
  )
}
