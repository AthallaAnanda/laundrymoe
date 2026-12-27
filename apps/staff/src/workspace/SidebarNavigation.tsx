import { useId } from 'react'
import { Bell, LayoutDashboard, ListChecks, type Package } from 'lucide-react'
import './sidebar-navigation.css'

export type SidebarEntry = { id: string; label: string; icon: typeof Package; group: string }

type DashboardQueue = 'all' | 'mine' | 'attention'
type SidebarNavigationProps = {
  menus: SidebarEntry[]
  currentPage: string
  queue: DashboardQueue
  attentionCount: number
  onDashboard: (queue: DashboardQueue) => void
  onNavigate: (id: string) => void
}

const groupLabels: Record<string, string> = {
  PEKERJAAN: 'Operasional',
  'JEMPUT & ANTAR': 'Jemput & antar',
  'LAYANAN & KEUANGAN': 'Layanan & keuangan',
  'PENGGUNA & AKSES': 'Pengguna & akses',
  PENGATURAN: 'Pengaturan',
  'LAPORAN & SISTEM': 'Laporan & sistem',
}

const primaryLinks = [
  { queue: 'all', label: 'Beranda tim', icon: LayoutDashboard },
  { queue: 'mine', label: 'Tugas saya', icon: ListChecks },
  { queue: 'attention', label: 'Butuh perhatian', icon: Bell },
] as const

function SidebarGroup({ group, entries, currentPage, onNavigate }: {
  group: string
  entries: SidebarEntry[]
  currentPage: string
  onNavigate: (id: string) => void
}) {
  const id = useId()
  return <section className="ws-sidebar-group" aria-labelledby={id}>
    <h2 id={id} className="ws-sidebar-group-heading"><span>{groupLabels[group] ?? group}</span></h2>
    <div className="ws-sidebar-group-items">
      {entries.map(({ id: entryId, label, icon: Icon }) => <button
        key={entryId}
        type="button"
        className="ws-sidebar-subitem"
        aria-current={currentPage === entryId ? 'page' : undefined}
        aria-label={label}
        onClick={() => onNavigate(entryId)}
      >
        <span className="ws-sidebar-item-icon"><Icon size={16} aria-hidden="true" /></span>
        <span className="ws-sidebar-item-label">{label}</span>
      </button>)}
    </div>
  </section>
}

export default function SidebarNavigation({ menus, currentPage, queue, attentionCount, onDashboard, onNavigate }: SidebarNavigationProps) {
  const groups = [...new Set(menus.map(entry => entry.group))]

  return <nav className="ws-sidebar-navigation" aria-label="Navigasi workspace">
    <div className="ws-primary-nav">
      {primaryLinks.map(({ queue: targetQueue, label, icon: Icon }) => <button
        key={targetQueue}
        type="button"
        className="ws-nav-link"
        aria-label={label}
        aria-current={currentPage === 'dashboard' && queue === targetQueue ? 'page' : undefined}
        onClick={() => onDashboard(targetQueue)}
      >
        <Icon size={16} aria-hidden="true" />
        <span className="ws-sidebar-primary-label">{label}</span>
        {targetQueue === 'attention' && <span className="ws-nav-count" aria-hidden="true">{attentionCount}</span>}
      </button>)}
    </div>
    {groups.map(group => <SidebarGroup
      key={group}
      group={group}
      entries={menus.filter(entry => entry.group === group)}
      currentPage={currentPage}
      onNavigate={onNavigate}
    />)}
  </nav>
}
