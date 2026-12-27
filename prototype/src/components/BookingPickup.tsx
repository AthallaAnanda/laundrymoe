import { useEffect, useRef, useState } from 'react'
import { Camera, ChevronDown, Handshake, Info, MessageSquare, PackageOpen, Repeat2, Store, Truck } from 'lucide-react'
import type { Order } from '../data'
import type { PickupSection } from '../bookingFlow'
import { slotAvailable, slotUsage, type Slot } from '../prototype'
import { repeatChoices } from '../orderOptions'
import { Sheet } from '../ui'
import BookingDatePicker from './BookingDatePicker'
import RepeatOrderPicker from './RepeatOrderPicker'

export const HANDOVERS = {
  direct: { title: 'Serahkan ke kurir', shortTitle: 'Serah langsung', detail: 'Temui kurir', Icon: Handshake },
  deposit: { title: 'Titip ke orang lain', shortTitle: 'Titipkan', detail: 'Ke orang yang kamu pilih', Icon: Store },
  unattended: { title: 'Diletakkan di titik aman', shortTitle: 'Titik aman', detail: 'Tanpa bertemu', Icon: PackageOpen },
}
type Props = {
  addressCovered: boolean
  day: string
  onDay: (day: string) => void
  slots: Slot[]
  slotId: string
  onSlot: (id: string) => void
  units: number
  scheduleIssue?: string
  handover: keyof typeof HANDOVERS
  onHandover: (value: keyof typeof HANDOVERS) => void
  note: string
  onNote: (value: string) => void
  photo: string
  onPhoto: (value: string) => void
  sealed: boolean
  onSealed: (value: boolean) => void
  bags: number
  returnMethod: 'delivery' | 'branch'
  onReturnMethod: (value: 'delivery' | 'branch') => void
  repeat?: Order['repeat']
  onRepeat: (value: Order['repeat']) => void
  repeatDay?: string
  repeatLastDay?: string
  time?: string
  editSection?: PickupSection
}

