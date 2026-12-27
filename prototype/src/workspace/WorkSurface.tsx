import { useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react'
import { createPortal } from 'react-dom'
import { defaultDropAnimationSideEffects, DndContext, DragOverlay, MeasuringStrategy, MouseSensor, TouchSensor, pointerWithin, useDndContext, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { ChevronDown, Columns3, List, Rows3 } from 'lucide-react'
import type { Order } from '../data'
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

type Move = { id: string; label: string; run: () => void }
const dropAnimation = { duration: 180, easing: 'cubic-bezier(.23, 1, .32, 1)', sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '.3' } } }) }
const canStartDrag = (event: SyntheticEvent) => !(event.target instanceof Element && event.target.closest('[data-board-control], input, select, textarea, a'))

export function WorkBoard({ label, children }: { label: string; children: ReactNode }) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  )
  const [preview, setPreview] = useState<ReactNode>(null)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return <DndContext sensors={sensors} measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
    collisionDetection={args => pointerWithin(args).filter(({id}) => (args.active.data.current?.moves as Move[] | undefined)?.some(move => move.id === id))}
    onDragStart={({active}) => setPreview(active.data.current?.preview)}
    onDragCancel={() => setPreview(null)}
    onDragEnd={({active, over}) => {
      setPreview(null)
      const move = (active.data.current?.moves as Move[] | undefined)?.find(move => move.id === over?.id)
      move?.run()
    }}>
    <div className="ws-board" role="region" aria-label={label} tabIndex={0}>{children}</div>
    {createPortal(<DragOverlay zIndex={60} style={{pointerEvents:'none'}} dropAnimation={reduceMotion ? null : dropAnimation}>
      {preview && <div className="workspace-theme ws-fidelity ws-drag-preview" aria-hidden="true" ref={node=>{if(node)node.inert=true}}>
        <div className="ws-workspace">{preview}</div>
      </div>}
    </DragOverlay>, document.body)}
  </DndContext>
}

export function WorkDragCard({ id, label, moves, children }: { id: string; label: string; moves: Move[]; children: ReactNode }) {
  const {setNodeRef, listeners, isDragging} = useDraggable({ id, data: {preview:children,moves}, disabled: !moves.length })
  if (!moves.length) return <>{children}</>
  return <div className="ws-drag-card" ref={setNodeRef} data-dragging={isDragging}
    onMouseDown={event=>{if(canStartDrag(event))listeners?.onMouseDown(event)}}
    onTouchStart={event=>{if(canStartDrag(event))listeners?.onTouchStart(event)}}>
    {children}
    <select className="ws-drag-select" aria-label={`Pindahkan ${label} ke tahap`} value="" onChange={event => moves.find(move => move.id === event.target.value)?.run()}>
      <option value="" disabled>Pindahkan ke…</option>
      {moves.map(move => <option key={move.id} value={move.id}>{move.label}</option>)}
    </select>
  </div>
}

export function WorkBoardLane({ id, title, count, color, children, visible = true, empty = 'Belum ada pekerjaan' }: {
  id: string; title: string; count?: number; color: string; children: ReactNode; visible?: boolean; empty?: string
}) {
  const {active, activeNodeRect} = useDndContext()
  const valid = (active?.data.current?.moves as Move[] | undefined)?.some(move => move.id === id)
  const {setNodeRef, isOver} = useDroppable({id, disabled: !visible && !valid})
  if (!visible && !valid) return null
  return <section ref={setNodeRef} className="ws-column" data-drop={valid ? isOver ? 'over' : 'valid' : undefined} aria-label={title} style={{ '--lane-color': color, '--ws-drop-height': `${activeNodeRect?.height ?? 0}px` } as CSSProperties}>
    <header className="ws-lane-header"><h2 className="ws-column-head"><span className="ws-lane-dot" />{title}{count!==undefined&&<span className="count">{count}</span>}</h2></header>
    <div className="ws-column-scroll"><div className="ws-drop-slot" aria-hidden="true"/><div className="ws-lane-cards">
      {count ? children : <p className="ws-column-empty">{empty}</p>}
    </div></div>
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
