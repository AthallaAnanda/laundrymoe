import { useState, type CSSProperties, type ReactNode } from 'react'
import { ChevronDown, Columns3, List, Rows3 } from 'lucide-react'
import type { Order } from '@laundrymoe/domain/data'
import { TableDetailProvider } from './TableDetail'
import './work-surface.css'

export type WorkSort = 'default' | 'code' | 'customer' | 'assignee' | 'pickup'
export type WorkSortDirection = 'asc' | 'desc'
export function compareWorkValues(left:string|undefined, right:string|undefined, direction:WorkSortDirection) {
  if (!left || !right) return left ? -1 : right ? 1 : 0
  return left.localeCompare(right, 'id-ID', { numeric: true }) * (direction === 'desc' ? -1 : 1)
}
export function compareWorkOrders(sort: WorkSort, direction: WorkSortDirection = 'asc', assignee?: (order:Order)=>string|undefined) {
  return (a: Order, b: Order) => {
    if (sort === 'default') return 0
    const value = (order:Order) => sort === 'code' ? order.code : sort === 'customer' ? order.customerName : sort === 'assignee' ? assignee?.(order) : order.pickupAt
    const left = value(a), right = value(b)
    return compareWorkValues(left,right,direction)
  }
}

export function WorkViewTabs({ view, onChange, label, grouping }: {
  view: 'board' | 'list'; onChange: (view: 'board' | 'list') => void; label: string; grouping: string
}) {
  return <div className="ws-project-viewbar">
    <div className="ws-view-switch" role="group" aria-label={label}>
      <button type="button" aria-pressed={view === 'list'} onClick={() => onChange('list')}><List size={16} />Daftar</button>
      <button type="button" aria-pressed={view === 'board'} onClick={() => onChange('board')}><Columns3 size={16} />Papan</button>
    </div>
    <span className="ws-view-grouping"><Rows3 size={14} />{grouping}</span>
  </div>
}

export function WorkBoardLane({ title, count, color, children, empty = 'Belum ada pekerjaan' }: {
  title: string; count: number; color: string; children: ReactNode; empty?: string
}) {
  return <section className="ws-column" aria-label={title} style={{ '--lane-color': color } as CSSProperties}>
    <header className="ws-lane-header"><h2 className="ws-column-head"><span className="ws-lane-dot" />{title}<span className="count">{count}</span></h2></header>
    <div className="ws-column-scroll">{count ? children : <p className="ws-column-empty">{empty}</p>}</div>
  </section>
}

export function GroupedWorkList<T>({ label, columns, groups, renderRow, grouped = true }: {
  label: string
  columns: { label: string; width: string }[]
  groups: { id: string; label: string; color: string; items: T[] }[]
  renderRow: (item: T) => ReactNode
  grouped?: boolean
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setCollapsed(previous => {
    const next = new Set(previous)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  return <TableDetailProvider><div className="ws-project-list-scroll" role="region" aria-label={label} tabIndex={0}>
    <table className="ws-project-list" aria-label={label}>
      <colgroup>{columns.map(column => <col key={column.label} style={{ width: column.width }} />)}</colgroup>
      <thead><tr>{columns.map(column => <th key={column.label} scope="col">{column.label}</th>)}</tr></thead>
      {groups.filter(group => group.items.length).map(group => <tbody key={group.id}>
        {grouped&&<tr className="ws-list-group-heading"><th colSpan={columns.length} scope="rowgroup"><button type="button" aria-expanded={!collapsed.has(group.id)} onClick={() => toggle(group.id)}><ChevronDown size={16} /><span className="ws-lane-dot" style={{ background: group.color }} />{group.label}<span className="count">{group.items.length}</span></button></th></tr>}
        {(!grouped||!collapsed.has(group.id)) && group.items.map(renderRow)}
      </tbody>)}
    </table>
  </div></TableDetailProvider>
}