export default function BookingPickup(props: Props) {
  const [returnSheet, setReturnSheet] = useState(false)
  const returnAction = useRef<HTMLButtonElement>(null)
  const [showNote, setShowNote] = useState(!!props.note.trim())
  const [repeatOpen, setRepeatOpen] = useState(props.editSection === 'repeat')
  const noteRequired = props.handover !== 'direct'
  useEffect(() => {
    if (props.editSection === 'return') {
      returnAction.current?.focus({ preventScroll: true })
      setReturnSheet(true)
    }
  }, [props.editSection])
  return <div className="booking-pickup">
    {!props.addressCovered && <p role="status" className="booking-inline-error"><Info className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Pilih alamat yang terjangkau untuk melihat jadwal.</span></p>}

    <section className="booking-pickup-section" data-pickup-section="schedule" tabIndex={-1} aria-label="Jadwal penjemputan">
      <h2>Kapan kami jemput?</h2>
      <BookingDatePicker value={props.day} onChange={props.onDay} />
      <div className="booking-field-heading"><h3>Jam penjemputan</h3><span>WIB</span></div>
      <div role="radiogroup" aria-label="Jam penjemputan" className="booking-slot-options">
        {props.slots.map(slot => {
          const available = slotAvailable(slot, props.units)
          const used = slotUsage(slot)
          const reason = available ? 'Tersedia' : slot.closed ? 'Tidak tersedia' : used.units + props.units > slot.maxUnits ? 'Kapasitas tidak cukup' : used.stops >= slot.maxStops ? 'Jadwal penuh' : 'Sudah ditutup'
          return <label key={slot.id} className="booking-slot-option" data-selected={slot.id === props.slotId} data-disabled={!available}>
            <input type="radio" name="pickup-slot" value={slot.id} checked={slot.id === props.slotId} disabled={!available} onChange={() => props.onSlot(slot.id)} aria-label={`${slot.label.replace(/\s*[–—]\s*/g, '-')} WIB, ${reason}`} className="sr-only" />
            <strong>{slot.label.replace(/\s*[–—-]\s*/g, ' - ')}</strong>
            {!available && <span>{reason}</span>}
          </label>
        })}
      </div>
      {props.slots.length === 0 && <p role="status" className="booking-inline-error"><Info className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>{props.addressCovered ? 'Belum ada jadwal untuk tanggal ini. Pilih tanggal lain.' : 'Jadwal tersedia setelah alamat jemput dipilih.'}</span></p>}
      {props.slotId && props.scheduleIssue && <p role="status" className="booking-inline-error"><Info className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>{props.scheduleIssue}</span></p>}
    </section>

    <section className="booking-pickup-section" data-pickup-section="handover" tabIndex={-1} aria-label="Serah terima cucian">
      <h2>Cara menyerahkan cucian</h2>
      <div role="radiogroup" aria-label="Cara serah terima" className="booking-handover-options">
        {Object.entries(HANDOVERS).map(([id, { title, detail, Icon }]) => <label key={id} className="booking-handover-option" data-selected={props.handover === id}>
          <input type="radio" name="handover" checked={props.handover === id} onChange={() => props.onHandover(id as Props['handover'])} aria-label={title} className="sr-only" />
          <Icon className="size-5 booking-handover-icon" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          <span className="booking-handover-copy"><strong>{title}</strong><span>{detail}</span></span>
          <i className="booking-radio-mark" aria-hidden="true" />
        </label>)}
      </div>
      {noteRequired || showNote ? <label className="booking-note-field"><span>{props.handover === 'deposit' ? 'Nama penitip & petunjuk' : props.handover === 'unattended' ? 'Petunjuk titik peletakan' : 'Catatan untuk kurir & cabang (opsional)'}</span><textarea rows={3} required={noteRequired} minLength={noteRequired ? 5 : undefined} value={props.note} onChange={event => props.onNote(event.target.value)} placeholder={props.handover === 'unattended' ? 'Contoh: di bangku teras, sebelah pintu masuk' : props.handover === 'deposit' ? 'Contoh: titip ke Pak Budi di pos keamanan' : 'Contoh: hubungi saya saat tiba di depan rumah'} /></label> : <button type="button" className="booking-note-trigger" onClick={() => setShowNote(true)}><MessageSquare className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />Tambahkan catatan (opsional)</button>}
      {noteRequired && <p className="booking-helper">Isi nama atau lokasi yang jelas agar kurir mudah menemukan cucianmu.</p>}
      {props.handover === 'unattended' && <div className="booking-unattended">
        <label className="booking-photo-field"><Camera className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span><strong>Foto titik peletakan</strong><span>{props.photo || 'Bantu kurir menemukan kantongmu'}</span></span><span className="booking-photo-action">{props.photo ? 'Ganti' : 'Pilih foto'}</span><input type="file" accept="image/*" aria-label="Foto titik peletakan" className="sr-only" onChange={event => props.onPhoto(event.target.files?.[0]?.name ?? '')} /></label>
        <label className="booking-sealed"><input type="checkbox" checked={props.sealed} onChange={event => props.onSealed(event.target.checked)} /><span>Semua {props.bags} kantong sudah tertutup</span></label>
      </div>}
    </section>

    <section className="booking-pickup-section" data-pickup-section="return" tabIndex={-1} aria-label="Pengembalian cucian">
      <h2>Cara menerima cucian</h2>
      <div className="booking-return-row">{props.returnMethod === 'delivery' ? <Truck className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> : <Store className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}<div><strong>{props.returnMethod === 'delivery' ? 'Diantar kembali' : 'Ambil di cabang'}</strong><p>{props.returnMethod === 'delivery' ? 'Ke alamat jemput setelah siap dan lunas.' : 'Ambil sendiri setelah siap dan lunas.'}</p></div><button ref={returnAction} type="button" className="checkout-edit-action" aria-label="Ubah cara menerima cucian" onClick={() => setReturnSheet(true)}>Ubah</button></div>
    </section>
    <section className="booking-pickup-section booking-repeat-section" data-pickup-section="repeat" tabIndex={-1} aria-label="Jadwal rutin">
      <details className="booking-repeat-disclosure" open={repeatOpen} onToggle={event => setRepeatOpen(event.currentTarget.open)}>
        <summary><Repeat2 className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span><strong>Jadwal rutin <small>(opsional)</small></strong><span>{repeatChoices.find(choice => choice.value === props.repeat)?.description || 'Sekali jemput'}</span></span><ChevronDown className="size-5 booking-repeat-chevron" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></summary>
        <RepeatOrderPicker value={props.repeat} onChange={props.onRepeat} day={props.repeatDay} lastDay={props.repeatLastDay} time={props.time} />
      </details>
    </section>

    <Sheet open={returnSheet} onClose={() => setReturnSheet(false)} title="Cara menerima cucian">
      <div role="radiogroup" aria-label="Cara menerima cucian" className="booking-return-options">
        {(['delivery', 'branch'] as const).map(method => <label key={method} className="booking-return-option" data-selected={props.returnMethod === method}>
          <input type="radio" name="return-method" checked={props.returnMethod === method} onChange={() => { props.onReturnMethod(method); setReturnSheet(false) }} className="sr-only" aria-label={method === 'delivery' ? 'Diantar kembali' : 'Ambil di cabang'} />
          {method === 'delivery' ? <Truck className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> : <Store className="size-5" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}<span><strong>{method === 'delivery' ? 'Diantar kembali' : 'Ambil di cabang'}</strong><span>{method === 'delivery' ? 'Ke alamat jemput setelah siap dan lunas.' : 'Ambil sendiri setelah siap dan lunas.'}</span></span><i className="booking-radio-mark" aria-hidden="true" />
        </label>)}
      </div>
    </Sheet>
  </div>
}
