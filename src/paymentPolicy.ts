import type { Order } from './data'

export const DEADLINE_HOURS = 24
const HOUR = 3600000
const timestamp = (value?: string) => value ? Date.parse(value) : NaN

export function readyHours(order: Order, now = Date.now()) {
  const ready = timestamp(order.readyAt)
  return Number.isFinite(ready) ? Math.max(0, (now - ready) / HOUR) : Math.max(0, order.readyHoursAgo ?? 0)
}

export function deliveryPaymentDeadline(order: Order, now = Date.now()): string | undefined {
  if (order.stage < 6) return undefined
  const explicit = timestamp(order.deliveryPaymentDeadline)
  if (Number.isFinite(explicit)) return new Date(explicit).toISOString()
  const ready = timestamp(order.readyAt)
  if (Number.isFinite(ready)) return new Date(ready + DEADLINE_HOURS * HOUR).toISOString()
  // Compatibility for older demo records without timestamps.
  if (order.readyHoursAgo != null) return new Date(now + (DEADLINE_HOURS - order.readyHoursAgo) * HOUR).toISOString()
  return undefined
}

export function deliveryLost(order: Order, now = Date.now()) {
  if (order.returnMethod === 'branch' && !order.deliveryEligibilityLost) return false
  const deadline = timestamp(deliveryPaymentDeadline(order, now))
  const paidAt = timestamp(order.paidAt)
  // A delayed, verified DOKU result can correct an expiry based on an on-time payment.
  if (order.payment === 'paid' && (order.paymentSource === 'doku' || order.paymentSource === 'demo') && Number.isFinite(paidAt) && Number.isFinite(deadline)) return paidAt > deadline
  if (order.deliveryEligibilityLost) return true
  if (order.returnMethod !== 'delivery' || order.stage < 6 || !Number.isFinite(deadline)) return false
  if (order.payment === 'paid') return false // Preserve historical receipts without inventing paidAt.
  return now >= deadline
}

export function canScheduleDelivery(order: Order, now = Date.now()) {
  return order.stage >= 6 && order.stage < 9 && order.pricing === 'finalized' && order.payment === 'paid'
    && order.returnMethod === 'delivery' && !order.cancelled && !order.rejectedPrice && !deliveryLost(order, now)
}

export function canDispatchDelivery(order: Order, now = Date.now()) {
  return canScheduleDelivery(order, now) && !!order.delivery && order.delivery.status !== 'failed' && [7, 8].includes(order.stage)
}
