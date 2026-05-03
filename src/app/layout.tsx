import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'NVS HR',
  description: 'NVS Internal HR System',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="bg-background text-foreground antialiased overflow-hidden">{children}</body>
    </html>
  )
}
