import { useEffect, useState } from 'react'
import { CalendarClock, Info } from 'lucide-react'
import { type Order } from '../data'
import { displayText } from '../displayText'
import { dateKey, dayLabel, MAX_PICKUP_DAYS_AHEAD, slotAvailable, slotUsage, type Slot } from '../prototype'
import { pushNotif } from '../store'
import { Button, Sheet } from '../ui'
import BookingDatePicker, { pickupDateParts } from './BookingDatePicker'

const normalizeDash = (value: string) => value.replace(/\s*[–—]\s*/g, '-')
const formatSlotTime = (label: string) => label.replace(/\s*[–—-]\s*/g, ' - ')
const slotLabel = (slot: Slot) => `${dayLabel(slot.day)}, ${normalizeDash(slot.label)}`

export default function PickupRescheduleSheet({ order, slots, open, allowed, onClose, onUpdate }: {
  order: Order
  slots: Slot[]
  open: boolean
  allowed: boolean
  onClose: () => void
  onUpdate: (order: Order) => void
}) {
  const branchSlots = slots.filter(slot => slot.branchId === order.branchId && slot.day >= dateKey() && slot.day <= dateKey(MAX_PICKUP_DAYS_AHEAD))
  const units = order.bags + order.serviceIds.filter(id => id === 'bed').length
  const currentSlot = slots.find(slot => slot.branchId === order.branchId && normalizeDash(slotLabel(slot)) === normalizeDash(order.pickupSlot))
  const available = (slot: Slot) => slotAvailable(slot, units, order.id)
  const initialDay = branchSlots.find(slot => slot.id === currentSlot?.id)?.day ?? branchSlots.find(available)?.day ?? dateKey()
  const [day, setDay] = useState(initialDay)
  const [selectedId, setSelectedId] = useState(currentSlot?.id ?? '')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setDay(initialDay)
    setSelectedId(currentSlot?.id ?? '')
    setError('')
  }, [open, order.id, order.pickupSlot])

  const daySlots = branchSlots.filter(slot => slot.day === day).sort((a, b) => a.start - b.start)
  const selectedSlot = daySlots.find(slot => slot.id === selectedId)
  const changed = !!selectedSlot && normalizeDash(slotLabel(selectedSlot)) !== normalizeDash(order.pickupSlot)
  const canSave = allowed && changed && !!selectedSlot && available(selectedSlot)
  const unavailableSelection = changed && selectedSlot && !available(selectedSlot)

  const selectDay = (nextDay: string) => {
    const preferredStart = selectedSlot?.start ?? currentSlot?.start
    const matchingTime = branchSlots.find(slot => slot.day === nextDay && slot.start === preferredStart && available(slot))
    setDay(nextDay)
    setSelectedId(matchingTime?.id ?? '')
    setError('')
  }

  const save = () => {
    if (!canSave || !selectedSlot) return
    const pickupSlot = slotLabel(selectedSlot)
    try {
      onUpdate({ ...order, pickupSlot, ...(order.pickupFailure ? { pickupFailure: undefined, stage: 0 } : {}) })
      pushNotif({ kind: 'status', title: 'Jadwal jemput diubah', body: `${order.code} kini dijemput ${pickupSlot}.`, orderId: order.id })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Jadwal belum tersimpan. Coba lagi.')
    }
  }

  return <Sheet open={open} onClose={onClose} title="Ubah jadwal jemput" footer={
    <div className="pickup-reschedule-footer">
      <div className="pickup-reschedule-preview" aria-live="polite" aria-atomic="true">
        {changed && selectedSlot ? <><span>Jadwal baru</span><strong>{dayLabel(day)} · {formatSlotTime(selectedSlot.label)} WIB</strong></> : <p>{selectedSlot ? 'Pilih tanggal atau jam baru untuk mengubah jadwal.' : 'Pilih jam jemput untuk melanjutkan.'}</p>}
      </div>
      <Button className="w-full" disabled={!canSave} onClick={save}>Simpan jadwal baru</Button>
    </div>
  }>
    <div className="pickup-reschedule-content">
      <div className="pickup-reschedule-current">
        <span className="pickup-reschedule-icon" aria-hidden="true">
          <CalendarClock size={20} strokeWidth={2} absoluteStrokeWidth />
        </span>
        <div><span>Jadwal saat ini</span>{currentSlot ? <><strong>{pickupDateParts(currentSlot.day).full}</strong><p>{formatSlotTime(currentSlot.label)} WIB</p></> : <strong>{displayText(order.pickupSlot)}</strong>}</div>
      </div>
      <BookingDatePicker value={day} onChange={selectDay} isDayAvailable={nextDay => branchSlots.some(slot => slot.day === nextDay && (slot.id === currentSlot?.id || available(slot)))} />
      <section className="pickup-reschedule-times" aria-label="Jam penjemputan">
        <div className="booking-field-heading"><h3>Jam penjemputan</h3><span>WIB</span></div>
        <div className="booking-slot-options" role="radiogroup" aria-label="Pilihan jam jemput">
          {daySlots.map(slot => {
            const selected = slot.id === selectedId
            const usable = available(slot)
            const isCurrent = slot.id === currentSlot?.id
            const used = slotUsage(slot)
            const reason = usable ? (isCurrent ? 'Jadwal saat ini' : 'Tersedia') : slot.closed ? 'Tidak tersedia' : used.units + units > slot.maxUnits ? 'Kapasitas tidak cukup' : used.stops >= slot.maxStops ? 'Jadwal penuh' : 'Sudah ditutup'
            return <label key={slot.id} className="booking-slot-option" data-selected={selected} data-disabled={!usable}>
              <input type="radio" name="reschedule-pickup-slot" value={slot.id} checked={selected} disabled={!usable} onChange={() => { setSelectedId(slot.id); setError('') }} aria-label={`${normalizeDash(slot.label)} WIB, ${reason}`} className="sr-only" />
              <strong>{formatSlotTime(slot.label)}</strong>
              {(!usable || isCurrent) && <span>{reason}</span>}
            </label>
          })}
        </div>
        {!daySlots.some(available)
          ? <p role="status" className="booking-inline-error"><Info size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Tidak ada jam jemput tersedia di tanggal ini. Pilih tanggal lain.</span></p>
          : <p className="booking-helper">Kurir datang dalam rentang waktu yang dipilih.</p>}
      </section>
      {(error || !allowed || unavailableSelection) && <p role="alert" className="booking-inline-error"><Info size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>{!allowed ? 'Pesanan sudah masuk jadwal pelaksanaan kurir. Hubungi cabang untuk mengubah jadwal.' : unavailableSelection ? 'Jam yang dipilih tidak lagi tersedia. Pilih jam atau tanggal lain.' : error}</span></p>}
    </div>
  </Sheet>
}
