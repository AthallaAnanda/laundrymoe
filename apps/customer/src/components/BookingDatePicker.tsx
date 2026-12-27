import { useEffect, useRef } from 'react'
import { dateKey, MAX_PICKUP_DAYS_AHEAD } from '@laundrymoe/domain/prototype'

export { MAX_PICKUP_DAYS_AHEAD } from '@laundrymoe/domain/prototype'

export function pickupDateParts(day: string) {
  const date = new Date(`${day}T12:00:00+07:00`)
  const format = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString('id-ID', { ...options, timeZone: 'Asia/Jakarta' })

  return {
    date: format({ day: 'numeric' }),
    month: format({ month: 'short' }),
    weekday: format({ weekday: 'short' }),
    full: format({ weekday: 'long', day: 'numeric', month: 'long' }),
    monthYear: format({ month: 'long', year: 'numeric' }),
  }
}

export default function BookingDatePicker({
  value,
  onChange,
  isDayAvailable,
}: {
  value: string
  onChange: (day: string) => void
  isDayAvailable?: (day: string) => boolean
}) {
  const days = Array.from({ length: MAX_PICKUP_DAYS_AHEAD + 1 }, (_, i) => dateKey(i))
  const dates = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = dates.current
    const selected = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!row || !selected) return
    const left = selected.offsetLeft
    const right = left + selected.offsetWidth
    if (left < row.scrollLeft) row.scrollTo({ left: Math.max(0, left - 8), behavior: 'auto' })
    else if (right > row.scrollLeft + row.clientWidth) row.scrollTo({ left: right - row.clientWidth + 8, behavior: 'auto' })
  }, [value])

  return (
    <section aria-label="Kalender penjemputan" className="booking-calendar">
      <div className="booking-field-heading">
        <h3>Tanggal jemput</h3>
        <span>{pickupDateParts(value).monthYear}</span>
      </div>
      <div ref={dates} role="group" aria-label="Tanggal penjemputan" className="booking-date-options">
        {days.map((day, index) => {
          const parts = pickupDateParts(day)
          const selected = value === day
          return (
            <button
              key={day}
              type="button"
              aria-label={`${parts.full}${day === days[0] ? ', hari ini' : ''}`}
               aria-pressed={selected}
               disabled={isDayAvailable ? !isDayAvailable(day) : false}
              onClick={() => onChange(day)}
              className="booking-date-option"
            >
              <span>{index === 0 ? 'Hari ini' : index === 1 ? 'Besok' : parts.weekday}</span>
              <strong>{parts.date}</strong>
              <span>{parts.month}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
