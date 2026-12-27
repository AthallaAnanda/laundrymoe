import { BOOKING_STEPS } from '@laundrymoe/domain/bookingFlow'

export default function BookingProgress({ step }: { step: number }) {
  return <ol aria-label="Langkah pemesanan" className="booking-progress">
    {BOOKING_STEPS.map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined} data-reached={index <= step}>
      <div className="booking-progress-track" aria-hidden="true"><span style={{ transform: `scaleX(${index <= step ? 1 : 0})` }} /></div>
      <span className="booking-progress-label">{label}</span>
    </li>)}
  </ol>
}
