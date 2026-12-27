import { lineTotal, orderDiscount, type Order } from '../data'
import { deliveryLost } from '../paymentPolicy'
import { validInvoice } from './client'

export const DEMO_PAYMENT_METHODS = [
  { id: 'qris', label: 'QRIS', description: 'E-wallet dan mobile banking' },
  { id: 'bca-va', label: 'Virtual Account BCA', description: 'Transfer melalui ATM atau mobile banking' },
  { id: 'mandiri-va', label: 'Virtual Account Mandiri', description: 'Transfer melalui ATM atau Livin’' },
] as const
export type DemoPaymentMethod = typeof DEMO_PAYMENT_METHODS[number]['id']
export type DemoPaymentOutcome = 'succeeded' | 'failed' | 'expired'

function assertDemoInvoice(order: Order) {
  if (order.cancelled || order.rejectedPrice || order.stage < 4 || order.stage >= 9 || order.pricing !== 'finalized'
    || !validInvoice(order.invoice) || !order.invoice.id.startsWith('demo-invoice-') || order.paymentSource === 'doku') {
    throw new Error('Simulasi hanya tersedia untuk tagihan final prototype yang aktif.')
  }
  if (order.invoice.total !== lineTotal(order.final ?? order.estimate) - orderDiscount(order)) throw new Error('Tagihan berubah. Buka kembali rincian pesanan.')
}

/** Local prototype only. Never calls DOKU or produces a merchant API snapshot. */
export function createDemoCheckout(order: Order, expectedTotal: number, method: DemoPaymentMethod, now = Date.now()): Order {
  assertDemoInvoice(order)
  if (!DEMO_PAYMENT_METHODS.some(item => item.id === method)) throw new Error('Pilih metode pembayaran.')
  if (order.invoice!.total !== expectedTotal) throw new Error('Tagihan berubah. Buka kembali rincian pesanan.')
  if (order.payment === 'paid') return order
  if (order.paymentSource === 'demo' && order.checkout?.invoiceId === order.invoice!.id
    && order.checkout.status === 'pending' && Date.parse(order.checkout.expiresAt) > now && order.demoPaymentMethod === method) return order
  return { ...order, payment: 'pending', paymentSource: 'demo', demoPaymentMethod: method,
    checkout: { id: `demo-checkout-${crypto.randomUUID()}`, invoiceId: order.invoice!.id, status: 'pending', expiresAt: new Date(now + 15 * 60000).toISOString() },
    deliveryEligibilityLost: deliveryLost(order, now) }
}

export function resolveDemoCheckout(order: Order, checkoutId: string, outcome: DemoPaymentOutcome, now = Date.now()): Order {
  assertDemoInvoice(order)
  if (!['succeeded', 'failed', 'expired'].includes(outcome)) throw new Error('Hasil simulasi tidak valid.')
  const checkout = order.checkout
  const method = DEMO_PAYMENT_METHODS.find(item => item.id === order.demoPaymentMethod)
  if (order.paymentSource !== 'demo' || !checkout?.id.startsWith('demo-checkout-') || checkout.id !== checkoutId
    || checkout.invoiceId !== order.invoice!.id || !Number.isFinite(Date.parse(checkout.expiresAt)) || !method) throw new Error('Sesi pembayaran berubah. Buka kembali pembayaran.')
  if (order.payment === 'paid') return order
  if (checkout.status !== 'pending') throw new Error('Sesi sudah berakhir. Buat pembayaran baru.')
  const status = Date.parse(checkout.expiresAt) <= now ? 'expired' : outcome
  const next: Order = { ...order, payment: status === 'succeeded' ? 'paid' : 'unpaid',
    checkout: { ...checkout, status, ...(status === 'expired' ? { expiresAt: new Date(Math.min(now, Date.parse(checkout.expiresAt))).toISOString() } : {}) },
    paidAt: status === 'succeeded' ? new Date(now).toISOString() : undefined,
    paidVia: status === 'succeeded' ? { method: `${method.label} (prototype)`, at: new Date(now).toISOString(), amount: order.invoice!.total,
      receiptNo: `DEMO-DOKU-${checkout.id.slice(-12).toUpperCase()}` } : undefined }
  return { ...next, deliveryEligibilityLost: deliveryLost(next, now) }
}
