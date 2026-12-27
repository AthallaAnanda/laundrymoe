import { useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import './interactions.css'

export default function WorkspacePopover({ open, onClose, anchor, title, width = 360, placement = 'anchor', role = 'dialog', children, className = '', dismissOnScroll = true }: {
  open: boolean; onClose: () => void; anchor?: RefObject<HTMLElement>; title: string; width?: number; placement?: 'anchor' | 'search'; role?: 'dialog' | 'menu'; children: ReactNode; className?: string; dismissOnScroll?:boolean
}) {
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const id = useId()
  const [position, setPosition] = useState({ left: 12, top: 12, maxHeight: 600, width, transformOrigin: 'top right' })
  useLayoutEffect(() => {
    if (!open || !panel.current) return
    const element = panel.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const update = () => {
      const rect = anchor?.current?.getBoundingClientRect()
      const availableWidth = Math.min(width, window.innerWidth - 24)
      const below = rect ? window.innerHeight - rect.bottom - 20 : window.innerHeight - 24
      const above = rect ? rect.top - 20 : 0
      const upwards = placement === 'anchor' && below < 230 && above > below
      const top = placement === 'search' ? 8 : upwards ? Math.max(12, rect!.top - 8 - Math.min(element.scrollHeight, above)) : Math.max(12, (rect?.bottom ?? 4) + 8)
      const left = placement === 'search' ? (window.innerWidth - availableWidth) / 2 : Math.max(12, Math.min((rect?.right ?? availableWidth + 12) - availableWidth, window.innerWidth - availableWidth - 12))
      setPosition({
        left, top, width: availableWidth, maxHeight: Math.max(120, upwards ? rect!.top - top - 8 : window.innerHeight - top - 12),
        transformOrigin: `${rect ? Math.max(0, Math.min(availableWidth, rect.left + rect.width / 2 - left)) : availableWidth / 2}px ${upwards ? 'bottom' : 'top'}`,
      })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    const controls = () => [...element.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]')].filter(control => control.getClientRects().length && !control.closest('[hidden], [inert]'))
    const initial = element.querySelector<HTMLElement>('[data-popover-autofocus], [role="menuitemradio"][aria-checked="true"]') ?? controls()[0] ?? element
    initial.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      const layers = document.querySelectorAll('.ws-popover')
      if (event.defaultPrevented || layers[layers.length - 1] !== element) return
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close.current(); return }
      if (role !== 'menu') return
      const items = controls()
      const index = items.indexOf(document.activeElement as HTMLElement)
      let next: number | undefined
      if (event.key === 'ArrowDown') next = (index + 1) % items.length
      if (event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length
      if (event.key === 'Home') next = 0
      if (event.key === 'End') next = items.length - 1
      if (next !== undefined && items[next]) { event.preventDefault(); items[next].focus() }
    }
    const focus = (event: FocusEvent) => {
      const target = event.target as Node
      if (!element.contains(target) && !anchor?.current?.contains(target) && !document.querySelector('.ws-popover:last-child')?.contains(target)) close.current()
    }
    const scroll = (event: Event) => { if (event.target instanceof Node && element.contains(event.target)) return; if(dismissOnScroll)close.current();else update() }
    document.addEventListener('keydown', keydown)
    document.addEventListener('focusin', focus)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', scroll, true)
    return () => {
      observer.disconnect()
      document.removeEventListener('keydown', keydown)
      document.removeEventListener('focusin', focus)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', scroll, true)
      if (previous?.isConnected && !previous.closest('[inert]')) previous.focus({ preventScroll: true })
    }
  }, [open, anchor, width, placement, role, dismissOnScroll])
  if (!open) return null
  return createPortal(<div className="workspace-theme ws-popover-layer">
    <button type="button" className="ws-popover-backdrop" aria-label={`Tutup ${title.toLocaleLowerCase('id-ID')}`} tabIndex={-1} onClick={onClose}/>
    <div ref={panel} id={id} className={`ws-popover ${className}`} data-placement={placement} role={role} aria-label={title} aria-modal={role === 'dialog' ? false : undefined} tabIndex={-1} style={position}>{children}</div>
  </div>, document.body)
}
