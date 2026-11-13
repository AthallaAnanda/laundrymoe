import { displayText } from './displayText'
import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { createPortal } from "react-dom"
import BrandLogo from "./components/BrandLogo"
import { ArrowLeft, Home, ReceiptText, UserRound, X } from "lucide-react"
import { toneClass, type StatusInfo } from "./data"

export type Tab = "home" | "services" | "orders" | "account"

// Sheets can overlap during their closing/opening transitions. Restore the
// background only after the last sheet releases its lock.
const surfaceLocks = new WeakMap<HTMLElement, { count: number; overflow: string; inert: boolean }>()
function lockSurface(element: HTMLElement | null, disableInteraction: boolean) {
  if (!element) return () => {}
  const lock = surfaceLocks.get(element) ?? { count: 0, overflow: element.style.overflow, inert: element.inert }
  lock.count++
  surfaceLocks.set(element, lock)
  element.style.overflow = 'hidden'
  if (disableInteraction) element.inert = true
  return () => {
    lock.count--
    if (lock.count > 0) return
    element.style.overflow = lock.overflow
    element.inert = lock.inert
    surfaceLocks.delete(element)
  }
}

export function TopBar({
  title,
  onBack,
  right,
  children,
}: {
  title: string
  onBack?: () => void
  right?: ReactNode
  sub?: string
  children?: ReactNode
}) {
  return (
    <header className={`customer-header ${onBack ? 'customer-header-detail' : ''}`}>
      <div className="page-body">
      <div className="customer-title-row">
        {onBack && <button onClick={onBack} aria-label="Kembali" className="icon-button"><ArrowLeft className="size-5" /></button>}
        <div className="min-w-0 flex-1">
          <h1 className="customer-title">
            {displayText(title)}
          </h1>
        </div>
        {right}
      </div>
      {children && <div className="mt-4">{children}</div>}
      </div>
    </header>
  )
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
  className = "",
}: {
  children: ReactNode
  onClick?: () => void
  variant?: "primary" | "soft" | "ghost"
  disabled?: boolean
  className?: string
}) {
  const v = {
    primary: "bg-brand text-white hover:bg-brand-dark",
    soft: "bg-brand-soft text-brand hover:bg-brand-soft/80",
    ghost: "bg-white text-ink ring-1 ring-ink/10 hover:bg-neutral-50",
  }[variant]
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`customer-button flex min-h-12 items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[17px] font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none ${v} ${className}`}
    >
      {children}
    </button>
  )
}

export function StatusPill({ s }: { s: StatusInfo }) {
  return (
    <span
      className={`status-pill inline-flex min-h-7 items-center rounded-lg px-2.5 py-1 text-[13px] font-semibold ${toneClass[s.tone]}`}
    >
      {displayText(s.label)}
    </span>
  )
}

