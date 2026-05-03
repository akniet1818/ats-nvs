import Sidebar from '@/components/layout/Sidebar'
import ToastProvider from '@/components/layout/ToastProvider'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-[#F5F5F5] overflow-hidden">
      <Sidebar />
      <div className="flex-1 overflow-y-auto min-h-0">
        {children}
      </div>
      <ToastProvider />
    </div>
  )
}
