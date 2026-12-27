import { useId, useState, type ReactNode, type RefObject } from 'react'
import { Check, ChevronDown, ChevronRight, Clock3, Handshake, Info, MapPin, Repeat2, Store, Ticket, Truck } from 'lucide-react'
import { PICKUP_FEE, rupiah, type Address, type Service } from '../data'
import { displayText } from '../displayText'
import { Button, Sheet, TopBar } from '../ui'
import MapPreview from './MapPreview'
import EmptyState from './EmptyState'
import LegalContent from './LegalContent'
import ServiceArt from './ServiceArt'

type Props = {
  pageRef: RefObject<HTMLDivElement>
  progress?: ReactNode
  stepDirection?: 'forward' | 'backward'
  address?: Address
  selected: Service[]
  quantities: Record<string, number>
  bags: number
  handover: string
  unattended: boolean
  handoverPhoto?: string
  sealed: boolean
  note: string
  returnMethod: 'delivery' | 'branch'
  dayLabel?: string
  timeLabel?: string
  repeatLabel?: string
  scheduleIssue?: string
  scheduleValid: boolean
  addressCovered: boolean
  instructionsValid: boolean
  subtotal: number
  total: number
  discount: number
  unknown: boolean
  promoCode: string
  promoIssue?: string
  agree: boolean
  canConfirm: boolean
  authenticated: boolean
  error: string
  onBack: () => void
  onEditServices: () => void
  onEditInstructions: () => void
  onEditSchedule: () => void
  onEditReturn: () => void
  onEditRepeat: () => void
  onChooseAddress: () => void
  onEditPin: () => void
  onRemovePromo: () => void
  onChoosePromo: () => void
  onAgree: (value: boolean) => void
  onConfirm: () => void
}

