'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@heroui/react'
import type { LucideIcon } from 'lucide-react'

interface Props {
  href: string
  label: string
  icon: LucideIcon
  collapsed: boolean
  matchPrefix?: string
}

export default function SidebarLink({ href, label, icon: Icon, collapsed, matchPrefix }: Props) {
  const pathname = usePathname()
  const isActive = matchPrefix ? pathname.startsWith(matchPrefix) : pathname === href

  const linkEl = (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full ${
        isActive
          ? 'bg-white text-black'
          : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
      } ${collapsed ? 'justify-center' : ''}`}
    >
      <Icon size={18} className="flex-shrink-0" />
      {!collapsed && <span>{label}</span>}
    </Link>
  )

  if (collapsed) {
    return (
      <TooltipRoot>
        <TooltipTrigger>{linkEl}</TooltipTrigger>
        <TooltipContent className="text-xs">{label}</TooltipContent>
      </TooltipRoot>
    )
  }

  return linkEl
}
