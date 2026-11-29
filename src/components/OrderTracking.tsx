import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarClock, Check, ChevronRight, Clock3, Copy, FileText, Home, MessageCircle, PackageCheck, Phone, ShieldCheck, Store, Truck } from 'lucide-react'
import { estimateIncomplete, orderDiscount, rupiah, services, type Order } from '../data'
import { branches, useStore } from '../store'
import { orderTotal, usePrototype } from '../prototype'
import { isPositionLive, useCourierPosition } from '../courierTracking'
import { getTrackingJourney, TRACKING_PHASES, type TrackingLeg, type TrackingPresentation } from '../orderTracking'
import { deliveryPaymentDeadline, deliveryLost } from '../paymentPolicy'
import { displayText } from '../displayText'
import TrackingProgress from './TrackingProgress'
import ArtIcon from './ArtIcon'
import CourierMap from './CourierMap'
import { trackingLocation } from '../trackingSections'
import deliveryHeroArt from '../assets/landing/cara-delivery-illustration.webp'
import careHeroArt from '../assets/services/wash-iron.webp'
import readyHeroArt from '../assets/services/wash-fold.webp'

const dateTime = (value: string) => new Date(value).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB'
const jobLabels = { queued: 'Menunggu giliran', working: 'Sedang dikerjakan', qc: 'Pemeriksaan kualitas', rework: 'Perawatan ulang', packed: 'Siap dan dikemas' }
const handoverLabels: Record<string, string> = {
  direct: 'Serahkan ke kurir',
  deposit: 'Titip ke orang lain',
  unattended: 'Diletakkan di titik aman',
}

function createdLabel(value: string) {
  const local = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2})[.:](\d{2}))?/)
  if (local && Number(local[2]) >= 1 && Number(local[2]) <= 12) {
    const [, day, month, year, hour, minute] = local
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    return `${Number(day)} ${months[Number(month) - 1]} ${year}${hour ? `, ${hour.padStart(2, '0')}.${minute}` : ''}`
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value))) {
    return new Date(value).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
  }
  return displayText(value)
}

export function trackingHeroIllustration(presentation: TrackingPresentation) {
  if (presentation.phase === 'care') return careHeroArt
  if (presentation.phase === 'ready') return readyHeroArt
  return deliveryHeroArt
}

function heroCircleCopy(order: Order, presentation: TrackingPresentation) {
  if (presentation.exception) return { eyebrow: 'Status', value: '!', unit: '', dense: false }
  const raw = presentation.state === 'scheduled' || presentation.mapLeg === 'pickup'
    ? order.pickupSlot
    : presentation.state === 'delivery-scheduled' || presentation.mapLeg === 'delivery'
      ? order.delivery?.slot
      : presentation.phase === 'care'
        ? order.eta
        : undefined
  const match = raw?.match(/(\d{2})\.(\d{2})\s*[–-]\s*(\d{2})\.(\d{2})/)
  if (match) {
    const [, h1, m1, h2, m2] = match
    const compact = m1 === '00' && m2 === '00' ? `${Number(h1)}-${Number(h2)}` : `${h1}.${m1}-${h2}.${m2}`
    return {
      eyebrow: 'Jadwal',
      value: compact,
      unit: 'WIB',
      dense: compact.length > 6,
    }
  }
  return {
    eyebrow: 'Pesanan',
    value: `${order.bags}`,
    unit: 'kantong',
    dense: false,
  }
}

export function TrackingHero({ order, presentation, onJourney }: { order: Order; presentation: TrackingPresentation; onJourney: () => void }) {
  const complete = presentation.state === 'complete'
  const showOrb = !!presentation.mapLeg && !presentation.exception && !complete
  const badge = presentation.exception ? 'Perlu perhatian' : complete ? 'Selesai' : TRACKING_PHASES[presentation.phaseIndex].short
  const circle = heroCircleCopy(order, presentation)
  return <button type="button" onClick={onJourney} className="tracking-status-card" aria-label="Rincian perjalanan pesanan" data-exception={presentation.exception} data-complete={complete} data-orb={showOrb}>
    {showOrb ? (
      <div className="tracking-status-orb-wrap" aria-hidden="true">
        <div className="tracking-status-orb">
          {circle.eyebrow && <span className="tracking-orb-eyebrow">{circle.eyebrow}</span>}
          <strong className={`tracking-orb-value ${circle.dense ? 'is-dense' : ''}`}>{circle.value}</strong>
          {circle.unit && <span className="tracking-orb-unit">{circle.unit}</span>}
        </div>
        <span className="tracking-phase-badge">{badge}</span>
      </div>
    ) : (
      <span className="tracking-sheet-handle" aria-hidden="true" />
    )}
    <div className="tracking-status-bottom tracking-hero-copy">
      <h2>{presentation.title}</h2>
      <p>{displayText(presentation.description)}</p>
    </div>
    <TrackingProgress order={order} presentation={presentation} />
  </button>
}

