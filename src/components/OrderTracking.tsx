import { useEffect, useState, type ReactNode } from 'react'
import { CalendarClock, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, FileText, MapPin, MessageCircle, MessageSquare, PackageCheck, Phone, Store, Truck, UserRound, ShoppingBag, WashingMachine } from 'lucide-react'
import { rupiah, services, type Order } from '../data'
import { branches, useStore } from '../store'
import { orderTotal, usePrototype } from '../prototype'
import { isPositionLive, useCourierPosition } from '../courierTracking'
import { getTrackingJourney, TRACKING_PHASES, type TrackingLeg, type TrackingPresentation } from '../orderTracking'
import { deliveryPaymentDeadline, deliveryLost } from '../paymentPolicy'
import { displayText } from '../displayText'
import TrackingProgress from './TrackingProgress'
import ArtIcon from './ArtIcon'
import ServiceArt from './ServiceArt'
import CourierMap from './CourierMap'
import { trackingContext, trackingLocation } from '../trackingSections'

const dateTime = (value: string) => new Date(value).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB'
const jobLabels = { queued: 'Menunggu giliran', working: 'Sedang dikerjakan', qc: 'Pemeriksaan kualitas', rework: 'Perawatan ulang', packed: 'Siap dan dikemas' }

function StageCard({ children }: { children: ReactNode }) { return <section className="tracking-info-card tracking-care-section" aria-label="Progres layanan">{children}</section> }

function CareServiceRow({ id, order }: { id: string; order: Order }) {
  const service = services.find(item => item.id === id)
  const job = order.jobs?.find(item => item.serviceId === id)
  return <div className="care-service-row"><ServiceArt id={id} className="size-11 rounded-lg" art="size-9" /><div className="min-w-0 flex-1"><p className="text-[15px] font-medium">{service?.name ?? 'Layanan cucian'}</p><p className="mt-1 text-[14px] text-ink/60">{job ? jobLabels[job.status] : 'Menunggu pembaruan cabang'}</p></div>{job?.status === 'packed' && <Check className="size-5 text-emerald-700" />}</div>
}

export function TrackingHero({ order, presentation, onJourney }: { order: Order; presentation: TrackingPresentation; onJourney: () => void }) {
  const time = presentation.state === 'scheduled' || presentation.mapLeg === 'pickup' ? order.pickupSlot : presentation.phase === 'care' ? order.eta : presentation.state === 'delivery-scheduled' || presentation.mapLeg === 'delivery' ? order.delivery?.slot : undefined
  const heading = presentation.exception ? 'Ada pembaruan pesanan' : presentation.state === 'complete' ? 'Terima kasih!' : time ? presentation.phase === 'care' ? 'Estimasi selesai' : presentation.mapLeg === 'delivery' || presentation.state === 'delivery-scheduled' ? 'Jadwal pengantaran' : 'Jadwal penjemputan' : presentation.state === 'branch-pickup' ? 'Ambil di cabang' : presentation.state === 'ready' ? 'Siap kembali ke kamu' : 'Perjalanan cucianmu'
  const badge = presentation.exception ? 'Perlu perhatian' : presentation.state === 'complete' ? 'Selesai' : TRACKING_PHASES[presentation.phaseIndex].short
  return <button type="button" onClick={onJourney} className="tracking-status-card" aria-label="Rincian perjalanan pesanan" data-exception={presentation.exception}>
    <div className="tracking-status-top">{presentation.state === 'complete' ? <span className="tracking-success-icon" aria-hidden="true"><CheckCircle2 size={28} /></span> : <span className="tracking-order-icon" aria-hidden="true"><ShoppingBag size={23} /></span>}<div className="tracking-headline"><h2>{heading}</h2>{time && !presentation.exception && <p className="tracking-eta"><Clock3 size={13} />{displayText(time)}</p>}</div><span className="tracking-phase-badge">{badge}</span></div>
    <TrackingProgress order={order} presentation={presentation} />
    <div className="tracking-status-bottom"><div><h3>{presentation.title}</h3><p>{displayText(presentation.description)}</p></div><ChevronRight size={23} /></div>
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
  return <section className="tracking-contact" aria-label={showDriver ? 'Kurir pesanan' : 'Cabang yang menangani'}>
    {showDriver ? <span className="tracking-contact-art tracking-courier-motion" aria-hidden="true"><ArtIcon name="courier" className="tracking-courier-rider" /></span> : <ArtIcon name="washer" className="tracking-contact-art" />}
    <div className="tracking-contact-copy"><h2>{name}</h2><p>{showDriver ? presentation.mapLeg === 'pickup' ? 'Sedang menuju alamat jemput' : 'Mengantar cucianmu kembali' : 'Cabang yang menangani pesananmu'}</p>{showDriver && batch?.vehicle && <span>{displayText(batch.vehicle)}</span>}</div>
    <div className="tracking-contact-actions"><button type="button" onClick={onHelp} className="icon-button" aria-label={showDriver ? 'Bantuan kurir dan pesanan' : 'Hubungi cabang dan bantuan'}><MessageCircle size={20} /></button>{phone && <a href={`tel:${phone}`} aria-label={`Telepon ${name}`} className="icon-button"><Phone size={20} /></a>}</div>
  </section>
}

