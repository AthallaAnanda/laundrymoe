export type Voucher = {
  code: string
  title: string
  kind: 'percent' | 'flat'
  value: number
  max?: number
  min: number
  newUser?: boolean
}

export const vouchers: Voucher[] = [
  { code: 'HALOMOE', title: 'Diskon 30% pesanan pertama', kind: 'percent', value: 30, max: 25000, min: 30000, newUser: true },
  { code: 'HEMAT10', title: 'Potongan Rp10.000', kind: 'flat', value: 10000, min: 50000 },
  { code: 'CUCI20', title: 'Diskon 20% maks Rp15.000', kind: 'percent', value: 20, max: 15000, min: 40000 },
]

export const discountOf = (voucher: Voucher, total: number) => {
  if (total < voucher.min) return 0
  const amount = voucher.kind === 'flat' ? voucher.value : Math.round(total * voucher.value / 100)
  return Math.max(0, Math.min(amount, voucher.max ?? amount, total))
}

export function resolvePromo(code: string, total: number, firstOrder: boolean, unknownWeight = false) {
  const voucher = vouchers.find(item => item.code === code.trim().toUpperCase())
  const error = !voucher ? 'Kode promo tidak ditemukan'
    : voucher.newUser && !firstOrder ? 'Promo ini khusus pesanan pertama'
    : unknownWeight ? 'Isi perkiraan berat semua layanan untuk menggunakan promo'
    : total < voucher.min ? `Minimum pesanan Rp${voucher.min.toLocaleString('id-ID')}`
    : ''
  return { voucher, error, amount: !error && voucher ? discountOf(voucher, total) : 0 }
}

export type RepeatFrequency = 'weekly' | 'biweekly' | 'monthly'
export type RepeatSchedule = { day: string; start: number; lastDay?: string }
export const repeatChoices: { value: RepeatFrequency; label: string; description: string }[] = [
  { value: 'weekly', label: 'Mingguan', description: 'Setiap minggu' },
  { value: 'biweekly', label: '2 mingguan', description: 'Setiap 2 minggu' },
  { value: 'monthly', label: 'Bulanan', description: 'Setiap bulan' },
]

/** Preserve the original monthly day, clamping only the current occurrence. */
export function repeatDate(anchor: string, frequency: RepeatFrequency, occurrence = 1) {
  const date = new Date(`${anchor}T12:00:00Z`)
  if (frequency === 'monthly') {
    const day = date.getUTCDate()
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() + occurrence)
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
    date.setUTCDate(Math.min(day, last))
  } else date.setUTCDate(date.getUTCDate() + (frequency === 'weekly' ? 7 : 14) * occurrence)
  return date.toISOString().slice(0, 10)
}

export function nextRepeatDate(anchor: string, frequency: RepeatFrequency, today: string) {
  const start = new Date(`${anchor}T12:00:00Z`)
  const now = new Date(`${today}T12:00:00Z`)
  const elapsed = frequency === 'monthly'
    ? (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + now.getUTCMonth() - start.getUTCMonth()
    : Math.floor((now.getTime() - start.getTime()) / ((frequency === 'weekly' ? 7 : 14) * 86400000))
  const occurrence = Math.max(1, elapsed)
  const next = repeatDate(anchor, frequency, occurrence)
  return next > today ? next : repeatDate(anchor, frequency, occurrence + 1)
}

export function nextScheduleDate(schedule: RepeatSchedule, frequency: RepeatFrequency, today: string) {
  const last = schedule.lastDay ?? schedule.day
  return nextRepeatDate(schedule.day, frequency, today > last ? today : last)
}
