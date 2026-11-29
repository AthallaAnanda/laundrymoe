import type { Order } from './data'

export const CANCELLATION_LEAD_HOURS = 2
type PickupSlot = { day: string; start: number; label: string; branchId: string }
type DispatchBatch = { orderIds: string[]; locked: boolean; departed: boolean; completedOrderIds?: string[] }
export type CancellationEligibility = { allowed: boolean; reason: string; pickupAt?: string; deadline?: string }

export function slotPickupAt(slot: Pick<PickupSlot, 'day' | 'start'>): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slot.day) || !Number.isInteger(slot.start) || slot.start < 0 || slot.start > 23) return undefined
  const timestamp = Date.parse(`${slot.day}T${String(slot.start).padStart(2, '0')}:00:00+07:00`)
  if (!Number.isFinite(timestamp)) return undefined
  const date = new Date(timestamp)
  if (date.toLocaleDateString('en-CA', { timeZone:'Asia/Jakarta' }) !== slot.day) return undefined
  return date.toISOString()
}

const normalizeSlotDash = (value?: string) => value?.replace(/\s*[–—]\s*/g, '-') ?? ''

/** Match the actual slot first; persisted timestamps also cover older slots no longer in the catalog. */
export function resolvePickupAt(order: Pick<Order, 'branchId' | 'pickupSlot' | 'pickupAt'>, slots: readonly PickupSlot[]): string | undefined {
  const slot = slots.find(slot => slot.branchId === order.branchId && normalizeSlotDash(`${new Date(`${slot.day}T12:00:00+07:00`).toLocaleDateString('id-ID', { weekday:'short', day:'numeric', month:'short', timeZone:'Asia/Jakarta' })}, ${slot.label}`) === normalizeSlotDash(order.pickupSlot))
  if (slot) return slotPickupAt(slot)
  // A timezone is mandatory: never interpret a human caption in the device's timezone.
  if (order.pickupAt && /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(order.pickupAt) && Number.isFinite(Date.parse(order.pickupAt))) return new Date(order.pickupAt).toISOString()
  return undefined
}

export function getCancellationEligibility(order: Order, slots: readonly PickupSlot[], batches: readonly DispatchBatch[] = [], now = Date.now()): CancellationEligibility {
  const pickupAt = resolvePickupAt(order, slots)
  const deadline = pickupAt ? new Date(Date.parse(pickupAt) - CANCELLATION_LEAD_HOURS * 3600000).toISOString() : undefined
  const result = (reason: string): CancellationEligibility => ({ allowed:false, reason, pickupAt, deadline })
  if (order.cancelled) return result('Pesanan sudah dibatalkan.')
  if (order.rejectedPrice || order.disposition) return result('Pesanan sedang dalam proses pengembalian. Hubungi cabang.')
  if (order.stage !== 0) return result('Penjemputan sudah berjalan. Pembatalan mandiri tidak tersedia.')
  if (batches.some(batch => batch.orderIds.includes(order.id) && !batch.completedOrderIds?.includes(order.id) && (batch.locked || batch.departed))) return result('Pesanan sudah masuk jadwal pelaksanaan kurir. Hubungi cabang untuk membahas pembatalan.')
  if (order.pricing !== 'estimated' || order.payment !== 'unpaid' || order.invoice || order.final || order.paidVia || order.checkout) return result('Pesanan sudah memiliki proses tagihan atau pembayaran. Hubungi cabang.')
  if (!deadline || !Number.isFinite(now)) return result('Jadwal penjemputan belum dapat dipastikan. Hubungi cabang.')
  if (now > Date.parse(deadline)) return result('Batas pembatalan sudah lewat. Pembatalan mandiri tersedia paling lambat 2 jam sebelum awal jadwal jemput.')
  return { allowed:true, reason:'', pickupAt, deadline }
}

export const cancellationTimeLabel = (value: string) => new Date(value).toLocaleString('id-ID', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', timeZone:'Asia/Jakarta' }) + ' WIB'