export function TrackingDestination({ order, presentation, onChange, onHelp }: { order: Order; presentation: TrackingPresentation; onChange?: () => void; onHelp?: () => void }) {
  const stored = useStore(state => state.addresses)
  const branch = branches.find(item => item.id === order.branchId) ?? branches[0]
  const location = trackingLocation(order, presentation, branch, stored)
  const pickup = location.kind === 'pickup'
  return <section className="tracking-destination" aria-label="Tujuan dan penyerahan" data-location={location.kind} data-pickup={pickup}>
    <div className="tracking-destination-label">{location.label}</div>
    <div className="tracking-destination-top">
      <span className="tracking-destination-icon" aria-hidden="true">{location.kind === 'branch' ? <Store size={21} /> : <MapPin size={21} />}</span>
      <div className="tracking-destination-copy">
        <h2>{location.name}</h2>
        <p className="tracking-destination-line">{displayText(location.line)}</p>
      </div>
    </div>
    {location.contact && <p className="tracking-destination-contact"><UserRound size={17} aria-hidden="true" /><span>{displayText(location.contact)}</span></p>}
    {location.schedule && <div className="tracking-pickup-schedule" data-previous={location.schedule.previous}>
      <CalendarClock size={19} aria-hidden="true" />
      <div className="tracking-pickup-schedule-copy"><span>{location.schedule.label}</span><strong>{displayText(location.schedule.date)}</strong>{location.schedule.time && <p>{location.schedule.time}</p>}</div>
      {onChange && pickup && !location.schedule.previous && <button type="button" onClick={onChange} className="tracking-change">Ubah jadwal</button>}
    </div>}
    {location.hours && <div className="tracking-location-row"><Clock3 size={19} aria-hidden="true" /><div><span>Jam operasional cabang</span><p>{location.hours}</p></div></div>}
    {location.next && <div className="tracking-location-row">{location.kind === 'delivery' ? <CalendarClock size={19} aria-hidden="true" /> : order.returnMethod === 'branch' ? <PackageCheck size={19} aria-hidden="true" /> : <Truck size={19} aria-hidden="true" />}<div><span>{location.next.label}</span><p>{location.next.title}</p>{location.next.description && <small>{location.next.description}</small>}</div></div>}
    {location.notes && <details className="tracking-address-note"><summary><MessageSquare size={18} aria-hidden="true" /><span>{pickup ? 'Catatan penjemputan' : 'Catatan pengantaran'}</span><ChevronDown size={17} aria-hidden="true" /></summary><p>{displayText(location.notes)}</p></details>}
    {onChange && !pickup && <button type="button" onClick={onChange} className="tracking-location-change"><PackageCheck size={18} aria-hidden="true" /><span>Ubah cara menerima cucian</span><ChevronRight size={17} aria-hidden="true" /></button>}
    {location.kind === 'branch' && onHelp && !presentation.exception && !order.cancelled && order.stage < 9 && <button type="button" onClick={onHelp} className="tracking-location-change"><MessageCircle size={18} aria-hidden="true" /><span>Hubungi cabang</span><ChevronRight size={17} aria-hidden="true" /></button>}
  </section>
}

