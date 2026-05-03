'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Briefcase, Users, Calendar, Archive, ChevronLeft, ChevronRight, LogOut } from 'lucide-react'
import SidebarLink from './SidebarLink'
import { createBrowserSupabaseClient } from '@/lib/supabase/browser'

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const supabase = createBrowserSupabaseClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserEmail(user?.email ?? null)
    })
  }, [])

  async function handleLogout() {
    const supabase = createBrowserSupabaseClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside
      className={`flex flex-col h-screen bg-[#0F0F0F] flex-shrink-0 transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-white/5">
        {collapsed ? (
          <span className="text-white font-bold text-sm">NV</span>
        ) : (
          <span className="text-white font-bold text-base tracking-tight">NVS HR</span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col gap-1 px-2 pt-3">
        <SidebarLink
          href="/jobs"
          label="Вакансии"
          icon={Briefcase}
          collapsed={collapsed}
          matchPrefix="/jobs"
        />
        <SidebarLink
          href="/candidates"
          label="Кандидаты"
          icon={Users}
          collapsed={collapsed}
          matchPrefix="/candidates"
        />
        <SidebarLink
          href="/interviews"
          label="Интервью"
          icon={Calendar}
          collapsed={collapsed}
        />
        <SidebarLink
          href="/talent-pool"
          label="База резервных"
          icon={Archive}
          collapsed={collapsed}
          matchPrefix="/talent-pool"
        />
      </nav>

      {/* User + Logout */}
      <div className="px-2 pb-2 border-t border-white/5 pt-3">
        {userEmail && !collapsed && (
          <p className="text-gray-500 text-xs px-3 pb-2 truncate">{userEmail}</p>
        )}
        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-gray-200 hover:bg-white/5 transition-colors w-full ${
            collapsed ? 'justify-center' : ''
          }`}
          title="Выйти"
        >
          <LogOut size={16} className="flex-shrink-0" />
          {!collapsed && <span>Выйти</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed((p) => !p)}
        className={`flex items-center gap-2 px-4 py-4 text-gray-400 hover:text-gray-200 text-sm transition-colors ${
          collapsed ? 'justify-center' : ''
        }`}
      >
        {collapsed ? (
          <ChevronRight size={18} />
        ) : (
          <>
            <ChevronLeft size={18} />
            <span>Свернуть</span>
          </>
        )}
      </button>
    </aside>
  )
}