function LiveJourney({ order, leg, presentation, onJourney }: { order: Order; leg: TrackingLeg; presentation: TrackingPresentation; onJourney: () => void }) {
  const stored = useStore(state => state.addresses)
  const batches = usePrototype(state => state.batches)
  const batch = batches.find(item => item.orderIds.includes(order.id) && !item.completedOrderIds?.includes(order.id) && item.locked)
  const courierId = batch?.courier ?? order.assignedCourier
  const address = leg === 'delivery' ? order.returnAddressSnapshot ?? (order.returnAddressId && order.returnAddressId !== order.addressId ? stored.find(item => item.id === order.returnAddressId) : order.addressSnapshot ?? stored.find(item => item.id === order.addressId)) : order.addressSnapshot ?? stored.find(item => item.id === order.addressId)
  const position = useCourierPosition(courierId, `${order.id}:${leg}`)
  const [, refresh] = useState(0)
  useEffect(() => { const timer = window.setInterval(() => refresh(value => value + 1), 15000); return () => clearInterval(timer) }, [])
  const live = isPositionLive(position)
  const destination = address?.lat != null && address.lng != null ? { lat: address.lat, lng: address.lng } : undefined
  return <div className="live-journey">
    <CourierMap destination={destination} position={position} label={address?.label ?? 'Alamat tujuan'} className="tracking-map" />
    <div className="live-journey-status"><TrackingHero order={order} presentation={presentation} onJourney={onJourney} /><p role="status" className="tracking-location-status">{live ? 'Lokasi kurir sedang diperbarui' : position ? 'Lokasi terakhir kurir · menunggu pembaruan' : 'Menunggu kurir berbagi lokasi'}</p></div>
  </div>
}

export function TrackingContact({ order, presentation, onHelp }: { order: Order; presentation: TrackingPresentation; onHelp: () => void }) {
  const staff = usePrototype(state => state.access.users)
  const batches = usePrototype(state => state.batches)
  const batch = batches.find(item => item.orderIds.includes(order.id) && !item.completedOrderIds?.includes(order.id) && item.locked)
  const driver = staff.find(item => item.id === (batch?.courier ?? order.assignedCourier))
  const branch = branches.find(item => item.id === order.branchId) ?? branches[0]
  const showDriver = !!driver && !!presentation.mapLeg && !presentation.exception
  if (!presentation.mapLeg && !presentation.exception) return null
  const phone = (showDriver ? driver.phone : branch.phone)?.replace(/[^+\d]/g, '')
  const name = showDriver ? driver.name : branch.name.replace(/^LaundryMoe\s*/, '')
  return <section className="tracking-card tracking-contact-card" aria-label={showDriver ? 'Kurir pesanan' : 'Cabang yang menangani'}>
    <div className="tracking-contact-head">
      <div className="tracking-contact-copy">
        <h2>{name}</h2>
        {showDriver && batch?.vehicle && <span>{displayText(batch.vehicle)}</span>}
      </div>
      <div className="tracking-contact-actions">
        {phone && <a href={`tel:${phone}`} aria-label={`Telepon ${name}`} className="tracking-circle-action"><Phone size={18} strokeWidth={2} absoluteStrokeWidth /></a>}
        <button type="button" onClick={onHelp} className="tracking-circle-action" aria-label={showDriver ? 'Bantuan kurir dan pesanan' : 'Hubungi cabang dan bantuan'}><MessageCircle size={18} strokeWidth={2} absoluteStrokeWidth /></button>
      </div>
    </div>
    <div className="tracking-contact-foot">
      <div className="tracking-contact-meta">
        <p>{showDriver ? presentation.mapLeg === 'pickup' ? 'Sedang menuju alamat jemput' : 'Mengantar cucianmu kembali' : 'Cabang yang menangani pesananmu'}</p>
        <span className="tracking-contact-tip"><ShieldCheck size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Hubungi untuk arahan serah terima</span></span>
      </div>
      <ArtIcon name={showDriver ? 'courier' : 'washer'} className="tracking-contact-art" />
    </div>
  </section>
}

