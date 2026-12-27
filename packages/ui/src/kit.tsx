import { displayText } from '@laundrymoe/domain/displayText'
import { cloneElement, isValidElement, useEffect, useId, useLayoutEffect, useState, type ReactElement, type ReactNode } from 'react'
import WorkspaceDialog, { dialogExitDuration } from './WorkspaceDialog'
import { Inbox, Search } from 'lucide-react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) { return <section className={`ws-card min-w-0 rounded-3xl border border-ink/6 bg-white p-5 shadow-soft ${className}`}>{children}</section> }
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' }) {
  return <span data-tone={tone} className={`ws-badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${ { neutral: 'bg-canvas text-ink/60', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-800', red: 'bg-brand-soft text-brand', blue: 'bg-sky-50 text-sky-700' }[tone] }`}>{children}</span>
}
export function Action({ children, onClick, disabled, secondary = false, className = '', type = 'button', disabledReason = 'Lengkapi persyaratan tindakan yang ditampilkan di bagian ini.' }: { children: ReactNode; disabledReason?: string; onClick?: () => void; disabled?: boolean; secondary?: boolean; className?: string; type?: 'button' | 'submit' | 'reset' }) {
  return <button type={type} data-variant={secondary ? 'secondary' : 'primary'} title={disabled ? disabledReason : undefined} onClick={onClick} disabled={disabled} className={`ws-action inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-[13px] font-bold transition-[background-color] duration-[120ms] disabled:cursor-not-allowed disabled:opacity-35 ${secondary ? 'border border-ink/10 bg-white text-ink hover:bg-canvas enabled:active:bg-ink/10' : 'bg-brand text-white hover:bg-brand-dark enabled:active:bg-brand-dark'} enabled:active:duration-0 ${className}`}>{children}</button>
}
export function Metric({ label, value, hint, icon, tone = 'red' }: { label: string; value: string | number; hint: string; icon: ReactNode; tone?: string }) {
  return <Card className="ws-metric"><div className="flex justify-between"><span className="text-[12px] font-semibold text-ink/65">{label}</span><span className={`grid size-9 place-items-center rounded-xl ${tone === 'green' ? 'bg-white/70 text-mint' : tone === 'amber' ? 'bg-white/70 text-amber-800' : 'bg-white/70 text-brand'}`}>{icon}</span></div><p className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">{value}</p><p className="mt-2 text-[11px] text-ink/60">{displayText(hint)}</p></Card>
}
export function Empty({ title = 'Belum ada data', detail = 'Data akan tampil di sini setelah ada aktivitas.' }: { title?: string; detail?: string }) { return <div className="ws-empty flex flex-col items-center py-14 text-center"><span className="grid size-14 place-items-center rounded-2xl bg-canvas text-ink/30"><Inbox className="size-6" /></span><p className="mt-4 text-sm font-bold">{displayText(title)}</p><p className="mt-1 max-w-xs text-xs leading-relaxed text-ink/45">{displayText(detail)}</p></div> }
export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  const labelId=useId()
  const control=isValidElement(children)&&typeof children.type==='string'&&['input','select','textarea'].includes(children.type)&&!(children.props as Record<string,unknown>)['aria-label']
    ?cloneElement(children as ReactElement<Record<string,unknown>>,{'aria-labelledby':labelId}):children
  return <label className="ws-field block space-y-1.5 text-xs font-bold text-ink/70"><span id={labelId}>{label}</span>{control}{hint&&<span className="ws-field-hint block text-[11px] font-normal text-ink/45">{displayText(hint)}</span>}{error&&<span role="alert" className="ws-field-error block text-[11px] font-normal text-red-800">{error}</span>}</label>
}
export const inputClass = 'block min-h-11 w-full rounded-xl border border-ink/10 bg-white px-3 py-2 text-sm font-medium text-ink placeholder:text-ink/30 focus:border-brand'
export function SearchBox({ value, onChange, placeholder = 'Cari nomor pesanan atau pelanggan' }: { value: string; onChange: (s: string) => void; placeholder?: string }) { return <label className="ws-search-box flex min-h-11 items-center gap-2 rounded-xl border border-ink/10 bg-white px-3"><Search className="size-4 shrink-0 text-ink/35" /><input aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-xs outline-none" /></label> }
export function Section({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) { return <div className="ws-section-heading mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-extrabold tracking-tight">{displayText(title)}</h2>{sub && <p className="mt-1 text-xs text-ink/45">{displayText(sub)}</p>}</div>{action}</div> }
// Retain the last dialog through its exit, including successful form submissions.
export function ModalPresence({ children, waitForExit = false }: { children: ReactNode; waitForExit?: boolean }) {
  const [last, setLast] = useState<ReactElement<{ open?: boolean; onExited?: () => void }> | null>(null)
  useLayoutEffect(() => { if (isValidElement(children)) setLast(children as NonNullable<typeof last>) }, [children])
  useEffect(() => {
    if (children || !last || waitForExit) return
    const timer = setTimeout(() => setLast(null), dialogExitDuration + 40)
    return () => clearTimeout(timer)
  }, [children, last, waitForExit])
  return children || (last ? cloneElement(last, waitForExit ? { open: false, onExited: () => setLast(null) } : { open: false }) : null)
}
export function Modal({ title, children, onClose, open = true, footer }: { title: string; children: ReactNode; onClose: () => void; open?: boolean; footer?: ReactNode }) {
  const [error, setError] = useState('')
  useEffect(() => {
    const result = (event: Event) => setError((event as CustomEvent<{ error: string }>).detail.error)
    window.addEventListener('workspace-result', result)
    return () => window.removeEventListener('workspace-result', result)
  }, [])
  return <WorkspaceDialog open={open} title={title} onClose={onClose} footer={footer}><div onChange={() => setError('')}>{children}{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}</div></WorkspaceDialog>
}

export function TextLink({ children, onClick }: { children: ReactNode; onClick: () => void }) { return <button onClick={onClick} className="inline-flex items-center gap-1 text-xs font-bold text-brand">{children}</button> }
