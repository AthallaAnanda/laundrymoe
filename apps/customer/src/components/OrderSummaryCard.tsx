import { useId, useState } from 'react'
import { ChevronDown, ChevronRight, ShoppingBag } from 'lucide-react'
import { estimateIncomplete, rupiah, services, statusOf, type Order, type StatusInfo } from '@laundrymoe/domain/data'
import { displayText } from '@laundrymoe/domain/displayText'
import { dateKey, orderTotal } from '@laundrymoe/domain/prototype'
import { StatusPill } from '@laundrymoe/ui/ui'
import { PHASES, phaseOf } from './OrderProgress'
import { getOrderTrackingState } from '@laundrymoe/domain/orderTracking'

function createdLabel(value: string) {
  const clean = value.split('·')[0].trim()
  const local = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2})[.:](\d{2}))?/)
  if (local) {
    const [, day, month, year, hour, minute] = local
    const key = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    return `${key === dateKey() ? 'Hari ini' : `${Number(day)} ${months[Number(month) - 1]}`}${hour ? ` · ${hour.padStart(2, '0')}.${minute}` : ''}`
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(clean) && Number.isFinite(Date.parse(clean))) return new Date(clean).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
  return displayText(clean).replace(/^\p{L}+,\s*/u, '')
}

export default function OrderSummaryCard({ order, onOpen, onAction, onReorder, featured = false }: { order: Order; onOpen: () => void; onAction?: (action: StatusInfo['action']) => void; onReorder?: () => void; featured?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const detailId = useId()
  const status = statusOf(order)
  const complete = order.stage >= 9 || !!order.cancelled || order.disposition === 'returned'
  const selected = services.filter(service => order.serviceIds.includes(service.id))
  const serviceSummary = selected.length ? `${selected.slice(0, 2).map(service => displayText(service.name)).join(', ')}${selected.length > 2 ? ` +${selected.length - 2} layanan lainnya` : ''}` : 'Layanan belum tersedia'
  const phase = phaseOf(order)
  const paused = getOrderTrackingState(order).exception
  if (featured) return <button onClick={onOpen} className="home-order-card" data-order-code={order.code}>
    <div className="home-order-top"><span className="order-card-icon" aria-hidden="true"><ShoppingBag size={24} /></span><h3>{displayText(status.label)}</h3></div>
    <div className="home-order-meta"><span>No. {order.code}</span><span className="home-order-amount"><small>{estimateIncomplete(order) ? 'Subtotal sementara' : order.pricing === 'estimated' ? 'Estimasi total' : 'Tagihan final'}</small><strong className="tabular-nums">{rupiah(orderTotal(order))}</strong></span></div>
    {estimateIncomplete(order) && <p className="home-order-price-note">Belum termasuk layanan yang perlu ditimbang.</p>}
    <div className="compact-order-progress" role="group" aria-label={paused ? 'Perjalanan pesanan terhenti' : `Tahap saat ini: ${PHASES[phase].t}`}>{PHASES.map(({ Icon, t }, index) => {
      const state = paused ? 'paused' : complete || index < phase ? 'done' : index === phase ? 'current' : 'upcoming'
      return <span key={t} className={!paused && index <= phase ? 'is-reached' : ''} data-state={state}><Icon className="size-[18px]" />{index < PHASES.length - 1 && <i aria-hidden="true"><span className="order-progress-fill" data-state={state} style={{ width: paused || index > phase ? '0%' : '100%', animationDelay: `${index * 80}ms` }} /></i>}</span>
    })}</div>
    <span className="home-order-action">{status.actionLabel && status.action !== 'reorder' ? displayText(status.actionLabel) : 'Lacak pesanan'}<ChevronRight className="size-4" /></span>
  </button>
  return <article className="order-summary" data-order-code={order.code}>
    <div className="order-status-strip" data-kind={order.cancelled ? 'cancelled' : complete ? 'complete' : 'active'} data-tone={status.tone}><StatusPill s={status} /><span>{createdLabel(order.createdAt)}</span></div>
    <button type="button" className="order-card-identity" onClick={() => setExpanded(value => !value)} aria-expanded={expanded} aria-controls={detailId} aria-label={`Rincian layanan ${order.code}`}>
      <span className="order-card-icon" aria-hidden="true"><ShoppingBag size={24} /></span>
      <span className="order-card-title"><strong>Pesanan {order.code}</strong><span>{serviceSummary}</span></span>
      <span className="order-card-count">{selected.length} layanan</span>
      <ChevronDown className={`size-5 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
    </button>
    <div id={detailId} className="order-card-reveal" data-expanded={expanded} aria-hidden={!expanded}><div><div className="order-card-expanded">{selected.map(service => { const line = (order.final ?? order.estimate).find(item => item.label === service.name || item.label.startsWith(`${service.name} (`)); return <div key={service.id}><span>{displayText(service.name)}</span><span>{line ? `${line.qty.toLocaleString('id-ID')} ${line.unit}` : 'Ditimbang di cabang'}</span></div> })}<p>{order.bags} kantong · {order.returnMethod === 'branch' ? 'Ambil di cabang' : 'Jemput & antar'}</p></div></div></div>
    <p className="order-card-condition">{displayText(status.hint)}</p>
    <div className="order-card-footer"><div className="order-card-price"><strong className="tabular-nums">{estimateIncomplete(order) ? 'Ditimbang di cabang' : rupiah(orderTotal(order))}</strong><button type="button" onClick={onOpen} className="order-view-details">Lihat rincian</button></div><button type="button" onClick={complete ? onReorder ?? onOpen : () => onAction ? onAction(status.action) : onOpen()} className="order-card-primary">{complete ? 'Pesan lagi' : status.actionLabel ?? 'Lacak pesanan'}</button></div>
  </article>
}
