import { lineTotal, orderDiscount, type Order, type PriceLine } from './data'
import { DEADLINE_HOURS } from './paymentPolicy'

/** Local demo invoice only. Production invoices and totals are issued by the server. */
export function issueDemoInvoice(order: Order, lines: PriceLine[], issuedAt: string) {
  const subtotal = lineTotal(lines)
  const discount = orderDiscount({ ...order, final: lines })
  const version = order.priceVersion ?? 1
  return { id: `demo-invoice-${order.id}-${version}`, number: `INV-${order.code}-${version}`, issuedAt, currency: 'IDR' as const, lines, subtotal, discount, total: subtotal - discount }
}

export function finalizeInspection(order: Order, lines: PriceLine[], condition: string, evidence: string, now = Date.now()): Order {
  if (order.cancelled || order.rejectedPrice || ![3, 4].includes(order.stage) || order.pricing !== 'estimated') throw new Error('Pesanan tidak dapat difinalisasi pada tahap ini.')
  if (order.bagDiscrepancy?.status === 'open') throw new Error('Selesaikan selisih kantong melalui Admin sebelum inspeksi.')
  if (!condition.trim() || !evidence || !lines.length || lines.some(line => !Number.isFinite(line.qty) || line.qty <= 0 || !Number.isFinite(line.price) || line.price < 0)) throw new Error('Lengkapi kuantitas, kondisi, dan bukti inspeksi.')
  const next: Order = { ...order, stage: 5, pricing: 'finalized', final: lines, priceVersion: (order.priceVersion ?? 1) + 1,
    note: [order.note, `Inspeksi: ${condition.trim()}`].filter(Boolean).join('\n'), proofName: evidence,
    jobs: order.serviceIds.map(serviceId => ({ serviceId, status: 'queued', reworks: 0 })), eta: 'Estimasi 2 hari sejak pencucian dimulai' }
  return { ...next, invoice: issueDemoInvoice(next, lines, new Date(now).toISOString()) }
}

/** Migrate browser demo state without treating old manual evidence as a DOKU receipt. */
export function migrateOrder(input: Order, now = Date.now()): Order {
  const order = { ...input }
  const pricing = String(input.pricing)
  const payment = String(input.payment)
  if (pricing === 'approved' || pricing === 'awaiting_approval' && !!input.final) order.pricing = 'finalized'
  else if (pricing !== 'finalized') order.pricing = 'estimated'
  if (!order.rejectedPrice && !order.cancelled && order.stage === 4 && order.demoSequence == null) order.stage = order.pricing === 'finalized' ? 5 : 3
  if (payment === 'pending_verification' || input.outletProof || input.paymentRecordedBy || input.paymentEvidence) {
    order.legacyPayment = input.legacyPayment ?? { status: payment, reference: input.paymentReference, evidence: input.paymentEvidence ?? input.proofName, recordedBy: input.paymentRecordedBy }
  }
  if (payment !== 'paid' && (payment === 'pending_verification' || input.outletProof || input.paymentRecordedBy)) {
    order.payment = 'unpaid'
    order.checkout = undefined
  }
  if (order.payment === 'paid' && !order.paymentSource) order.paymentSource = 'legacy'
  if (!order.readyAt && order.stage >= 6 && order.readyHoursAgo != null) order.readyAt = new Date(now - order.readyHoursAgo * 3600000).toISOString()
  if (order.readyAt && !order.deliveryPaymentDeadline) order.deliveryPaymentDeadline = new Date(Date.parse(order.readyAt) + DEADLINE_HOURS * 3600000).toISOString()
  if (order.pricing === 'finalized') {
    order.final ??= order.estimate
    order.invoice ??= issueDemoInvoice(order, order.final, new Date(now).toISOString())
    order.jobs ??= order.serviceIds.map(serviceId => ({ serviceId, status: order.stage >= 6 ? 'packed' : 'queued', reworks: 0 }))
  }
  if (order.disposition === 'returned' && /harga ditolak/i.test(order.cancelled?.reason ?? '')) order.rejectedPrice = true
  // Keep source evidence in the archive; remove obsolete active approval/payment fields.
  delete order.outletProof
  delete order.paymentRecordedBy
  delete order.paymentEvidence
  delete (order as Order & { approvalHoursAgo?: number }).approvalHoursAgo
  return order
}