export function TrackingDestination({ order, presentation, onChange, onHelp }: { order: Order; presentation: TrackingPresentation; onChange?: () => void; onHelp?: () => void }) {
  const stored = useStore(state => state.addresses)
  const branch = branches.find(item => item.id === order.branchId) ?? branches[0]
  const location = trackingLocation(order, presentation, branch, stored)
  const pickup = location.kind === 'pickup'
  const showRoute = location.kind !== 'branch'
  return <section className="tracking-card tracking-destination" aria-label="Tujuan dan penyerahan" data-location={location.kind} data-pickup={pickup}>
    {showRoute ? (
      <div className="tracking-route">
        <div className="tracking-route-node">
          <div className="tracking-route-rail" aria-hidden="true">
            <span className="tracking-route-badge"><Store size={17} strokeWidth={2} absoluteStrokeWidth /></span>
            <span className="tracking-route-line" />
          </div>
          <div className="tracking-route-copy">
            <h2>{branch.name}</h2>
            <p>{displayText(branch.address).replace(/\s*[·,]\s*(?:alamat|lokasi)\s+demo\s*$/i, '')}</p>
          </div>
          {onHelp && !presentation.exception && !order.cancelled && order.stage < 9 && (
            <button type="button" onClick={onHelp} aria-label="Hubungi cabang" className="tracking-circle-action is-outline"><MessageCircle size={17} strokeWidth={2} absoluteStrokeWidth /></button>
          )}
        </div>
        <div className="tracking-route-node">
          <div className="tracking-route-rail" aria-hidden="true">
            <span className="tracking-route-badge"><Home size={17} strokeWidth={2} absoluteStrokeWidth /></span>
          </div>
          <div className="tracking-route-copy">
            <strong>{location.name}</strong>
            <p>{displayText(location.line)}</p>
            {location.contact && <p className="tracking-route-contact">{displayText(location.contact).replace(/,\s*/, ' · ')}</p>}
          </div>
        </div>
      </div>
    ) : (
      <div className="tracking-route-node">
        <div className="tracking-route-rail" aria-hidden="true">
          <span className="tracking-route-badge"><Store size={17} strokeWidth={2} absoluteStrokeWidth /></span>
        </div>
        <div className="tracking-route-copy">
          <span className="tracking-destination-label">{location.label}</span>
          <h2>{location.name}</h2>
          <p>{displayText(location.line)}</p>
        </div>
      </div>
    )}

    {location.schedule && <div className="tracking-pickup-schedule" data-previous={location.schedule.previous}>
      <CalendarClock size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
      <div className="tracking-pickup-schedule-copy"><span>{location.schedule.label}</span><strong>{displayText(location.schedule.date)}</strong>{location.schedule.time && <p>{location.schedule.time}</p>}</div>
      {onChange && pickup && !location.schedule.previous && <button type="button" onClick={onChange} className="tracking-change">Ubah jadwal</button>}
    </div>}
    {location.hours && <div className="tracking-location-row"><Clock3 size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><div><span>Jam operasional cabang</span><p>{location.hours.replace(/\s*[–—]\s*/g, '-')}</p></div></div>}
    {location.next && <div className="tracking-location-row">{location.kind === 'delivery' ? <CalendarClock size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> : order.returnMethod === 'branch' ? <PackageCheck size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> : <Truck size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}<div><span>{location.next.label}</span><p>{location.next.title}</p>{location.next.description && <small>{location.next.description}</small>}</div></div>}
    {location.notes && <div className="tracking-note-callout"><span>{pickup ? 'Catatan penjemputan' : 'Catatan pengantaran'}</span><p>{displayText(location.notes)}</p></div>}
    {onChange && !pickup && <button type="button" onClick={onChange} className="tracking-location-change"><PackageCheck size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Ubah cara menerima cucian</span><ChevronRight size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></button>}
    {location.kind === 'branch' && onHelp && !presentation.exception && !order.cancelled && order.stage < 9 && <button type="button" onClick={onHelp} className="tracking-location-change"><MessageCircle size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Hubungi cabang</span><ChevronRight size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></button>}
  </section>
}

