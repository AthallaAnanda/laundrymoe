import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import BrandLogo from '@laundrymoe/ui/components/BrandLogo'

export default function WorkspaceSidebar({ desktop, collapsed, open, onClose, onPin, onSearch, children, footer }: {
  desktop: boolean; collapsed: boolean; open: boolean; onClose: () => void; onPin: () => void; onSearch: () => void; children: ReactNode; footer: ReactNode
}) {
  const panel = useRef<HTMLElement>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const peeking = desktop && collapsed && !dismissed && (hovered || focused)
  const hidden = !desktop && !open

  useLayoutEffect(() => {
    setHovered(false)
    setFocused(false)
    setDismissed(false)
  }, [desktop, collapsed])

  useLayoutEffect(() => {
    const element = panel.current
    if (!element) return
    if (hidden && element.contains(document.activeElement)) document.querySelector<HTMLElement>('.ws-sidebar-open')?.focus({ preventScroll: true })
    element.inert = hidden
  }, [hidden])

  useLayoutEffect(() => {
    if (desktop || !open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const backgrounds = [...document.querySelectorAll<HTMLElement>('.ws-fidelity > .ws-body, .prototype-toolbar-internal')]
    const inertStates = backgrounds.map(element => element.inert)
    backgrounds.forEach(element => { element.inert = true })
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const controls = () => [...panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]') ?? []].filter(element => element.getClientRects().length && !element.closest('[inert]'))
    ;(controls()[0] ?? panel.current)?.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('.ws-modal-layer, .ws-popover-layer')) return
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab') return
      const items = controls(), first = items[0], last = items[items.length - 1]
      if (!first) { event.preventDefault(); panel.current?.focus(); return }
      if (!panel.current?.contains(document.activeElement)) { event.preventDefault(); first.focus() }
      else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => {
      document.removeEventListener('keydown', keydown)
      backgrounds.forEach((element, index) => { element.inert = inertStates[index] })
      document.body.style.overflow = overflow
      if (previous?.isConnected && !previous.closest('[inert]')) previous.focus({ preventScroll: true })
    }
  }, [desktop, open, onClose])

  return <>
    <button type="button" className="ws-sidebar-backdrop" data-open={!desktop && open} tabIndex={-1} aria-label="Tutup navigasi" aria-hidden={desktop || !open} onClick={onClose} />
    <div className="ws-sidebar-wrapper" data-collapsed={collapsed} data-open={open} data-peeking={peeking}
      onPointerEnter={event => { if (event.pointerType === 'mouse') { setHovered(true); setDismissed(false) } }}
      onPointerLeave={() => { setHovered(false); setDismissed(false) }}
      onFocusCapture={event => {
        if (!event.target.matches(':focus-visible')) return
        setFocused(true)
        // Escape returns focus to the toggle without reopening its preview.
        if (!event.currentTarget.contains(event.relatedTarget) || !event.target.closest('.ws-sidebar-collapse')) setDismissed(false)
      }}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
      onKeyDown={event => { if (event.key === 'Escape' && peeking) { event.preventDefault(); setDismissed(true); panel.current?.querySelector<HTMLButtonElement>('.ws-sidebar-collapse')?.focus() } }}>
      <aside ref={panel} id="workspace-sidebar" className="ws-sidebar" aria-label="Menu workspace" role={!desktop && open ? 'dialog' : undefined} aria-modal={!desktop && open ? true : undefined} aria-hidden={hidden} tabIndex={-1}>
        <div className="ws-sidebar-brand">
          <button type="button" className="ws-sidebar-collapse" aria-label={desktop ? collapsed ? 'Sematkan sidebar' : 'Ciutkan sidebar' : 'Tutup menu'} title={desktop ? collapsed ? 'Sematkan sidebar' : 'Ciutkan sidebar' : 'Tutup menu'} aria-controls="workspace-sidebar" aria-expanded={desktop ? !collapsed : open} onClick={desktop && collapsed ? onPin : onClose}>{desktop && collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
          <BrandLogo inverse />
        </div>
        <button type="button" className="ws-sidebar-search" aria-label="Cari pekerjaan" onClick={onSearch}><Search size={16} /><span>Cari pekerjaan</span><kbd>⌘ K</kbd></button>
        <div className="ws-sidebar-scroll">{children}</div>
        <div className="ws-sidebar-foot">{footer}</div>
      </aside>
    </div>
  </>
}
