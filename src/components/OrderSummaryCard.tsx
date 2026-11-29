import { ChevronRight } from 'lucide-react'
import { deliveryLost, estimateIncomplete, rupiah, services, statusOf, type Order, type StatusInfo } from '../data'
import { displayText } from '../displayText'
import { dateKey, orderTotal } from '../prototype'
import { PHASES, phaseOf } from './OrderProgress'
import { getOrderTrackingState } from '../orderTracking'
import ServiceArt from './ServiceArt'

function createdLabel(value: string) {
  const clean = value.split('·')[0].trim()
  const local = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2})[.:](\d{2}))?/)
  if (local) {
    const [, day, month, year, hour, minute] = local
    const key = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    return `${key === dateKey() ? 'Hari ini' : `${Number(day)} ${months[Number(month) - 1]}`}${hour ? `, ${hour.padStart(2, '0')}.${minute}` : ''}`
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(clean) && Number.isFinite(Date.parse(clean))) return new Date(clean).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
  return displayText(clean).replace(/^\p{L}+,\s*/u, '')
}

function compactSlot(slot: string) {
  return slot.replace(/\s*[\u2013\u2014]\s*/g, '-').replace(/\s+sampai\s+/gi, '-').replace(/\s*WIB$/i, '').trim()
}

function orderLaundryStatus(order: Order, status: StatusInfo): { kind: 'error' | 'active' | 'done' | 'cancelled'; text: string; sub?: string } {
  if (order.cancelled) return { kind: 'cancelled', text: 'Pesanan dibatalkan', sub: order.cancelled.reason ? displayText(order.cancelled.reason).replace(/\.$/, '') : undefined }
  if (order.rejectedPrice && order.disposition === 'returned') return { kind: 'done', text: 'Cucian sudah dikembalikan' }
  if (order.rejectedPrice) return { kind: 'active', text: 'Pengembalian cucian sedang diatur' }
  if (order.stage >= 9) return { kind: 'done', text: 'Pesanan selesai', sub: 'Cucian sudah diserahkan' }
  if (order.pickupFailure && order.stage <= 1) return { kind: 'error', text: 'Penjemputan terkendala', sub: displayText(order.pickupFailure).replace(/\.$/, '') }
  if (order.delivery?.status === 'failed') return { kind: 'error', text: 'Pengantaran terkendala', sub: order.delivery.failReason ? displayText(order.delivery.failReason).replace(/\.$/, '') : 'Cabang sedang mengatur pengantaran ulang' }
  if (order.stage === 0) return { kind: 'active', text: 'Menunggu penjemputan', sub: `Dijemput ${compactSlot(order.pickupSlot)} WIB` }
  if (order.stage === 1) return { kind: 'active', text: 'Kurir menuju alamat jemput' }
  if (order.stage === 2) return { kind: 'active', text: 'Cucian sedang dibawa ke cabang' }
  if (order.stage === 3) return { kind: 'active', text: 'Cucian sedang diperiksa di cabang' }
  if (order.stage === 4) return { kind: 'active', text: 'Pemeriksaan di cabang selesai' }
  if (order.stage === 5) return { kind: 'active', text: 'Cucian sedang dirawat di cabang' }
  if (order.stage === 6) return { kind: 'active', text: order.returnMethod === 'branch' || deliveryLost(order) ? 'Cucian siap diambil di cabang' : 'Cucian siap diantar' }
  if (order.stage === 7) return { kind: 'active', text: 'Pengantaran dijadwalkan', sub: order.delivery?.slot ? `Diantar ${compactSlot(order.delivery.slot)} WIB` : 'Menunggu jadwal antar dari cabang' }
  if (order.stage === 8) return { kind: 'active', text: 'Kurir menuju alamat antar' }
  return { kind: 'active', text: displayText(status.label) }
}

function orderPaymentStatus(order: Order): { tone: 'paid' | 'pending' | 'unpaid' | 'overdue' | 'neutral'; label: string; short: string } {
  if (order.payment === 'paid') return { tone: 'paid', label: 'Lunas', short: 'Lunas' }
  if (order.cancelled || (order.rejectedPrice && order.disposition === 'returned')) return { tone: 'neutral', label: 'Tanpa tagihan', short: 'Tanpa tagihan' }
  if (order.payment === 'pending') return { tone: 'pending', label: 'Menunggu konfirmasi', short: 'Konfirmasi' }
  if (order.pricing === 'finalized') {
    if (order.stage >= 6 && deliveryLost(order)) return { tone: 'overdue', label: 'Melewati batas bayar', short: 'Lewat batas' }
    return { tone: 'unpaid', label: 'Belum dibayar', short: 'Belum dibayar' }
  }
  return { tone: 'neutral', label: 'Menunggu tagihan', short: 'Estimasi' }
}