export function TrackingItemsCard({ order, presentation }: { order: Order; presentation: TrackingPresentation }) {
  const lines = order.invoice?.lines ?? order.final ?? order.estimate
  const caring = presentation.state === 'caring' && !presentation.exception
  const packed = order.serviceIds.filter(id => order.jobs?.some(job => job.serviceId === id && job.status === 'packed')).length
  const items = order.serviceIds.map(id => {
    const service = services.find(item => item.id === id)
    const line = lines.find(item => item.label === service?.name)
    const job = order.jobs?.find(item => item.serviceId === id)
    return {
      id,
      name: service?.name ?? 'Layanan cucian',
      qtyLabel: line && line.unit && line.qty > 0 ? `${line.qty.toLocaleString('id-ID')} ${line.unit}` : 'Ditimbang',
      jobStatus: job ? jobLabels[job.status] : undefined,
      packed: job?.status === 'packed',
    }
  })
  return <section className="tracking-card tracking-items-card" aria-label="Layanan dipesan">
    <div className="tracking-card-head">
      <h3>Layanan dipesan</h3>
      {caring ? <span className="tracking-care-count" aria-label={`${packed} dari ${order.serviceIds.length} layanan sudah siap`}>{packed}/{order.serviceIds.length} siap</span> : <span className="tracking-card-meta">{order.bags} kantong</span>}
    </div>
    {caring && <div className="tracking-care-progress" role="progressbar" aria-label="Layanan siap" aria-valuemin={0} aria-valuemax={order.serviceIds.length} aria-valuenow={packed}><span style={{ width: `${order.serviceIds.length ? packed / order.serviceIds.length * 100 : 0}%` }} /></div>}
    <ul className="tracking-items-list">
      {items.map(item => <li key={item.id} className="tracking-item-row">
        <div>
          <strong>{displayText(item.name)}</strong>
          {caring && item.jobStatus && <span className={item.packed ? 'is-packed' : ''}>{item.packed && <Check size={12} strokeWidth={2.5} absoluteStrokeWidth aria-hidden="true" />}{item.jobStatus}</span>}
        </div>
        <span className="tracking-item-qty">{item.qtyLabel}</span>
      </li>)}
    </ul>
    <div className="tracking-note-callout">
      {order.handover && <p>Serah terima: {handoverLabels[order.handover] ?? order.handover}</p>}
      <p>Pengembalian: {order.returnMethod === 'delivery' ? 'Diantar kembali' : 'Ambil di cabang'}</p>
      {order.note?.trim() && <p>Catatan: {displayText(order.note)}</p>}
    </div>
  </section>
}

export function TrackingPayment({ order, presentation, onInvoice }: { order: Order; presentation: TrackingPresentation; onInvoice: () => void }) {
  const estimated = order.pricing === 'estimated'
  const lines = order.invoice?.lines ?? order.final ?? order.estimate
  const total = orderTotal(order)
  const discount = order.invoice?.discount ?? orderDiscount(order)
  const unknown = estimateIncomplete(order)
  const state = order.payment
  const finalized = !estimated && (!!order.invoice || !!order.final)
  const failed = order.checkout?.status === 'failed' || order.checkout?.status === 'expired'
  const deadline = finalized && order.returnMethod === 'delivery' && state !== 'paid' ? deliveryPaymentDeadline(order) : undefined
  const lost = finalized && deliveryLost(order)
  const minutes = deadline ? Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 60000)) : 0
  const remaining = minutes >= 60 ? `${Math.floor(minutes / 60)} jam${minutes % 60 ? ` ${minutes % 60} menit` : ''}` : `${minutes} menit`
  const unweighed = estimated ? services.filter(service => order.serviceIds.includes(service.id) && !lines.some(line => line.label === service.name)) : []

  if (presentation.exception && presentation.payment === 'hidden') return null

  return <section className="tracking-card tracking-billing" aria-label="Rincian biaya" data-paid={finalized && state === 'paid'}>
    <div className="tracking-card-head">
      <h3>Rincian biaya</h3>
      {finalized ? (
        <span className="tracking-billing-status">{state === 'paid' ? 'Lunas' : failed ? 'Belum selesai' : state === 'pending' ? 'Menunggu konfirmasi' : 'Belum dibayar'}</span>
      ) : (
        <span className="tracking-card-meta">Estimasi</span>
      )}
    </div>
    <dl className="tracking-summary-lines">
      {unweighed.map(service => <div key={service.id}><dt>{service.name}</dt><dd className="is-muted">Ditimbang</dd></div>)}
      {lines.map((line, index) => <div key={`${line.label}-${index}`}><dt>{displayText(line.label)}</dt><dd>{estimated && line.unit && line.qty === 0 ? 'Ditimbang' : rupiah(Math.round(line.qty * line.price))}</dd></div>)}
      {discount > 0 && <div className="is-discount"><dt>Diskon{order.promo ? ` (${order.promo.code})` : ''}</dt><dd>−{rupiah(discount)}</dd></div>}
      <div className="tracking-summary-total">
        <dt>{unknown ? 'Subtotal sementara' : estimated ? 'Estimasi total' : 'Total pembayaran'}</dt>
        <dd>{rupiah(total)}</dd>
      </div>
    </dl>
    {estimated && <p className="tracking-billing-note">Tidak perlu bayar sekarang. Tagihan final terbit setelah pemeriksaan di cabang.</p>}
    {finalized && state !== 'paid' && order.stage === 5 && <p className="tracking-billing-note">Cucian tetap dirawat. Kamu bisa membayar selama perawatan.</p>}
    {lost && state !== 'paid' && presentation.state !== 'branch-pickup' && <p className="tracking-billing-alert">Layanan antar tidak lagi tersedia. Lunasi lalu ambil di cabang.</p>}
    {failed && state !== 'paid' && <p className="tracking-billing-alert">{order.checkout?.status === 'expired' ? 'Sesi kedaluwarsa.' : 'Pembayaran gagal.'} Silakan coba lagi.</p>}
    {deadline && !lost && <div className="payment-deadline"><strong>Lunasi dalam {remaining}</strong><p>Paling lambat {dateTime(deadline)} agar tetap bisa diantar.</p></div>}
    {finalized && <button type="button" onClick={onInvoice} className="tracking-invoice-link"><FileText size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>{state === 'paid' ? 'Lihat bukti pembayaran' : 'Lihat rincian tagihan'}</span><ChevronRight size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></button>}
  </section>
}

