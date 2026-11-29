import { addresses, lineTotal, PICKUP_FEE, services, TIMELINE, type Order } from './data'
import { issueDemoInvoice } from './orderBilling'
import { DEADLINE_HOURS } from './paymentPolicy'

export const JOURNEY_DEMO_VERSION = 2
const legacyDemoIds = new Set(['o1', 'o2', 'o3', 'o4', 'o5', 'demo0190', 'demo0191'])
export const isJourneyDemoOrder = (order: Order) => order.customerId === 'demo-rina' && (legacyDemoIds.has(order.id) || /^demo-journey-\d+$/.test(order.id))

/** One independent, interactive order per customer condition. */
export function createJourneyDemoOrders(now = Date.now()): Order[] {
  const iso = (hoursAgo: number) => new Date(now - hoursAgo * 3600000).toISOString()
  const date = (offset: number) => new Date(now + offset * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
  const day = (offset: number) => new Date(`${date(offset)}T12:00:00+07:00`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' })
  const make = (stage: number, sequence = stage + 1): Order => {
    const service = services[(sequence - 1) % services.length]
    const qty = service.unit === 'kg' ? 5 : 2
    const estimate = [
      { label: service.name, qty, unit: service.unit, price: service.price },
      { label: 'Biaya jemput-antar', qty: 1, unit: '', price: PICKUP_FEE },
    ]
    const finalized = stage >= 4
    const paid = stage >= 7
    const readyAt = stage >= 6 ? iso(stage === 9 ? 24 : 2) : undefined
    const order: Order = {
      id: ({ 1: 'demo0190', 3: 'demo0191', 6: 'o1', 9: 'o5', 10: 'o3', 14: 'o2', 17: 'o4' } as Record<number, string>)[sequence] ?? `demo-journey-${String(sequence).padStart(2, '0')}`,
      code: `LM-${date(0).replaceAll('-', '').slice(2)}-${String(300 + sequence).padStart(4, '0')}`,
      demoSequence: sequence, customerId: 'demo-rina', customerName: 'Rina Pratiwi', branchId: 'sby1',
      createdAt: iso(stage <= 1 ? 1 : 72), serviceIds: [service.id], addressId: 'home',
      addressSnapshot: { ...addresses[0], lat: -7.2808, lng: 112.7383 },
      pickupSlot: `${day(stage === 0 ? 1 : stage === 1 ? 0 : -3)}, 10.00-12.00`,
      pickupAt: `${date(stage === 0 ? 1 : stage === 1 ? 0 : -3)}T10:00:00+07:00`,
      bags: 2, returnMethod: 'delivery', stage, pricing: finalized ? 'finalized' : 'estimated',
      payment: paid ? 'paid' : 'unpaid', paymentSource: 'demo', estimate,
      final: finalized ? estimate.map(line => ({ ...line })) : undefined,
      priceVersion: finalized ? 2 : 1, assignedCourier: stage >= 1 ? 'andi' : undefined,
      handover: 'direct', pickupProof: stage >= 2 ? 'Bukti penjemputan · simulasi demo' : undefined,
      proofName: finalized ? 'Bukti pemeriksaan · simulasi demo' : undefined,
      jobs: [{ serviceId: service.id, status: stage >= 6 ? 'packed' : stage === 5 ? 'working' : 'queued', reworks: 0 }],
      readyAt, deliveryPaymentDeadline: readyAt ? new Date(Date.parse(readyAt) + DEADLINE_HOURS * 3600000).toISOString() : undefined,
      eta: stage === 9 ? `Diserahkan ${day(0)}` : stage >= 6 ? 'Seluruh cucian sudah siap' : `${day(2)}, 16.00 WIB (estimasi demo)`,
      note: `Data demo tahap ${sequence}: ${TIMELINE[stage]}.`,
    }
    if (finalized) order.invoice = issueDemoInvoice(order, order.final!, iso(48))
    if (paid) {
      order.paidAt = iso(stage === 9 ? 23 : 1)
      order.demoPaymentMethod = 'qris'
      order.paidVia = { method: 'QRIS (simulasi demo)', at: order.paidAt, amount: lineTotal(estimate), receiptNo: `DEMO-RCP-${sequence}` }
    }
    if (stage >= 7) order.delivery = { slot: `${day(stage === 7 ? 1 : 0)}, 16.00-18.00`, status: stage === 7 ? 'scheduled' : stage === 8 ? 'on_the_way' : 'delivered' }
    if (stage === 9) {
      order.handedOverAt = iso(0.5)
      order.handoverProof = 'Diterima Rina · bukti serah terima simulasi demo'
    }
    return order
  }
  const markPaid = (order: Order) => {
    order.payment = 'paid'
    order.paidAt = iso(1)
    order.demoPaymentMethod = 'qris'
    order.paidVia = { method: 'QRIS (simulasi demo)', at: order.paidAt, amount: order.invoice!.total, receiptNo: `DEMO-RCP-${order.id}` }
    return order
  }
  const markPending = (order: Order) => ({ ...order, payment: 'pending' as const, demoPaymentMethod: 'qris' as const,
    checkout: { id: `demo-checkout-${order.id}`, invoiceId: order.invoice!.id, status: 'pending' as const, expiresAt: new Date(now + 15 * 60000).toISOString() } })
  const readyDelivery = markPaid(make(6, 11))
  readyDelivery.note = 'Data demo: lunas dan menunggu cabang mengatur pengantaran.'
  const readyBranch: Order = { ...make(6, 12), payment: 'paid', paidAt: iso(1), demoPaymentMethod: 'qris', returnMethod: 'branch', pickupCode: 'MOE312', note: 'Data demo: lunas dan siap diambil di cabang.' }
  readyBranch.estimate[1].label = 'Biaya jemput'
  readyBranch.final![1].label = 'Biaya jemput'
  readyBranch.invoice = issueDemoInvoice(readyBranch, readyBranch.final!, iso(48))
  readyBranch.paidVia = { method: 'QRIS (simulasi demo)', at: readyBranch.paidAt!, amount: readyBranch.invoice.total, receiptNo: 'DEMO-RCP-12' }
  const cancelled: Order = { ...make(0, 13), cancelled: { reason: 'Jadwal berubah (simulasi demo)', at: iso(0.5), by: 'customer' }, note: 'Data demo: pesanan dibatalkan sebelum penjemputan.' }
  const expired: Order = { ...make(6, 17), readyAt: iso(26), deliveryPaymentDeadline: iso(2), deliveryEligibilityLost: true, note: 'Data demo: batas pembayaran lewat; lunasi lalu ambil di cabang.' }
  const branchUnpaid = make(6, 18)
  branchUnpaid.returnMethod = 'branch'
  branchUnpaid.estimate[1].label = 'Biaya jemput'
  branchUnpaid.final![1].label = 'Biaya jemput'
  branchUnpaid.invoice = issueDemoInvoice(branchUnpaid, branchUnpaid.final!, iso(48))
  const pickupFailed = { ...make(0, 19), pickupFailure: 'Penerima tidak berada di alamat jemput.' }
  const deliveryFailed: Order = { ...make(8, 20), delivery: { slot: `${day(0)}, 10.00-12.00`, status: 'failed', failReason: 'Penerima tidak berada di alamat tujuan.' } }
  const primaryConditions = ['pickup-scheduled', 'pickup-on-the-way', 'pickup-collected', 'inspection', 'invoice-issued', 'care-unpaid', 'ready-delivery-unpaid', 'delivery-scheduled', 'delivery-on-the-way', 'completed']
  const records = [
    ...TIMELINE.map((_, stage) => ({ ...make(stage), demoCondition: primaryConditions[stage] })),
    { ...readyDelivery, demoCondition: 'ready-awaiting-branch' },
    { ...readyBranch, demoCondition: 'ready-branch-paid' },
    { ...cancelled, demoCondition: 'cancelled' },
    { ...markPaid(make(5, 14)), demoCondition: 'care-paid' },
    { ...markPending(make(5, 15)), demoCondition: 'care-payment-pending' },
    { ...markPending(make(6, 16)), demoCondition: 'ready-payment-pending' },
    { ...expired, demoCondition: 'ready-payment-overdue' },
    { ...branchUnpaid, demoCondition: 'ready-branch-unpaid' },
    { ...pickupFailed, demoCondition: 'pickup-failed' },
    { ...deliveryFailed, demoCondition: 'delivery-failed' },
  ]
  return records.sort((a, b) => (a.cancelled ? 10 : a.stage) - (b.cancelled ? 10 : b.stage) || a.demoSequence! - b.demoSequence!).map((order, index) => ({ ...order, demoSequence: index + 1 }))
}
