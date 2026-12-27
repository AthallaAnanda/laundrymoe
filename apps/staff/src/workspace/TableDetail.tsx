import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Info } from 'lucide-react'
import { displayText } from '@laundrymoe/domain/displayText'
import './table-detail.css'

type Detail = { id: string; anchor: HTMLElement; title: string; notes: string[]; tone: 'warning' | 'neutral'; pinned: boolean }
type Controls = { activeId?: string; show: (detail: Detail, delayed?: boolean) => void; leave: () => void; cancel: () => void; dismiss: (id: string) => void }
const Context = createContext<Controls | null>(null)

// Text and contextual controls use separate tracks, even when a row has no note.
export function TableCell({ children, secondary, detail }: { children: ReactNode; secondary?: ReactNode; detail?: ReactNode }) {
  return <span className="ws-table-cell">
    <span className="ws-table-cell-content">{children}{secondary && <span className="ws-table-cell-secondary">{secondary}</span>}</span>
    <span className="ws-table-cell-detail-slot">{detail}</span>
  </span>
}

export function TableStatus({ children, tone = 'neutral' }: { children: string; tone?: 'neutral' | 'amber' | 'blue' | 'rose' | 'green' | 'violet' }) {
  return <span className="ws-table-status" data-tone={tone} title={children}>{displayText(children)}</span>
}

// One floating surface per table. Closed details have no scroll listeners or DOM.
export function TableDetailProvider({ children }: { children: ReactNode }) {
  const [entry, setEntry] = useState<Detail | null>(null)
  const current = useRef(entry)
  const panel = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const cancel = useCallback(() => { clearTimeout(timer.current) }, [])
  const update = useCallback((next: Detail | null) => { current.current = next; setEntry(next) }, [])
  const close = useCallback(() => { cancel(); update(null) }, [cancel, update])
  const dismiss = useCallback((id: string) => { if (current.current?.id === id) close(); else cancel() }, [close, cancel])
  const show = useCallback((detail: Detail, delayed = false) => {
    cancel()
    if (current.current?.pinned && !detail.pinned) return
    if (detail.pinned && current.current?.id === detail.id && current.current.pinned) { update(null); return }
    const open = () => { if (detail.anchor.isConnected) update(detail) }
    if (delayed) timer.current = setTimeout(open, 220)
    else open()
  }, [cancel, update])
  const leave = useCallback(() => {
    cancel()
    if (!current.current?.pinned) timer.current = setTimeout(() => update(null), 140)
  }, [cancel, update])
  useEffect(() => cancel, [cancel])

  useLayoutEffect(() => {
    if (!entry || !panel.current) return
    const element = panel.current
    const position = () => {
      if (!entry.anchor.isConnected) { close(); return }
      const rect = entry.anchor.getBoundingClientRect()
      const width = Math.min(320, innerWidth - 24)
      element.style.width = `${width}px`
      const height = Math.min(element.scrollHeight, innerHeight - 24)
      const below = rect.bottom + 8
      const top = below + height <= innerHeight - 12 ? below : Math.max(12, rect.top - height - 8)
      Object.assign(element.style, { left: `${Math.max(12, Math.min(rect.right - width, innerWidth - width - 12))}px`, top: `${top}px`, maxHeight: `${innerHeight - top - 12}px` })
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(element)
    const outside = (event: PointerEvent) => { if (!entry.anchor.contains(event.target as Node) && !element.contains(event.target as Node)) close() }
    const scroll = (event: Event) => { if (!element.contains(event.target as Node)) close() }
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key, true)
    window.addEventListener('scroll', scroll, { capture: true, passive: true })
    window.addEventListener('resize', close)
    return () => {
      observer.disconnect()
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', close)
    }
  }, [entry, close])

  const controls = useMemo(() => ({ activeId: entry?.id, show, leave, cancel, dismiss }), [entry?.id, show, leave, cancel, dismiss])
  return <Context.Provider value={controls}>{children}{entry && createPortal(
    <div ref={panel} id={entry.id} className="workspace-theme ws-table-detail" role="tooltip" data-tone={entry.tone} onPointerEnter={cancel} onPointerLeave={leave}>
      <strong>{displayText(entry.title)}</strong>
      {entry.notes.map((note, index) => <p key={index}>{displayText(note)}</p>)}
    </div>, document.body,
  )}</Context.Provider>
}

export default function TableDetail({ title = 'Catatan', notes, label, tone = 'warning' }: { title?: string; notes: (string | undefined | false)[]; label: string; tone?: Detail['tone'] }) {
  const controls = useContext(Context)
  const id = useId()
  const dismiss = controls?.dismiss
  useEffect(() => () => dismiss?.(id), [dismiss, id])
  const content = notes.filter((note): note is string => typeof note === 'string' && !!note.trim())
  if (!content.length || !controls) return null
  const active = controls.activeId === id
  const show = (anchor: HTMLElement, pinned = false, delayed = false) => controls.show({ id, anchor, title, notes: content, tone, pinned }, delayed)
  return <button type="button" className="ws-table-detail-trigger" data-tone={tone} aria-label={`Lihat catatan ${label}`} aria-expanded={active} aria-describedby={active ? id : undefined}
    onPointerEnter={event => { if (event.pointerType === 'mouse') show(event.currentTarget, false, true) }}
    onPointerLeave={controls.leave}
    onFocus={event => { if (event.currentTarget.matches(':focus-visible')) show(event.currentTarget) }}
    onBlur={() => controls.dismiss(id)}
    onClick={event => { event.stopPropagation(); show(event.currentTarget, true) }}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') event.stopPropagation() }}>
    <Info size={16} aria-hidden="true" />
  </button>
}