export function TrackingPayment({ order, presentation, onInvoice }: { order: Order; presentation: TrackingPresentation; onInvoice: () => void }) {
  if (order.stage < 4 || order.pricing !== 'finalized' || !order.invoice && !order.final || presentation.exception && presentation.payment === 'hidden') return null
  const state = order.payment
  const failed = order.checkout?.status === 'failed' || order.checkout?.status === 'expired'
  const deadline = order.returnMethod === 'delivery' && state !== 'paid' ? deliveryPaymentDeadline(order) : undefined
  const lost = deliveryLost(order)
  const minutes = deadline ? Math.max(0, Math.ceil((Date.parse(deadline) - Date.now()) / 60000)) : 0
  const remaining = minutes >= 60 ? `${Math.floor(minutes / 60)} jam${minutes % 60 ? ` ${minutes % 60} menit` : ''}` : `${minutes} menit`
  const quantities = (order.invoice?.lines ?? order.final ?? []).filter(line => line.unit).map(line => `${line.qty.toLocaleString('id-ID')} ${line.unit}`).join(' · ')
  return <section className="tracking-billing" aria-label="Tagihan dan pembayaran" data-paid={state === 'paid'}><div className="tracking-billing-top"><div><p className="tracking-billing-eyebrow">{state === 'paid' ? 'Pembayaran beres' : 'Tagihan cucianmu'}</p><strong className="tracking-billing-amount">{rupiah(orderTotal(order))}</strong><p className="tracking-billing-status">{state === 'paid' ? 'Lunas' : failed ? 'Pembayaran belum selesai' : state === 'pending' ? 'Menunggu konfirmasi pembayaran' : 'Belum dibayar'}</p></div><span className="tracking-billing-art" aria-hidden="true"><ArtIcon name="folded" /><span>{state === 'paid' ? <Check size={18} /> : <FileText size={18} />}</span></span></div>
    {quantities && <p className="tracking-billing-quantities">Hasil pemeriksaan: {quantities}</p>}
    {state !== 'paid' && order.stage === 5 && <p className="tracking-billing-note">Cucian tetap dirawat. Kamu bisa membayar selama perawatan.</p>}
    {lost && state !== 'paid' && presentation.state !== 'branch-pickup' && <p className="mt-3 text-[15px] text-brand">Layanan antar tidak lagi tersedia. Lunasi lalu ambil di cabang.</p>}
    {failed && state !== 'paid' && <p className="mt-3 text-[15px] text-brand">{order.checkout?.status === 'expired' ? 'Sesi kedaluwarsa.' : 'Pembayaran gagal.'} Silakan coba lagi.</p>}
    {deadline && !lost && <div className="payment-deadline"><strong>Lunasi dalam {remaining}</strong><p>Paling lambat {dateTime(deadline)} agar tetap bisa diantar. Batas ini dihitung 24 jam sejak seluruh cucian siap.</p></div>}
    <button type="button" onClick={onInvoice} className="tracking-invoice-link"><span>{state === 'paid' ? 'Lihat bukti pembayaran' : 'Lihat rincian tagihan'}</span><ChevronRight size={17} /></button>
  </section>
}

export function TrackingHistory({ order }: { order: Order }) {
  return <div className="tracking-journey-sheet"><p className="tracking-journey-code">{order.code}</p><ol className="journey-timeline">{getTrackingJourney(order).map(item => <li key={item.id} data-state={item.state} aria-current={item.state === 'current' ? 'step' : undefined}><span className="journey-dot">{item.state === 'done' && <Check className="size-3.5" />}</span><div className="journey-step-copy"><p>{item.title}</p>{item.at && <span>{Number.isFinite(Date.parse(item.at)) ? dateTime(item.at) : displayText(item.at.split('·')[0]).trim()}</span>}</div></li>)}</ol>
    {order.payment === 'paid' && <div className="journey-payment"><Check className="size-5" /><div><strong>Pembayaran lunas</strong>{order.paidAt && <p>{dateTime(order.paidAt)}</p>}</div></div>}
  </div>
}

export default function OrderTracking({ order, presentation, onJourney }: { order: Order; presentation: TrackingPresentation; onJourney: () => void }) {
  const context = trackingContext(order, presentation)
  const packed = order.serviceIds.filter(id => order.jobs?.some(job => job.serviceId === id && job.status === 'packed')).length
  if (presentation.mapLeg) return <LiveJourney key={`${order.id}:${presentation.mapLeg}`} order={order} leg={presentation.mapLeg} presentation={presentation} onJourney={onJourney} />
  return <div className="tracking-context">
    {context && <section className="tracking-stage-banner" data-tone={context.tone} aria-label="Informasi tahap pesanan">
      <div><h2>{context.title}</h2><p>{context.description}</p><div className="tracking-context-meta"><span><ShoppingBag size={14} aria-hidden="true" />{order.bags} kantong</span><span><WashingMachine size={14} aria-hidden="true" />{order.serviceIds.length} layanan</span></div></div>
      <ArtIcon name={context.art} />
      {context.timestamp && <p className="tracking-context-time"><CheckCircle2 size={15} aria-hidden="true" />{context.timestamp.label} {context.timestamp.date}, {context.timestamp.time}</p>}
    </section>}
    {presentation.state === 'caring' && !presentation.exception && <StageCard>
      <div className="tracking-care-heading"><div><h3>Progres layanan</h3><p>{packed} dari {order.serviceIds.length} layanan siap</p></div><span className="tracking-care-count" aria-label={`${packed} dari ${order.serviceIds.length} layanan sudah siap`}>{packed}/{order.serviceIds.length}</span></div>
      <div className="tracking-care-progress" role="progressbar" aria-label="Layanan siap" aria-valuemin={0} aria-valuemax={order.serviceIds.length} aria-valuenow={packed}><span style={{ width: `${order.serviceIds.length ? packed / order.serviceIds.length * 100 : 0}%` }} /></div>
      <div className="tracking-care-services">{order.serviceIds.slice(0, 2).map(id => <CareServiceRow key={id} id={id} order={order} />)}</div>
      {order.serviceIds.length > 2 && <details className="disclosure"><summary>{order.serviceIds.length - 2} layanan lainnya</summary><div className="disclosure-body">{order.serviceIds.slice(2).map(id => <CareServiceRow key={id} id={id} order={order} />)}</div></details>}
    </StageCard>}
  </div>
}
