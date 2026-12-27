import { displayText } from './displayText'
import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { createPortal } from "react-dom"
import BrandLogo from "./components/BrandLogo"
import { ArrowLeft, Home, ReceiptText, UserRound, X } from "lucide-react"
import { toneClass, type StatusInfo } from "./data"
import { sheetDismisses, sheetDragOffset, sheetReleaseVelocity, sheetSettleMs, sheetSpring, sheetVelocityWindowMs, type SheetSample } from './sheetMotion'

export type Tab = "home" | "services" | "orders" | "account"

// Sheets can overlap during their closing/opening transitions. Restore the
// background only after the last sheet releases its lock.
const surfaceLocks = new WeakMap<HTMLElement, { count: number; overflow: string; inert: boolean }>()
const sheetTriggers = new WeakMap<HTMLElement, HTMLElement | null>()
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
      className={`customer-button flex min-h-12 items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[17px] font-semibold disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none ${v} ${className}`}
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
  const backdrop = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const footerElement = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const isOpen = useRef(open)
  isOpen.current = open
  const titleId = useId()
  const [mounted, setMounted] = useState(open)
  const [entered, setEntered] = useState(false)
  const [closing, setClosing] = useState(false)
  const [keyboardInset, setKeyboardInset] = useState(0)
  const lastContent = useRef({ title, children, footer })
  useLayoutEffect(() => { if (open) lastContent.current = { title, children, footer } }, [open, title, children, footer])
  const content = open ? { title, children, footer } : lastContent.current
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const enterFrame = useRef<number | undefined>(undefined)
  const drag = useRef<{ pointerId: number; startY: number; from: number; opacity: number; height: number; y: number; samples: SheetSample[] }>()
  const settle = useRef<Animation[]>([])
  const swipedClosed = useRef(false)
  const dismissRequested = useRef(false)
  const resetFrame = useRef(0)

  const cancelSettle = () => {
    cancelAnimationFrame(resetFrame.current)
    for (const animation of settle.current) animation.cancel()
    settle.current = []
  }
  const clearDrag = () => {
    dialog.current?.removeAttribute('data-dragging')
    dialog.current?.style.removeProperty('transform')
    backdrop.current?.style.removeProperty('opacity')
  }
  const translate = (y: number) => `translate3d(0, ${y}px, 0)`
  const scrimOpacity = (y: number, { from, height, opacity }: NonNullable<typeof drag.current>) => {
    const origin = Math.max(0, from)
    if (y === from) return opacity
    if (y <= 0) return 1
    return y < origin
      ? 1 - (1 - opacity) * y / origin
      : opacity * Math.max(0, (height - y) / Math.max(1, height - origin))
  }

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const panel = dialog.current
    const scrim = backdrop.current
    if (event.button !== 0 || !event.isPrimary || drag.current || !open || !entered || (closing && !dismissRequested.current) || !panel || !scrim || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const transform = getComputedStyle(panel).transform
    const y = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42
    const height = panel.offsetHeight
    if (!height) return
    const opacity = Number(getComputedStyle(scrim).opacity)
    if (dismissRequested.current) {
      dismissRequested.current = false
      clearTimeout(closeTimer.current)
      setClosing(false)
    }
    cancelSettle()
    panel.setAttribute('data-dragging', 'true')
    panel.style.transform = translate(y)
    scrim.style.opacity = String(opacity)
    drag.current = { pointerId: event.pointerId, startY: event.clientY, from: y, opacity, height, y, samples: [{ y, time: event.timeStamp }] }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current
    const panel = dialog.current
    if (!current || current.pointerId !== event.pointerId || !panel || !backdrop.current) return
    const y = sheetDragOffset(event.clientY - current.startY, current.height, current.from)
    current.y = y
    current.samples = current.samples.filter(sample => event.timeStamp - sample.time <= sheetVelocityWindowMs)
    current.samples.push({ y, time: event.timeStamp })
    panel.style.transform = translate(y)
    backdrop.current.style.opacity = String(scrimOpacity(y, current))
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const current = drag.current
    const panel = dialog.current
    const scrim = backdrop.current
    if (!current || current.pointerId !== event.pointerId || !panel || !scrim) return
    drag.current = undefined
    const velocity = cancelled ? 0 : sheetReleaseVelocity(current.samples, event.timeStamp)
    const dismiss = !cancelled && sheetDismisses(current.y, current.height, velocity)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clearDrag()
      if (dismiss) close.current()
      return
    }
    if (current.y === 0 && velocity === 0) { clearDrag(); return }

    const springTo = (from: number, target: number, speed: number) => {
      const positions = sheetSpring(from, target, speed, current.height)
      const options: KeyframeAnimationOptions = { duration: sheetSettleMs, fill: 'forwards' }
      const slide = panel.animate(positions.map(y => ({ transform: translate(y) })), options)
      settle.current = [slide, scrim.animate(positions.map(y => ({ opacity: scrimOpacity(y, current) })), options)]
      slide.onfinish = () => {
        if (target === 0) {
          cancelSettle()
          clearDrag()
          return
        }
        // Wait to commit until the swipe can no longer be caught, then check whether the caller accepted it.
        swipedClosed.current = true
        resetFrame.current = requestAnimationFrame(() => {
          swipedClosed.current = false
          cancelSettle()
          springTo(target, 0, 0)
        })
        close.current()
      }
    }
    springTo(current.y, dismiss ? current.height : 0, velocity)
  }

  const finishClose = () => {
    clearTimeout(closeTimer.current)
    if (dismissRequested.current && isOpen.current) {
      dismissRequested.current = false
      swipedClosed.current = true
      resetFrame.current = requestAnimationFrame(() => {
        swipedClosed.current = false
        if (isOpen.current) setClosing(false)
      })
      close.current()
      return
    }
    setMounted(false)
    setEntered(false)
    setClosing(false)
  }
  const requestDismiss = () => {
    if (!open || closing) return
    if (!entered || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { close.current(); return }
    const panel = dialog.current
    const scrim = backdrop.current
    if (panel?.hasAttribute('data-dragging') && scrim) {
      panel.style.transform = getComputedStyle(panel).transform
      scrim.style.opacity = getComputedStyle(scrim).opacity
    }
    dismissRequested.current = true
    cancelSettle()
    drag.current = undefined
    setClosing(true)
    dialog.current?.focus({ preventScroll: true })
    closeTimer.current = setTimeout(finishClose, workspace ? 620 : 300)
  }
  const dismiss = useRef(requestDismiss)
  dismiss.current = requestDismiss
  useLayoutEffect(() => {
    if (closing && dismissRequested.current) clearDrag()
  }, [closing])

  useLayoutEffect(() => {
    if (open) {
      clearTimeout(closeTimer.current)
      cancelAnimationFrame(enterFrame.current ?? 0)
      setMounted(true)
      setClosing(false)
      // Reverse an interrupted close from its current position.
      if (entered) return
      enterFrame.current = requestAnimationFrame(() => {
        enterFrame.current = requestAnimationFrame(() => {
          enterFrame.current = undefined
          setEntered(true)
        })
      })
    } else if (mounted) {
      dismissRequested.current = false
      cancelAnimationFrame(enterFrame.current ?? 0)
      cancelSettle()
      drag.current = undefined
      if (swipedClosed.current) {
        swipedClosed.current = false
        finishClose()
        return
      }
      setClosing(true)
      clearDrag()
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      closeTimer.current = setTimeout(finishClose, reducedMotion ? 160 : workspace ? 620 : 300)
    }
    return () => { clearTimeout(closeTimer.current); cancelAnimationFrame(enterFrame.current ?? 0) }
  }, [open, mounted])
  useLayoutEffect(() => cancelSettle, [])

  useLayoutEffect(() => {
    if (!open || !mounted || !body.current || !dialog.current) return
    const panel = dialog.current
    const content = body.current
    const resize = () => { panel.style.height = `${content.getBoundingClientRect().height + (footerElement.current?.getBoundingClientRect().height ?? 0)}px` }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(content)
    if (footerElement.current) observer.observe(footerElement.current)
    return () => observer.disconnect()
  }, [open, mounted, !!content.footer])
  useLayoutEffect(() => {
    if (!open && dialog.current?.contains(document.activeElement)) dialog.current.focus({ preventScroll: true })
    for (const element of [body.current, footerElement.current]) if (element) element.inert = !open
    if (open && !closing && document.activeElement === dialog.current) body.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }, [open, closing, mounted, !!content.footer])

  useEffect(() => {
    if (!mounted) return
    const active = document.activeElement as HTMLElement | null
    const panel = dialog.current
    const leavingPanel = active?.closest<HTMLElement>('.customer-dialog[data-state="closing"]')
    const previous = leavingPanel ? sheetTriggers.get(leavingPanel) : active
    if (panel) sheetTriggers.set(panel, previous ?? null)
    const scroller = workspace ? document.body : document.querySelector<HTMLElement>('.customer-scroller')
    const releaseScroller = lockSurface(scroller, !workspace)
    const releaseNav = lockSurface(workspace ? null : document.querySelector<HTMLElement>('.customer-nav'), true)
    const controls = () => Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]') ?? []).filter(el => el.getClientRects().length > 0)
    ;(controls()[0] ?? dialog.current)?.focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      const layers = document.querySelectorAll('.customer-dialog-layer [role="dialog"]')
      const active = Array.from(layers).filter(panel => panel.getAttribute('data-state') !== 'closing').at(-1) ?? layers[layers.length - 1]
      if (event.defaultPrevented || active !== dialog.current) return
      if (dialog.current?.dataset.state === 'closing') { if (event.key === 'Tab' || event.key === 'Escape') event.preventDefault(); return }
      if (event.key === 'Escape') { event.preventDefault(); dismiss.current() }
      if (event.key === 'Tab') {
        const items = controls()
        const first = items[0]; const last = items[items.length - 1]
        if (!first) { event.preventDefault(); dialog.current?.focus({ preventScroll: true }); return }
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus({ preventScroll: true }) }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus({ preventScroll: true }) }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => {
      document.removeEventListener('keydown', keydown)
      releaseScroller(); releaseNav()
      const next = Array.from(document.querySelectorAll('.customer-dialog:not([data-state="closing"])')).at(-1)
      if (previous?.isConnected && !previous.closest('[inert]') && (!next || next === panel || next.contains(previous))) previous.focus({ preventScroll: true })
      else if (!next && workspace) { const fallback = document.querySelector<HTMLElement>('.workspace-theme main'); if (fallback) { fallback.tabIndex = -1; fallback.focus({ preventScroll: true }) } }
    }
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
  return createPortal(<div className={`customer-dialog-layer ${workspace ? 'workspace-theme workspace-dialog-layer' : ''}`} data-state={state} style={keyboardInset ? { paddingBottom: keyboardInset } : undefined} onTransitionEnd={event => {
    if (event.target === event.currentTarget && event.propertyName === 'opacity' && closing) finishClose()
  }}>
    <button ref={backdrop} aria-label="Tutup dialog" onClick={requestDismiss} className="customer-dialog-backdrop absolute inset-0 bg-ink/40" tabIndex={-1} />
    <div ref={dialog} data-state={state} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={`customer-dialog relative w-full bg-white ${variant === 'verification' ? 'customer-dialog-verification' : ''}`} onTransitionEnd={event => {
      if (event.target === event.currentTarget && event.propertyName === 'transform' && closing) finishClose()
    }} onClickCapture={event => { if (closing) { event.preventDefault(); event.stopPropagation() } }}>
      <div className="customer-dialog-scroll"><div ref={body} className="customer-dialog-body">
      <div
        aria-hidden="true"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={event => endDrag(event, true)}
        onLostPointerCapture={event => endDrag(event, true)}
        className="customer-dialog-handle relative mx-auto mb-4 grid h-5 w-14 cursor-grab touch-none place-items-center before:absolute before:inset-x-0 before:-inset-y-3 active:cursor-grabbing"
      ><span className="h-1 w-10 rounded-full bg-ink/15" /></div>
      {variant === 'verification' ? <div className="verification-sheet-header"><button type="button" onClick={requestDismiss} aria-label="Tutup" className="verification-sheet-close"><X size={20} /></button><h2 id={titleId}>{displayText(content.title)}</h2></div> : <div className="mb-5 flex items-center justify-between gap-4"><h2 id={titleId} className="text-[22px] font-bold tracking-tight">{displayText(content.title)}</h2><button onClick={requestDismiss} aria-label="Tutup" className="customer-dialog-close grid size-11 shrink-0 place-items-center rounded-full bg-canvas"><X className="size-5" /></button></div>}
      {content.children}
      </div></div>
      {content.footer && <div ref={footerElement} className="customer-dialog-footer">{content.footer}</div>}
    </div>
  </div>, workspace ? document.body : document.querySelector('.customer-shell') ?? document.body)
}

export function BottomNav({ tab, onTab, badge, showMobile = true }: {
  tab: Tab; onTab: (t: Tab) => void; badge?: number; showMobile?: boolean
}) {
  const item = (value: Tab, label: string, Icon: typeof Home) => {
    const active = tab === value || (value === 'home' && tab === 'services')
    return <button key={value} type="button" onClick={() => onTab(value)} aria-label={value === 'orders' && badge ? `${label}, ${badge} perlu perhatian` : label} aria-current={active ? 'page' : undefined} className={`customer-nav-item ${active ? 'is-active' : ''}`}>
      <span className="customer-nav-icon relative"><Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.75} absoluteStrokeWidth />{value === 'orders' && !!badge && <span aria-hidden="true" className="nav-badge tabular-nums">{badge > 99 ? '99+' : badge}</span>}</span>
      <span className="customer-nav-label">{label}</span>
    </button>
  }
  return <nav aria-label="Navigasi utama" className={`customer-nav ${showMobile ? '' : 'customer-nav-desktop-only'}`}>
    <div className="customer-nav-inner">
      <button type="button" className="customer-nav-brand" onClick={() => onTab('home')} aria-label="LaundryMoe beranda"><BrandLogo /></button>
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
