import { useEffect, useState } from 'react'
import { CalendarClock, Check, Clock3 } from 'lucide-react'
import { type Order } from '@laundrymoe/domain/data'
import { displayText } from '@laundrymoe/domain/displayText'
import { dateKey, dayLabel, MAX_PICKUP_DAYS_AHEAD, slotAvailable, type Slot } from '@laundrymoe/domain/prototype'
import { pushNotif } from '@laundrymoe/domain/store'
import { Button, Sheet } from '@laundrymoe/ui/ui'
import BookingDatePicker, { pickupDateParts } from './BookingDatePicker'

const slotLabel = (slot: Slot) => `${dayLabel(slot.day)}, ${slot.label}`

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
  const currentSlot = slots.find(slot => slot.branchId === order.branchId && slotLabel(slot) === order.pickupSlot)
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
  const changed = !!selectedSlot && slotLabel(selectedSlot) !== order.pickupSlot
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
        {changed && selectedSlot ? <><span>Jadwal baru</span><strong>{dayLabel(day)} · {selectedSlot.label} WIB</strong></> : <p>{selectedSlot ? 'Pilih tanggal atau jam baru untuk mengubah jadwal.' : 'Pilih jam jemput untuk melanjutkan.'}</p>}
      </div>
      <Button className="w-full" disabled={!canSave} onClick={save}>Simpan jadwal baru</Button>
    </div>
  }>
    <div className="pickup-reschedule-content">
      <div className="pickup-reschedule-current">
        <CalendarClock size={21} aria-hidden="true" />
        <div><span>Jadwal saat ini</span>{currentSlot ? <><strong>{pickupDateParts(currentSlot.day).full}</strong><p>{currentSlot.label} WIB</p></> : <strong>{displayText(order.pickupSlot)}</strong>}</div>
      </div>
      <BookingDatePicker value={day} onChange={selectDay} isDayAvailable={nextDay => branchSlots.some(slot => slot.day === nextDay && (slot.id === currentSlot?.id || available(slot)))} />
      <section className="pickup-reschedule-times" aria-label="Jam penjemputan">
        <div className="booking-field-heading"><h3>Jam jemput</h3><span>WIB</span></div>
        <div className="pickup-reschedule-time-options" role="group" aria-label="Pilihan jam jemput">
          {daySlots.map(slot => {
            const selected = slot.id === selectedId
            const usable = available(slot)
            return <button key={slot.id} type="button" aria-label={slot.label} aria-pressed={selected} disabled={!usable} className="pickup-reschedule-time" onClick={() => { setSelectedId(slot.id); setError('') }}>
              <Clock3 size={18} aria-hidden="true" />
              <strong>{slot.label}</strong>
              <span>{!usable ? 'Tidak tersedia' : slot.id === currentSlot?.id ? 'Jadwal saat ini' : 'Tersedia'}</span>
              <span className="pickup-reschedule-check" aria-hidden="true">{selected && <Check size={12} />}</span>
            </button>
          })}
        </div>
        {!daySlots.some(available) ? <p className="pickup-reschedule-helper">Tidak ada jam jemput tersedia di tanggal ini. Pilih tanggal lain.</p> : <p className="pickup-reschedule-helper">Kurir datang dalam rentang waktu yang dipilih.</p>}
      </section>
      {(error || !allowed || unavailableSelection) && <p role="alert" className="pickup-reschedule-error">{!allowed ? 'Pesanan sudah masuk jadwal pelaksanaan kurir. Hubungi cabang untuk mengubah jadwal.' : unavailableSelection ? 'Jam yang dipilih tidak lagi tersedia. Pilih jam atau tanggal lain.' : error}</p>}
    </div>
  </Sheet>
}