export function Sheet({ open, onClose, title, children, footer, workspace = false, variant = 'default' }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; workspace?: boolean; variant?: 'default' | 'verification'
}) {
  const dialog = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const footerElement = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const titleId = useId()
  const [mounted, setMounted] = useState(open)
  const [entered, setEntered] = useState(false)
  const [closing, setClosing] = useState(false)
  const [keyboardInset, setKeyboardInset] = useState(0)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const enterFrame = useRef<number | undefined>(undefined)
  const drag = useRef<{ pointerId: number; startY: number; lastY: number; lastTime: number; velocity: number } | undefined>(undefined)

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !open || closing || !dialog.current) return
    drag.current = { pointerId: event.pointerId, startY: event.clientY, lastY: event.clientY, lastTime: event.timeStamp, velocity: 0 }
    dialog.current.setAttribute('data-dragging', 'true')
    dialog.current.style.setProperty('--sheet-drag-y', '0px')
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId || !dialog.current) return
    const distance = Math.max(0, event.clientY - current.startY)
    const elapsed = Math.max(1, event.timeStamp - current.lastTime)
    current.velocity = (event.clientY - current.lastY) / elapsed
    current.lastY = event.clientY
    current.lastTime = event.timeStamp
    dialog.current.style.setProperty('--sheet-drag-y', `${distance}px`)
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId || !dialog.current) return
    drag.current = undefined
    const distance = Math.max(0, event.clientY - current.startY)
    const dismiss = !cancelled && (distance > Math.min(120, dialog.current.offsetHeight * .2) || distance > 28 && current.velocity > .75)
    dialog.current.removeAttribute('data-dragging')
    if (dismiss) {
      close.current()
      return
    }
    dialog.current.style.setProperty('--sheet-drag-y', '0px')
  }

  useLayoutEffect(() => {
    if (open) {
      clearTimeout(closeTimer.current)
      cancelAnimationFrame(enterFrame.current ?? 0)
      setMounted(true)
      setClosing(false)
      // Reverse an interrupted close from its current position.
      if (entered) return
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      setEntered(reducedMotion)
      if (!reducedMotion) {
        enterFrame.current = requestAnimationFrame(() => {
          enterFrame.current = requestAnimationFrame(() => {
            enterFrame.current = undefined
            setEntered(true)
          })
        })
      }
    } else if (mounted) {
      cancelAnimationFrame(enterFrame.current ?? 0)
      setClosing(true)
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const duration = reducedMotion ? 0 : workspace ? 620 : 300
      closeTimer.current = setTimeout(() => {
        setMounted(false)
        setEntered(false)
        setClosing(false)
      }, duration)
    }
    return () => { clearTimeout(closeTimer.current); cancelAnimationFrame(enterFrame.current ?? 0) }
  }, [open, mounted])

  useLayoutEffect(() => {
    if (!mounted || !body.current || !dialog.current) return
    const panel = dialog.current
    const content = body.current
    const resize = () => { panel.style.height = `${content.getBoundingClientRect().height + (footerElement.current?.getBoundingClientRect().height ?? 0)}px` }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(content)
    if (footerElement.current) observer.observe(footerElement.current)
    return () => observer.disconnect()
  }, [mounted, !!footer])

  useEffect(() => {
    if (!mounted) return
    const previous = document.activeElement as HTMLElement | null
    const scroller = workspace ? document.body : document.querySelector<HTMLElement>('.customer-scroller')
    const releaseScroller = lockSurface(scroller, !workspace)
    const releaseNav = lockSurface(workspace ? null : document.querySelector<HTMLElement>('.customer-nav'), true)
    const controls = () => Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]') ?? []).filter(el => el.getClientRects().length > 0)
    ;(controls()[0] ?? dialog.current)?.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      // Nested previews own keyboard input until their closing transition finishes.
      const layers = document.querySelectorAll('.customer-dialog-layer [role="dialog"]')
      if (event.defaultPrevented || layers[layers.length - 1] !== dialog.current) return
      if (event.key === 'Escape') { event.preventDefault(); close.current() }
      if (event.key === 'Tab') {
        const items = controls()
        const first = items[0]; const last = items[items.length - 1]
        if (!first) { event.preventDefault(); dialog.current?.focus({ preventScroll: true }); return }
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus({ preventScroll: true }) }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus({ preventScroll: true }) }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.removeEventListener('keydown', keydown); releaseScroller(); releaseNav(); if (previous?.isConnected) previous.focus({ preventScroll: true }); else if (workspace) { const fallback = document.querySelector<HTMLElement>('.workspace-theme main'); if (fallback) { fallback.tabIndex = -1; fallback.focus({ preventScroll: true }) } } }
  }, [mounted])
  useEffect(() => {
    const viewport = window.visualViewport
    if (!mounted || variant !== 'verification' || !viewport) { setKeyboardInset(0); return }
    const resize = () => {
      const bottom = dialog.current?.parentElement?.getBoundingClientRect().bottom ?? window.innerHeight
      setKeyboardInset(Math.max(0, Math.round(bottom - viewport.height - viewport.offsetTop)))
    }
    resize()
    viewport.addEventListener('resize', resize)
    viewport.addEventListener('scroll', resize)
    return () => { viewport.removeEventListener('resize', resize); viewport.removeEventListener('scroll', resize) }
  }, [mounted, variant])
  if (!mounted) return null
  const state = closing ? 'closing' : entered ? 'open' : 'entering'
  return createPortal(<div className={`customer-dialog-layer ${workspace ? 'workspace-theme workspace-dialog-layer' : ''}`} data-state={state} style={keyboardInset ? { paddingBottom: keyboardInset } : undefined}>
    <button aria-label="Tutup dialog" onClick={onClose} className="customer-dialog-backdrop absolute inset-0 bg-ink/40" tabIndex={-1} />
    <div ref={dialog} data-state={state} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={`customer-dialog relative w-full bg-white ${variant === 'verification' ? 'customer-dialog-verification' : ''}`} onTransitionEnd={event => {
      if (event.target === event.currentTarget && event.propertyName === 'transform' && closing) {
        clearTimeout(closeTimer.current)
        setMounted(false)
        setEntered(false)
        setClosing(false)
      }
    }}>
      <div className="customer-dialog-scroll"><div ref={body} className="customer-dialog-body">
      <div
        aria-hidden="true"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={event => endDrag(event, true)}
        onLostPointerCapture={event => endDrag(event, true)}
        className="customer-dialog-handle mx-auto mb-4 grid h-5 w-14 cursor-grab touch-none place-items-center active:cursor-grabbing"
      ><span className="h-1 w-10 rounded-full bg-ink/15" /></div>
      {variant === 'verification' ? <div className="verification-sheet-header"><button type="button" onClick={onClose} aria-label="Tutup" className="verification-sheet-close"><X size={20} /></button><h2 id={titleId}>{displayText(title)}</h2></div> : <div className="mb-5 flex items-center justify-between gap-4"><h2 id={titleId} className="text-[22px] font-bold tracking-tight">{displayText(title)}</h2><button onClick={onClose} aria-label="Tutup" className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas"><X className="size-5" /></button></div>}
      {children}
      </div></div>
      {footer && <div ref={footerElement} className="customer-dialog-footer">{footer}</div>}
    </div>
  </div>, workspace ? document.body : document.querySelector('.customer-shell') ?? document.body)
}