export default function CheckoutSummary(props: Props) {
  const { selected, quantities, address } = props
  const [showMap, setShowMap] = useState(false)
  const [showTerms, setShowTerms] = useState(false)
  const mapId = useId()
  return <div ref={props.pageRef} className="customer-page checkout-page">
    <TopBar title="Cek pesanan" onBack={props.onBack} right={props.progress ? <span className="booking-step-count">4 / 4</span> : undefined} />
    {props.progress && <div className="page-body checkout-progress">{props.progress}</div>}
    {selected.length === 0 ? <div className="page-body"><EmptyState title="Belum ada layanan dipilih" description="Pilih layanan untuk melanjutkan pesanan."><Button onClick={props.onEditServices}>Pilih layanan</Button></EmptyState></div> : <>
      <main className="booking-step-content checkout-main" data-direction={props.stepDirection} aria-label="Ringkasan">
      <section className="page-body checkout-services" aria-label="Layanan yang dipilih">
        <div className="checkout-section-heading">
          <div>
            <h2>Layananmu</h2>
            <p className="checkout-service-count">{selected.length} layanan · {props.bags} kantong</p>
          </div>
          <EditAction onClick={props.onEditServices} label="Ubah layanan" />
        </div>
        <div className="checkout-items">
          {selected.map(service => <CheckoutItem key={service.id} service={service} quantity={quantities[service.id] ?? 0} />)}
        </div>
        <p className="checkout-service-note"><Info className="size-3.5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Harga final mengikuti berat atau jumlah yang diperiksa di cabang.</span></p>
      </section>

      <section className="checkout-section page-body" aria-label="Ringkasan penjemputan">
        <h2>Penjemputan</h2>
        <div className="checkout-overview-card">
          <SummaryRow Icon={MapPin} label="Alamat jemput" title={displayText(address?.label) || 'Pilih alamat jemput'} onEdit={props.onChooseAddress} editLabel="Ubah alamat jemput">
            <p>{displayText(address?.line).replace(/\s*[·,]\s*alamat demo\s*$/i, '')}</p>
            {(address?.unit || address?.floor) && <p>{[address.unit ? `Unit ${address.unit}` : '', address.floor ? `Lantai ${address.floor}` : ''].filter(Boolean).join(' · ')}</p>}
            {props.addressCovered ? <button type="button" className="checkout-map-toggle" aria-expanded={showMap} aria-controls={mapId} onClick={() => setShowMap(value => !value)}>{showMap ? 'Tutup peta' : 'Lihat titik peta'}</button> : <button type="button" className="checkout-map-toggle" onClick={props.onEditPin}>Perbaiki titik peta</button>}
            {showMap && <div id={mapId} className="checkout-map"><MapPreview lat={address?.lat} lng={address?.lng} label="Alamat jemput" onEdit={props.onEditPin} /></div>}
          </SummaryRow>
          <SummaryRow Icon={Clock3} label="Jadwal jemput" title={props.scheduleValid ? props.dayLabel || 'Jadwal jemput' : 'Pilih ulang jadwal jemput'} onEdit={props.onEditSchedule} editLabel="Ubah jadwal jemput">
            {props.scheduleValid ? <p className="tabular-nums">{props.timeLabel} WIB</p> : <p className="checkout-row-issue" role="status">{props.scheduleIssue}</p>}
          </SummaryRow>
          <SummaryRow Icon={Handshake} label="Cara menyerahkan cucian" title={props.handover} onEdit={props.onEditInstructions} editLabel="Ubah cara menyerahkan cucian">
            {props.note.trim() ? <p className="checkout-note-preview">{props.note}</p> : <button type="button" className="checkout-map-toggle" onClick={props.onEditInstructions}>{props.instructionsValid ? 'Tambahkan catatan (opsional)' : 'Lengkapi petunjuk serah terima'}</button>}
            {props.unattended && <p className="checkout-handover-status">{props.handoverPhoto && props.sealed && <Check className="size-3.5" strokeWidth={2.5} absoluteStrokeWidth />}{props.handoverPhoto ? 'Foto titik tersimpan' : 'Foto titik belum ditambahkan'} · {props.sealed ? 'Kantong tertutup' : 'Periksa kantong'}</p>}
            {!props.instructionsValid && <p role="status" className="checkout-row-issue">Lengkapi petunjuk serah terima sebelum konfirmasi.</p>}
          </SummaryRow>
          <SummaryRow Icon={props.returnMethod === 'delivery' ? Truck : Store} label="Setelah selesai" title={props.returnMethod === 'delivery' ? 'Diantar kembali' : 'Ambil di cabang'} onEdit={props.onEditReturn} editLabel="Ubah pengembalian"><p>{props.returnMethod === 'delivery' ? 'Ke alamat jemput, setelah siap dan lunas' : 'Ambil sendiri setelah siap dan lunas'}</p></SummaryRow>
          {props.repeatLabel && <SummaryRow Icon={Repeat2} label="Jadwal rutin" title={props.repeatLabel} onEdit={props.onEditRepeat} editLabel="Ubah jadwal rutin"><p>Pesanan berikutnya perlu dikonfirmasi.</p></SummaryRow>}
        </div>
        {!props.addressCovered && <p role="status" className="checkout-validation"><Info className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Alamat belum terjangkau. Ubah titik atau pilih alamat lain.</span></p>}
      </section>

      <section className="checkout-section checkout-promo-section page-body" aria-label="Promo">
        {props.promoCode ? <div className={`checkout-promo-applied ${props.promoIssue ? 'has-issue' : ''}`}><Ticket className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span><strong>{props.promoCode}</strong><span>{props.promoIssue || `Hemat ${rupiah(props.discount)}`}</span></span><button type="button" onClick={props.onRemovePromo} aria-label="Hapus promo">Hapus</button></div> : <button type="button" onClick={props.onChoosePromo} className="checkout-promo-trigger"><Ticket className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Gunakan promo</span><ChevronRight className="size-5 checkout-promo-chevron" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></button>}
        {props.promoIssue && <p role="status" className="checkout-validation"><Info className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Ubah layanan agar memenuhi promo, atau hapus promo untuk melanjutkan.</span></p>}
      </section>

      <section className="checkout-section page-body" aria-label="Rincian biaya">
        <h2>Rincian biaya</h2>
        <div className="checkout-totals-card">
          <dl className="checkout-totals">
            <div><dt>{props.unknown ? 'Biaya yang sudah dihitung' : 'Subtotal layanan'}</dt><dd>{rupiah(props.subtotal)}</dd></div>
            <div><dt>{props.returnMethod === 'delivery' ? 'Jemput & antar' : 'Jemput'}</dt><dd>{rupiah(PICKUP_FEE)}</dd></div>
            {props.discount > 0 && <div className="checkout-discount-row"><dt>Diskon</dt><dd>−{rupiah(props.discount)}</dd></div>}
            <div className="checkout-total"><dt>{props.unknown ? 'Subtotal sementara' : 'Estimasi total'}</dt><dd>{rupiah(props.total)}</dd></div>
          </dl>
          {props.unknown && <p className="checkout-billing-note">Belum termasuk layanan yang beratnya belum diketahui. Ini bukan total seluruh pesanan.</p>}
          <div className="checkout-payment-info"><Info className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><div><strong>Tidak perlu bayar sekarang</strong><p>Tagihan tersedia setelah pemeriksaan di cabang. Lunasi sebelum cucian diserahkan.</p></div></div>
        </div>
      </section>

      <section className="checkout-section checkout-terms page-body" aria-label="Persetujuan pesanan">
        <details className="checkout-disclosure">
          <summary><span>Aturan pembayaran & pengantaran</span><ChevronDown className="size-5 checkout-disclosure-chevron" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></summary>
          <p className="checkout-disclosure-body">Cucian mulai dirawat setelah tagihan terbit, tanpa menunggu persetujuan atau pembayaran. Lunasi sebelum cucian diserahkan. Agar tetap bisa diantar, lunasi dalam 24 jam sejak seluruh cucian siap. Setelah batas itu, lunasi lalu ambil di cabang.</p>
        </details>
        <div className="checkout-consent-card">
          <label className="checkout-consent"><input type="checkbox" checked={props.agree} onChange={event => props.onAgree(event.target.checked)} /><span>Saya setuju ketentuan layanan dan privasi</span></label>
          <button type="button" className="checkout-terms-link" aria-haspopup="dialog" onClick={() => setShowTerms(true)}>Baca ketentuan layanan & privasi</button>
        </div>
        {props.error && <p role="alert" className="checkout-validation"><Info className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>{props.error}</span></p>}
      </section>
      </main>
      <footer className="action-dock checkout-action-dock">
        <Button className="w-full checkout-confirm-cta" disabled={!props.canConfirm} onClick={props.onConfirm}>{props.authenticated ? 'Konfirmasi penjemputan' : 'Masuk untuk melanjutkan'}</Button>
      </footer>
      <Sheet open={showTerms} onClose={() => setShowTerms(false)} title="Ketentuan layanan & privasi"><LegalContent compact /></Sheet>
    </>}
  </div>
}

