import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { displayText } from '../displayText'
import './dialog.css'

export const dialogExitDuration = 150

// Nested dialogs share locks so closing a preview cannot unlock the workspace.
const locks = new WeakMap<HTMLElement, { count: number; inert: boolean; overflow: string }>()
export function lockWorkspaceSurface(element: HTMLElement, background: boolean) {
  const lock = locks.get(element) ?? { count: 0, inert: element.inert, overflow: element.style.overflow }
  lock.count++
  locks.set(element, lock)
  if (background) element.inert = true
  else element.style.overflow = 'hidden'
  return () => {
    if (--lock.count) return
    element.inert = lock.inert
    element.style.overflow = lock.overflow
    locks.delete(element)
  }
}

export default function WorkspaceDialog({ title, children, onClose, open, footer, variant }: {
  title: string; children: ReactNode; onClose: () => void; open: boolean; footer?: ReactNode; variant?: 'search'
}) {
  const titleId = useId()
  const layer = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const [mounted, setMounted] = useState(open)

  useLayoutEffect(() => {
    if (open) { setMounted(true); return }
    if (!mounted) return
    const panel = dialog.current
    const animations = panel?.getAnimations().filter(animation => animation.playState !== 'finished') ?? []
    if (!animations.length) { setMounted(false); return }
    let closing = true
    if (panel) panel.inert = true
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => { if (closing) setMounted(false) })
    return () => { closing = false; if (panel) panel.inert = false }
  }, [open, mounted])

  useLayoutEffect(() => {
    if (!mounted) return
    const surface = dialog.current
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const releaseBody = lockWorkspaceSurface(document.body, false)
    const backgrounds = document.querySelectorAll<HTMLElement>('#root, .ws-drawer-layer, .ws-modal-layer')
    const releases = Array.from(backgrounds).filter(element => element !== layer.current).map(element => lockWorkspaceSurface(element, true))
    const controls = () => Array.from(dialog.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]',
    ) ?? []).filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0 && !element.closest('[inert], [hidden]'))
    ;(controls()[0] ?? dialog.current)?.focus({ preventScroll: true })

    const keydown = (event: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('.ws-modal-layer [role="dialog"]')
      if (event.defaultPrevented || document.querySelector('.ws-popover-layer') || dialogs[dialogs.length - 1] !== dialog.current) return
      if (layer.current?.dataset.state === 'closing') { if (event.key === 'Tab' || event.key === 'Escape') event.preventDefault(); return }
      if (event.key === 'Escape') { event.preventDefault(); close.current() }
      if (event.key !== 'Tab') return
      const items = controls()
      const first = items[0], last = items[items.length - 1]
      if (!first) { event.preventDefault(); dialog.current?.focus(); return }
      if (!dialog.current?.contains(document.activeElement) || document.activeElement === dialog.current) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
      } else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => {
      document.removeEventListener('keydown', keydown)
      releases.reverse().forEach(release => release())
      releaseBody()
      if (document.activeElement !== document.body && !surface?.contains(document.activeElement)) return
      if (previous?.isConnected && !previous.closest('[inert]')) previous.focus({ preventScroll: true })
      else {
        const fallback = document.querySelector<HTMLElement>('.ws-modal-layer:not([inert]) [role="dialog"], .workspace-theme main')
        if (fallback && !fallback.closest('[inert]')) { fallback.tabIndex = -1; fallback.focus({ preventScroll: true }) }
      }
    }
  }, [mounted])

  if (!mounted) return null
  return createPortal(<div ref={layer} className="workspace-theme ws-modal-layer" data-variant={variant} data-state={open ? 'open' : 'closing'}>
    <button type="button" className="ws-modal-backdrop" aria-label="Tutup dialog" tabIndex={-1} onClick={onClose} />
    <div ref={dialog} className={variant==='search'?'ws-modal ws-global-search-panel':'ws-modal'} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
      {variant==='search'?<h2 id={titleId} className="sr-only">{displayText(title)}</h2>:<header className="ws-modal-header">
        <h2 id={titleId}>{displayText(title)}</h2>
        <button type="button" className="ws-modal-close" aria-label="Tutup" onClick={onClose}><X size={20} /></button>
      </header>}
      {variant==='search'?children:<div className="ws-modal-body">{children}</div>}
      {footer&&<footer className="ws-modal-footer">{footer}</footer>}
    </div>
  </div>, document.body)
}
