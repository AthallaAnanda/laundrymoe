import { useSyncExternalStore } from "react"
import { customerId, getAccount, subscribeAuth, updateIdentity, type CustomerAccount } from "./auth"
import { addresses as seedAddresses, type Address } from "./data"

export type Branch = {
  id: string
  code: string
  name: string
  address: string
  hours: string
  phone: string
  lat: number
  lng: number
  radiusKm: number
  priority: number
  services: string[]
}

/** Seluruh lokasi dan kontak berikut adalah data demo, bukan informasi outlet resmi. */
export const branches: Branch[] = [
  { id: "sby1", code: "SB01", name: "LaundryMoe Surabaya Pusat", address: "Area Tegalsari, Surabaya · lokasi demo", hours: "08.00–20.00 WIB", phone: "", lat: -7.2808, lng: 112.7383, radiusKm: 5, priority: 1, services: ["Kiloan", "Satuan", "Sepatu", "Bed cover"] },
  { id: "sby2", code: "SB02", name: "LaundryMoe Surabaya Barat", address: "Area Dukuh Pakis, Surabaya · lokasi demo", hours: "08.00–20.00 WIB", phone: "", lat: -7.289, lng: 112.695, radiusKm: 5, priority: 2, services: ["Kiloan", "Satuan", "Sepatu", "Bed cover"] },
  { id: "sby3", code: "SB03", name: "LaundryMoe Surabaya Timur", address: "Area Mulyorejo, Surabaya · lokasi demo", hours: "08.00–20.00 WIB", phone: "", lat: -7.266, lng: 112.783, radiusKm: 5, priority: 3, services: ["Kiloan", "Satuan", "Sepatu", "Bed cover"] },
  { id: "sda1", code: "SD01", name: "LaundryMoe Sidoarjo", address: "Area Waru, Sidoarjo · lokasi demo", hours: "08.00–20.00 WIB", phone: "", lat: -7.351, lng: 112.729, radiusKm: 5, priority: 4, services: ["Kiloan", "Satuan", "Sepatu", "Bed cover"] },
]

export const distanceKm = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const R = 6371
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLng = ((bLng - aLng) * Math.PI) / 180
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

/** Pilih satu cabang: dalam radius, lalu prioritas area, lalu kode cabang. */
export function coverage(lat: number, lng: number) {
  const hits = branches
    .map((b) => ({ b, d: distanceKm(lat, lng, b.lat, b.lng) }))
    .filter((x) => x.d <= x.b.radiusKm)
    .sort((x, y) => x.b.priority - y.b.priority || x.b.code.localeCompare(y.b.code))
  return hits[0] ?? null
}

export const fmtKm = (d: number) => d.toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " km"

export type Notif = {
  id: string
  kind: "price" | "status" | "promo" | "payment" | "claim"
  title: string
  body: string
  time: string
  orderId?: string
  read: boolean
}

export type CustomerState = {
  addresses: Address[]
  notifs: Notif[]
  preferences?: { promoNotifications: boolean }
  profile: Pick<CustomerAccount, 'name' | 'phone' | 'email' | 'emailVerified' | 'avatar'>
}

const seedCoords: Record<string, [number, number]> = {
  home: [-7.2808, 112.7383],
  office: [-7.285, 112.742],
}

const rinaSeed: CustomerState = {
  addresses: seedAddresses.map((a) => ({
    ...a,
    lat: seedCoords[a.id]?.[0],
    lng: seedCoords[a.id]?.[1],
  })),
  notifs: [
    { id: "n0", kind: "payment", title: "Cucian perlu diambil di cabang", body: "Batas pembayaran 24 jam sejak seluruh cucian siap sudah lewat. Lunasi lalu ambil di cabang.", time: "2 j", orderId: "o4", read: false },
    { id: "n00", kind: "status", title: "Cucian sedang dirawat", body: "Pembayaran dapat dilakukan selama perawatan. Setelah cucian siap dan tagihan lunas, cabang mengatur pengantaran.", time: "4 j", orderId: "o1", read: false },
    { id: "n1", kind: "price", title: "Tagihanmu sudah tersedia", body: "Cek rincian harga final dan lunasi sebelum cucian diserahkan.", time: "10 mnt", orderId: "o1", read: false },
    { id: "n2", kind: "status", title: "Cucian sedang diproses", body: "Tagihan sudah lunas. Cabang sedang merawat cucianmu.", time: "1 j", orderId: "o2", read: false },
    
    { id: "n4", kind: "status", title: "Cucianmu sudah kembali", body: "Terima kasih! Ajukan klaim dalam 48 jam sejak serah terima jika ada kendala (aturan demo).", time: "30 mnt", orderId: "o3", read: true },
  ],
  profile: { name: "Rina Pratiwi", phone: "0812-3456-7890", email: "rina@email.com", emailVerified: false },
}