export function TrackingOrderMetaCard({ order, children }: { order: Order; children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(copyTimer.current), [])
  const copyCode = () => {
    navigator.clipboard?.writeText(order.code).catch(() => {})
    setCopied(true)
    window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600)
  }
  return <section className="tracking-card tracking-meta-card" aria-label="Nomor pesanan">
    <div className="tracking-meta-head">
      <div>
        <div className="tracking-meta-code-row">
          <strong>{order.code}</strong>
          <button type="button" onClick={copyCode} className="tracking-copy-button" data-copied={copied} aria-label={copied ? 'Nomor pesanan disalin' : 'Salin nomor pesanan'}>
            <span className="tracking-copy-icon is-copy" aria-hidden="true"><Copy size={15} strokeWidth={2} absoluteStrokeWidth /></span>
            <span className="tracking-copy-icon is-check" aria-hidden="true"><Check size={15} strokeWidth={2.5} absoluteStrokeWidth /></span>
          </button>
        </div>
        <p>{createdLabel(order.createdAt)}</p>
      </div>
    </div>
    {children}
  </section>
}

export function TrackingHelpCard({ onHelp }: { onHelp: () => void }) {
  return <section className="tracking-card tracking-help-card" aria-label="Pusat bantuan">
    <div className="tracking-help-copy">
      <h3>Butuh bantuan?</h3>
      <p>Ada kendala dengan pesananmu? Tim kami siap membantu.</p>
      <button type="button" onClick={onHelp} className="tracking-help-cta">Buka Pusat bantuan</button>
    </div>
    <ArtIcon name="track" className="tracking-help-art" />
  </section>
}

export function TrackingHistory({ order }: { order: Order }) {
  const items = getTrackingJourney(order)
  const currentIndex = items.findIndex(item => item.state === 'current')
  const doneCount = items.filter(item => item.state === 'done').length
  const progressLabel = doneCount === items.length ? 'Selesai' : currentIndex >= 0 ? `Tahap ${currentIndex + 1} dari ${items.length}` : `${doneCount} dari ${items.length} tahap`
  return <div className="tracking-journey-sheet">
    <div className="tracking-journey-meta">
      <span className="tracking-journey-code">{order.code}</span>
      <span className="tracking-journey-count">{progressLabel}</span>
    </div>
    <div className="tracking-journey-card">
      <ol className="journey-timeline">
        {items.map(item => <li key={item.id} data-state={item.state} aria-current={item.state === 'current' ? 'step' : undefined}>
          <span className="journey-rail" aria-hidden="true">
            <span className="journey-dot">{item.state === 'done' && <Check size={12} strokeWidth={2.75} absoluteStrokeWidth />}</span>
          </span>
          <div className="journey-step-copy">
            <div className="journey-step-head">
              <p>{item.title}</p>
              {item.state === 'current' && <span className="journey-current-pill">Saat ini</span>}
            </div>
            {item.at && <span className="journey-step-time">{Number.isFinite(Date.parse(item.at)) ? dateTime(item.at) : displayText(item.at.split('·')[0]).trim()}</span>}
          </div>
        </li>)}
      </ol>
    </div>
  </div>
}

export default function OrderTracking({ order, presentation, onJourney }: { order: Order; presentation: TrackingPresentation; onJourney: () => void }) {
  if (presentation.mapLeg) return <LiveJourney key={`${order.id}:${presentation.mapLeg}`} order={order} leg={presentation.mapLeg} presentation={presentation} onJourney={onJourney} />
  return null
}
