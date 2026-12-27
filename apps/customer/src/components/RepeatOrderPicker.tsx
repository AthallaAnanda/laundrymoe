import { repeatChoices, nextScheduleDate, type RepeatFrequency } from '@laundrymoe/domain/orderOptions'
import { displayText } from '@laundrymoe/domain/displayText'
import { pickupDateParts } from './BookingDatePicker'

export default function RepeatOrderPicker({ value, onChange, day, time, lastDay }: {
  value?: RepeatFrequency
  onChange: (value: RepeatFrequency | undefined) => void
  day?: string
  time?: string
  lastDay?: string
}) {
  const weekday = day ? new Date(`${day}T12:00:00+07:00`).toLocaleDateString('id-ID', { weekday: 'long', timeZone: 'Asia/Jakarta' }) : ''
  return <section aria-label="Pesanan berulang" className="rounded-[20px] bg-white p-4 sm:p-5">
    <div className="flex items-center justify-between gap-4">
      <div><h3 className="text-sm font-bold">Jadwal rutin</h3><p className="mt-1 text-xs leading-5 text-ink/55">Pilih seberapa sering kamu ingin memesan.</p></div>
      <button type="button" role="switch" aria-checked={!!value} aria-label="Aktifkan jadwal rutin" onClick={() => onChange(value ? undefined : 'weekly')} className="grid min-h-11 min-w-12 shrink-0 place-items-center">
        <span className={`relative h-7 w-12 rounded-full transition-colors ${value ? 'bg-brand' : 'bg-ink/15'}`}><span className={`absolute left-1 top-1 size-5 rounded-full bg-white shadow-sm transition-transform ${value ? 'translate-x-5' : 'translate-x-0'}`} /></span>
      </button>
    </div>
    {value && <>
      <div role="group" aria-label="Frekuensi pesanan berulang" className="mt-4 grid grid-cols-3 gap-2">
        {repeatChoices.map(choice => <button key={choice.value} type="button" aria-pressed={value === choice.value} onClick={() => onChange(choice.value)} className={`min-h-11 min-w-0 rounded-xl border px-1 text-xs font-semibold transition ${value === choice.value ? 'border-brand bg-brand-soft text-brand' : 'border-ink/10 text-ink/65 hover:border-brand/30'}`}>{choice.label}</button>)}
      </div>
      <div aria-live="polite" className="mt-3 rounded-xl bg-brand-soft/70 p-3 text-xs leading-5 text-ink/75">
        {day && time ? <><p><span className="font-semibold">{repeatChoices.find(choice => choice.value === value)?.description}</span>{value === 'monthly' ? ' mengikuti tanggal jemput pertama' : ` pada ${weekday}`}, pukul {displayText(time)} WIB</p><p className="mt-1">Berikutnya {pickupDateParts(nextScheduleDate({ day, start: 0, lastDay }, value, new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }))).full}</p></> : <p>Pilih tanggal dan jam untuk melihat jadwal rutinmu</p>}
        <p className="mt-2 text-ink/60">Pesanan berikutnya perlu kamu konfirmasi sesuai jadwal yang tersedia. Jeda atau hentikan jadwal rutin dari detail pesanan.</p>
      </div>
    </>}
  </section>
}