export const customerKey = (id: string) => `lm-customer-v3:${id}`
const guestSeed = (): CustomerState => ({ addresses: [], notifs: [], profile: { name: 'Tamu', phone: '', email: '', emailVerified: false } })
const memory = new Map<string, CustomerState>()
function readCustomer(id: string | null): CustomerState {
  const key = id ? customerKey(id) : 'lm-guest-data'
  let data = memory.get(key) ?? (id === 'demo-rina' ? rinaSeed : guestSeed())
  try {
    const saved = JSON.parse((id ? localStorage : sessionStorage).getItem(key) ?? 'null')
    if (saved?.profile && Array.isArray(saved.addresses) && Array.isArray(saved.notifs)) data = saved
  } catch { /* Memory fallback */ }
  const account = id && getAccount(id)
  if (account) data = { ...data, profile: { name: account.name, phone: account.phone, email: account.email, emailVerified: account.emailVerified, avatar: account.avatar } }
  return data
}
// The previous single-person store and draft belong exclusively to Rina.
try {
  const legacy = localStorage.getItem('lm-customer-v2')
  if (legacy && !localStorage.getItem(customerKey('demo-rina'))) {
    const saved = JSON.parse(legacy)
    if (saved?.profile && Array.isArray(saved.addresses) && Array.isArray(saved.notifs)) localStorage.setItem(customerKey('demo-rina'), legacy)
  }
  const draft = localStorage.getItem('lm-booking-draft')
  if (draft && !localStorage.getItem('lm-booking-draft:demo-rina')) localStorage.setItem('lm-booking-draft:demo-rina', draft)
  localStorage.removeItem('lm-customer-v2'); localStorage.removeItem('lm-booking-draft')
} catch { /* Preserve original data if migration cannot be saved */ }
let state = readCustomer(customerId())
const subs = new Set<() => void>()
const emit = () => subs.forEach(listener => listener())
subscribeAuth(() => { state = readCustomer(customerId()); emit() })
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key !== null && event.key !== customerKey(customerId() ?? '')) return
  state = readCustomer(customerId()); emit()
})
function writeCustomer(id: string | null, next: CustomerState) {
  const key = id ? customerKey(id) : 'lm-guest-data'
  memory.set(key, next)
  try { (id ? localStorage : sessionStorage).setItem(key, JSON.stringify(next)) } catch { /* Memory fallback */ }
  if (id === customerId()) { state = next; emit() }
}
export const setState = (fn: (state: CustomerState) => Partial<CustomerState>) => {
  const id = customerId()
  const current = readCustomer(id)
  const patch = fn(current)
  if (patch.profile && id) updateIdentity(patch.profile)
  const next = { ...current, ...patch }
  const account = id && getAccount(id)
  if (account) next.profile = { name: account.name, phone: account.phone, email: account.email, emailVerified: account.emailVerified, avatar: account.avatar }
  writeCustomer(id, next)
}
export function useStore<T>(select: (state: CustomerState) => T): T {
  return useSyncExternalStore(listener => { subs.add(listener); return () => { subs.delete(listener) } }, () => select(state))
}
export function pushNotif(notification: Omit<Notif, 'id' | 'read' | 'time'>, ownerId: string | null = customerId()) {
  if (!ownerId) return
  const current = readCustomer(ownerId)
  if (notification.kind === 'promo' && current.preferences?.promoNotifications === false) return
  writeCustomer(ownerId, { ...current, notifs: [{ ...notification, id: crypto.randomUUID(), read: false, time: 'Baru' }, ...current.notifs] })
}
export function customerAddresses(id?: string) { return readCustomer(id ?? null).addresses }
export function getGuestAddresses() { return readCustomer(null).addresses }
export function adoptGuestAddresses(addresses: Address[]) {
  if (!customerId()) return
  setState(state => ({ addresses: [...state.addresses, ...addresses.filter(address => !state.addresses.some(existing => existing.id === address.id))] }))
}
export function setLiveBranches(next: Branch[]) {
  if (!next.length) return
  branches.splice(0, branches.length, ...next)
  emit()
}
export function hydrateLiveCustomerStore(
  id: string | null,
  patch: { addresses?: Address[]; notifs?: Notif[]; profile?: CustomerState['profile'] },
) {
  const current = readCustomer(id)
  const next: CustomerState = {
    ...current,
    ...(patch.addresses !== undefined ? { addresses: patch.addresses } : {}),
    ...(patch.notifs !== undefined ? { notifs: patch.notifs } : {}),
    ...(patch.profile !== undefined ? { profile: patch.profile } : {}),
  }
  const key = id ? customerKey(id) : 'lm-guest-data'
  memory.set(key, next)
  if (id === customerId()) {
    state = next
    emit()
  }
}
export function resetCustomerData() {
  memory.clear()
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
    keys.forEach(key => { if (key?.startsWith('lm-customer-v3:') || key?.startsWith('lm-booking-draft:') || key === 'lm-customer-v2' || key === 'lm-booking-draft') localStorage.removeItem(key) })
    sessionStorage.removeItem('lm-guest-data'); sessionStorage.removeItem('lm-booking-draft:guest')
  } catch { /* Memory fallback */ }
  state = readCustomer(customerId()); emit()
}
export { vouchers, discountOf, type Voucher } from './orderOptions'
