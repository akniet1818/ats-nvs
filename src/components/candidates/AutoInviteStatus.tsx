'use client'

import { Chip } from '@heroui/react'

interface Props {
  invitedAt: string
}

export default function AutoInviteStatus({ invitedAt }: Props) {
  const date = new Date(invitedAt).toLocaleDateString('ru', {
    day: 'numeric',
    month: 'long',
  })
  return (
    <Chip color="accent" variant="soft" size="sm">
      Приглашён на велком-кол · {date}
    </Chip>
  )
}
