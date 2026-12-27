import type { Order } from '../data'
import { deliveryLost } from '../paymentPolicy'
import type { PaymentSnapshot } from './contracts'
import { validPaymentSnapshot } from './client'

/** Accept only a snapshot fetched from the merchant API, never from redirect query parameters. */
export function reconcilePayment(order: Order, snapshot: PaymentSnapshot): Order {
  if (!validPaymentSnapshot(snapshot) || snapshot.orderId !== order.id || snapshot.invoiceId !== order.invoice?.id || order.pricing !== 'finalized') throw new Error('Status pembayaran tidak sesuai dengan tagihan pesanan. Muat ulang untuk memeriksanya.')
  if (order.payment === 'paid') return order // Success is monotonic; corrections need a separate audited API.
  if (snapshot.payment === 'paid' && snapshot.amount !== order.invoice.total) throw new Error('Nominal pembayaran tidak sesuai tagihan.')
  const next: Order = { ...order, payment: snapshot.payment, paymentSource: 'doku', checkout: snapshot.checkout,
    readyAt: snapshot.readyAt ?? order.readyAt, deliveryPaymentDeadline: snapshot.deliveryPaymentDeadline ?? order.deliveryPaymentDeadline,
    deliveryEligibilityLost: snapshot.deliveryEligibilityLost, paidAt: snapshot.payment === 'paid' ? snapshot.paidAt : undefined,
    paidVia: snapshot.payment === 'paid' ? { method: snapshot.method!, at: snapshot.paidAt!, amount: snapshot.amount!, receiptNo: snapshot.reference! } : undefined }
  return { ...next, deliveryEligibilityLost: deliveryLost(next, Date.parse(snapshot.serverTime)) }
}