function EditAction({ onClick, label }: { onClick: () => void; label: string }) {
  return <button type="button" className="checkout-edit-action" onClick={onClick} aria-label={label}>Ubah</button>
}

function SummaryRow({ Icon, label, title, children, onEdit, editLabel }: { Icon: typeof MapPin; label?: string; title: string; children?: ReactNode; onEdit: () => void; editLabel: string }) {
  return <div className="checkout-summary-row"><span className="checkout-summary-icon" aria-hidden="true"><Icon className="size-5" strokeWidth={2} absoluteStrokeWidth /></span><div>{label && <span className="checkout-row-label">{label}</span>}<strong>{title}</strong>{children}</div><EditAction onClick={onEdit} label={editLabel} /></div>
}

function CheckoutItem({ service, quantity }: { service: Service; quantity: number }) {
  return <article className="checkout-item">
    <ServiceArt id={service.id} className="checkout-item-art" art="size-9" />
    <div className="checkout-item-copy"><h3>{displayText(service.name)}</h3><p>{quantity ? `${service.unit === 'kg' ? 'Perkiraan ' : ''}${quantity.toLocaleString('id-ID')} ${service.unit}` : 'Berat ditimbang di cabang'}</p></div>
    <div className="checkout-item-price"><strong>{quantity ? rupiah(quantity * service.price) : rupiah(service.price)}</strong>{!quantity && <span>/ {service.unit}</span>}</div>
  </article>
}