export default function OrderSummaryCard({ order, onOpen, onAction, onReorder, featured = false }: { order: Order; onOpen: () => void; onAction?: (action: StatusInfo['action']) => void; onReorder?: () => void; featured?: boolean }) {
  const status = statusOf(order)
  const complete = order.stage >= 9 || !!order.cancelled || order.disposition === 'returned'
  const selected = services.filter(service => order.serviceIds.includes(service.id))
  const serviceSummary = selected.length ? `${selected.slice(0, 2).map(service => displayText(service.name)).join(', ')}${selected.length > 2 ? ` +${selected.length - 2} lainnya` : ''}` : 'Layanan belum tersedia'
  const phase = phaseOf(order)
  const paused = getOrderTrackingState(order).exception
  const rowStatus = orderLaundryStatus(order, status)
  const payStatus = orderPaymentStatus(order)
  const isActionUrgent = !complete && (status.action === 'reschedule' || status.action === 'pay' || status.action === 'pickup')
  const hasDistinctAction = complete || (status.action !== undefined && status.action !== 'track')
  if (featured) return <button onClick={onOpen} className="home-order-card" data-order-code={order.code}>
    <div className="home-order-top">
      <ServiceArt id={selected[0]?.id ?? 'cks'} className="home-order-art" art="size-10" />
      <div className="home-order-copy">
        <h3>{serviceSummary}</h3>
        <span className="order-row-status" data-kind={rowStatus.kind}>{rowStatus.text}</span>
        {rowStatus.sub && <span className="order-row-sub tabular-nums">{rowStatus.sub}</span>}
      </div>
      <div className="home-order-amount">
        <strong className="home-order-price tabular-nums">{estimateIncomplete(order) ? 'Ditimbang' : rupiah(orderTotal(order))}</strong>
        <span className="order-pay-status" data-tone={payStatus.tone}>{payStatus.short}</span>
      </div>
    </div>
    <div className="compact-order-progress" role="group" aria-label={paused ? 'Perjalanan pesanan terhenti' : `Tahap saat ini: ${PHASES[phase].t}`}>{PHASES.map(({ Icon, t }, index) => {
      const state = paused ? 'paused' : complete || index < phase ? 'done' : index === phase ? 'current' : 'upcoming'
      return <span key={t} className={!paused && index <= phase ? 'is-reached' : ''} data-state={state}><Icon className="size-4" strokeWidth={2} absoluteStrokeWidth />{index < PHASES.length - 1 && <i aria-hidden="true"><span className="order-progress-fill" data-state={state} style={{ width: paused || index > phase ? '0%' : '100%', animationDelay: `${index * 80}ms` }} /></i>}</span>
    })}</div>
    <div className="home-order-foot">
      <span className="home-order-code tabular-nums">{order.code}</span>
      <span className="home-order-action">Lihat pesanan<ChevronRight className="size-4" strokeWidth={2.2} absoluteStrokeWidth aria-hidden="true" /></span>
    </div>
  </button>
  return <article className="order-summary" data-order-code={order.code}>
    <button type="button" className="order-row-main" onClick={onOpen}>
      <span className="order-row-meta">
        <span className="order-card-date tabular-nums">{complete ? createdLabel(order.createdAt) : order.code}</span>
        <span className="order-view-details">Lihat pesanan<ChevronRight className="size-3.5" strokeWidth={2.2} absoluteStrokeWidth aria-hidden="true" /></span>
      </span>
      <span className="order-row-content">
        <ServiceArt id={selected[0]?.id ?? 'cks'} className="order-card-art" art="size-10" />
        <span className="order-row-copy">
          <strong className="order-row-title">{serviceSummary}</strong>
          <span className="order-row-status" data-kind={rowStatus.kind}>{rowStatus.text}</span>
          {rowStatus.sub && <span className="order-row-sub tabular-nums">{rowStatus.sub}</span>}
        </span>
      </span>
    </button>
    <div className="order-row-actions">
      <div className="order-row-payment">
        <strong className="order-row-price tabular-nums">{estimateIncomplete(order) ? 'Ditimbang di cabang' : rupiah(orderTotal(order))}</strong>
        <span className="order-pay-status" data-tone={payStatus.tone}>{payStatus.label}</span>
      </div>
      {hasDistinctAction && <button type="button" onClick={complete ? onReorder ?? onOpen : () => onAction ? onAction(status.action) : onOpen()} className="order-card-primary" data-emphasis={isActionUrgent ? 'solid' : 'secondary'}>{complete ? 'Pesan lagi' : status.actionLabel}</button>}
    </div>
  </article>
}
