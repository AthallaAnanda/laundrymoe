import type { Address, Claim, Order } from './data'
import { distanceKm, fmtKm, type Branch } from './store'

export type SupportLink = 'orders' | 'inbox' | 'claims' | 'addresses' | 'branches' | 'faq' | 'terms' | 'install' | 'profile' | 'book'

export type ClaimFilter = 'all' | 'active' | 'done'

const ACTIVE_CLAIM: Claim['status'][] = ['submitted', 'need_info', 'reviewing', 'approved']
const DONE_CLAIM: Claim['status'][] = ['rejected', 'refunded']

export function claimBucket(status: Claim['status']): 'active' | 'done' {
  return (DONE_CLAIM as Claim['status'][]).includes(status) ? 'done' : 'active'
}

export function filterClaims(orders: Order[], filter: ClaimFilter): Order[] {
  const claimed = orders.filter((order) => order.claim)
  if (filter === 'all') return claimed
  return claimed.filter((order) => (filter === 'done' ? DONE_CLAIM.includes(order.claim!.status) : ACTIVE_CLAIM.includes(order.claim!.status)))
}

export function claimAttention(orders: Order[]): number {
  return orders.filter((order) => order.claim?.status === 'need_info').length
}

/** Jam berjalan di Asia/Jakarta, karena jam operasional cabang memakai WIB. */
export function jakartaHour(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: 'numeric', hour12: false }).formatToParts(now)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 'NaN')
  return hour === 24 ? 0 : hour
}

export function branchOpenStatus(hours: string, now: Date = new Date()): { open: boolean; label: string } {
  const schedule = hours.match(/(\d{1,2})[.:](\d{2})\s*[–—-]\s*(\d{1,2})[.:](\d{2})/)
  if (!schedule) return { open: false, label: 'Lihat jam layanan' }
  const [, sh, sm, eh, em] = schedule
  if (+sh > 23 || +eh > 23 || +sm > 59 || +em > 59) return { open: false, label: 'Lihat jam layanan' }
  const start = +sh * 60 + +sm; const end = +eh * 60 + +em
  const minute = Number(new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', minute: 'numeric' }).format(now))
  const current = jakartaHour(now) * 60 + minute
  const overnight = end < start
  const open = overnight ? current >= start || current < end : current >= start && current < end
  const nextDay = !overnight && current >= end ? 'besok ' : ''
  return open
    ? { open, label: 'Buka sekarang' }
    : { open, label: `Tutup · buka ${nextDay}${sh.padStart(2, '0')}.${sm}` }
}

/** Jarak cabang ke pin alamat pengguna; null bila tidak ada pin berkoordinat. */
export function branchProximity(branch: Branch, addresses: Address[]): { text: string; covered: boolean | null } {
  const pins = addresses.filter((address) => typeof address.lat === 'number' && typeof address.lng === 'number')
  if (!pins.length) return { text: `Radius ${branch.radiusKm} km`, covered: null }
  const km = Math.min(...pins.map((address) => distanceKm(address.lat!, address.lng!, branch.lat, branch.lng)))
  if (km < 0.1) return { text: "di pin alamatmu", covered: true }
  if (km <= branch.radiusKm) return { text: `${fmtKm(km)} dari alamatmu`, covered: true }
  return { text: `${fmtKm(km)} · di luar jangkauan`, covered: false }
}

export function standaloneDisplay(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  return (window.navigator as unknown as { standalone?: boolean }).standalone === true
}