export function BottomNav({ tab, onTab, badge, showMobile = true }: {
  tab: Tab; onTab: (t: Tab) => void; badge?: number; showMobile?: boolean
}) {
  const item = (value: Tab, label: string, Icon: typeof Home) => <button key={value} onClick={() => onTab(value)} aria-label={value === 'orders' && badge ? `${label}, ${badge} perlu perhatian` : label} aria-current={tab === value || value === 'home' && tab === 'services' ? 'page' : undefined} className={`customer-nav-item ${tab === value || value === 'home' && tab === 'services' ? 'is-active' : ''}`}>
    <span className="relative"><Icon className="size-[21px]" />{value === 'orders' && !!badge && <span aria-hidden="true" className="nav-badge">{badge}</span>}</span><span>{label}</span>
  </button>
  return <nav aria-label="Navigasi utama" className={`customer-nav ${showMobile ? '' : 'customer-nav-desktop-only'}`}>
    <div className="customer-nav-inner">
      <button className="customer-nav-brand" onClick={() => onTab('home')} aria-label="LaundryMoe beranda"><BrandLogo /></button>
      <div className="customer-nav-items">
        {item('home', 'Beranda', Home)}
        {item('orders', 'Pesanan', ReceiptText)}
        {item('account', 'Akun', UserRound)}
      </div>
    </div>
  </nav>
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="section-heading">
      <h2>{children}</h2>
      {action}
    </div>
  )
}
