/** Public marketing / candidate flows: allow vertical scroll despite root body overflow-hidden */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-0 overflow-y-auto overflow-x-hidden">{children}</div>
}
