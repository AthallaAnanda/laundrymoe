import test from 'node:test'
import { memoryStorage } from './browser-storage.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { webcrypto } from 'node:crypto'
import { build } from 'vite'
import { fixtureWriter } from '../packages/fixtures/domain-fixtures.mjs'

async function load(entry) {
  const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry, formats: ['es'], fileName: 'payment-test' } } })
  const output = Array.isArray(bundled) ? bundled[0] : bundled
  return import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))
}
const [billing, policy, api, receipt, demo] = await Promise.all(['packages/domain/src/orderBilling.ts', 'packages/domain/src/paymentPolicy.ts', 'packages/domain/src/payments/client.ts', 'packages/domain/src/payments/reconcile.ts', 'packages/domain/src/payments/demo.ts'].map(load))
const fixtures = JSON.parse(await readFile('docs/api/payment-fixtures.json', 'utf8'))
const contract = JSON.parse(await readFile('docs/api/payments.openapi.json', 'utf8'))
const time = Date.parse('2026-10-10T03:00:00.000Z')
const hour = 3600000
const order = { id: 'example-1', code: 'LM-EXAMPLE', branchId: 'sby1', stage: 3, pricing: 'estimated', payment: 'unpaid', serviceIds: ['cks'], addressId: 'home', bags: 1, returnMethod: 'delivery', pickupSlot: 'Jadwal demo', eta: '', estimate: fixtures.invoice.lines, promo: { code: 'HEMAT10', amount: 10000 } }
const finalized = billing.finalizeInspection(order, fixtures.invoice.lines, 'Kondisi baik', 'inspection.jpg', time)
const ready = { ...finalized, stage: 6, readyAt: new Date(time).toISOString(), deliveryPaymentDeadline: new Date(time + 24 * hour).toISOString() }
const apiOrder = { ...ready, invoice: fixtures.invoice }

test('finalization atomically issues an actual invoice and queues care without payment or consent', () => {
  assert.equal(finalized.stage, 5)
  assert.equal(finalized.pricing, 'finalized')
  assert.equal(finalized.payment, 'unpaid')
  assert.equal(finalized.invoice.total, 59000)
  assert.equal(finalized.invoice.issuedAt, new Date(time).toISOString())
  assert.deepEqual(finalized.jobs, [{ serviceId: 'cks', status: 'queued', reworks: 0 }])
  assert.throws(() => billing.finalizeInspection(finalized, finalized.final, 'Baik', 'proof.jpg'), /tidak dapat/)
  assert.throws(() => billing.finalizeInspection(order, [{ ...fixtures.invoice.lines[0], qty: -1 }], 'Baik', 'proof.jpg'), /Lengkapi/)
  assert.equal(policy.deliveryPaymentDeadline(finalized, time), undefined)
})

test('delivery expires exactly 24 hours after readiness, and pending checkout does not extend it', () => {
  assert.equal(policy.deliveryLost(ready, time + 24 * hour - 1), false)
  assert.equal(policy.deliveryLost(ready, time + 24 * hour), true)
  assert.equal(policy.deliveryLost({ ...ready, payment: 'pending' }, time + 24 * hour), true)
  assert.equal(policy.deliveryLost({ ...ready, returnMethod: 'branch' }, time + 48 * hour), false)
  assert.equal(policy.deliveryLost({ ...ready, returnMethod: 'branch', payment: 'paid', paymentSource: 'doku', paidAt: new Date(time + 30 * hour).toISOString() }, time + 48 * hour), false)
  assert.equal(policy.deliveryLost({ ...finalized, readyHoursAgo: 50 }, time), false)
  assert.equal(policy.canScheduleDelivery(ready, time), false)
  assert.equal(policy.canDispatchDelivery({ ...ready, stage: 7, delivery: { status: 'scheduled' } }, time), false)
})

test('on-time verified payment restores delivery despite a late webhook; late payment requires branch pickup', () => {
  const deadline = Date.parse(fixtures.ready.deliveryPaymentDeadline)
  const input = { ...apiOrder, readyAt: fixtures.ready.readyAt, deliveryPaymentDeadline: fixtures.ready.deliveryPaymentDeadline, deliveryEligibilityLost: true }
  const paidOnTime = receipt.reconcilePayment(input, fixtures.lateWebhook)
  assert.equal(paidOnTime.payment, 'paid')
  assert.equal(paidOnTime.deliveryEligibilityLost, false)
  assert.equal(policy.canScheduleDelivery(paidOnTime, deadline + hour), true)
  const paidLate = receipt.reconcilePayment(input, fixtures.latePayment)
  assert.equal(paidLate.payment, 'paid')
  assert.equal(policy.deliveryLost(paidLate, deadline + hour), true)
  assert.equal(policy.canScheduleDelivery(paidLate, deadline + hour), false)
  const exact = receipt.reconcilePayment(input, { ...fixtures.lateWebhook, paidAt: fixtures.ready.deliveryPaymentDeadline })
  assert.equal(policy.deliveryLost(exact, deadline + hour), false)
})

test('payment success is monotonic, matched to invoice, and rejects forged or mismatched snapshots', () => {
  const paid = receipt.reconcilePayment(apiOrder, fixtures.paid)
  assert.strictEqual(receipt.reconcilePayment(paid, fixtures.unpaid), paid)
  assert.equal(paid.paidVia.receiptNo, fixtures.paid.reference)
  assert.throws(() => receipt.reconcilePayment(apiOrder, { ...fixtures.paid, amount: 1 }), /Nominal/)
  assert.throws(() => receipt.reconcilePayment(apiOrder, { ...fixtures.paid, invoiceId: 'other' }), /tagihan pesanan/)
  assert.throws(() => receipt.reconcilePayment(apiOrder, { ...fixtures.paid, orderId: 'other' }), /tagihan pesanan/)
  assert.throws(() => receipt.reconcilePayment(apiOrder, { ...fixtures.paid, source: 'redirect' }), /tagihan pesanan/)
  assert.throws(() => receipt.reconcilePayment(apiOrder, { ...fixtures.paid, paidAt: '2099-01-01T00:00:00Z' }), /tagihan pesanan/)
})

test('migration preserves declined returns and old receipts while archiving unverified manual evidence', () => {
  const old = { ...order, stage: 4, pricing: 'awaiting_approval', final: fixtures.invoice.lines, approvalHoursAgo: 20 }
  const migrated = billing.migrateOrder(old, time)
  assert.equal(migrated.stage, 5)
  assert.equal(migrated.pricing, 'finalized')
  assert.ok(migrated.invoice)
  assert.equal(migrated.approvalHoursAgo, undefined)
  assert.deepEqual(billing.migrateOrder(migrated, time + hour), migrated)
  const rejected = billing.migrateOrder({ ...old, rejectedPrice: true, disposition: 'return_pending' }, time)
  assert.equal(rejected.stage, 4)
  assert.equal(rejected.rejectedPrice, true)
  const pending = billing.migrateOrder({ ...old, payment: 'pending_verification', paymentReference: 'OLD', paymentEvidence: 'payment.jpg', paymentRecordedBy: 'maker' }, time)
  assert.equal(pending.payment, 'unpaid')
  assert.equal(pending.legacyPayment.reference, 'OLD')
  assert.equal(pending.paymentRecordedBy, undefined)
  const paid = billing.migrateOrder({ ...old, payment: 'paid', outletProof: 'pending', paymentRecordedBy: 'maker', paymentEvidence: 'old-paid.jpg', paidVia: { method: 'Outlet', at: 'Old date', amount: 59000, receiptNo: 'OLD' } }, time)
  assert.equal(paid.paymentSource, 'legacy')
  assert.equal(paid.payment, 'paid')
  assert.equal(paid.legacyPayment.evidence, 'old-paid.jpg')
  assert.equal(paid.paidVia.method, 'Outlet')
  const oldReady = billing.migrateOrder({ ...old, stage: 6, readyHoursAgo: 20 }, time)
  assert.equal(oldReady.readyAt, new Date(time - 20 * hour).toISOString())
  assert.equal(policy.deliveryPaymentDeadline(oldReady, time + hour), new Date(time + 4 * hour).toISOString())
})

test('unconfigured payment client never calls a gateway or returns simulated success', async () => {
  let called = false
  const client = api.createPaymentsClient('', async () => { called = true; throw new Error('Unexpected request') })
  assert.equal(client.configured, false)
  await assert.rejects(client.getPayment(order.id), error => error.code === 'NOT_CONFIGURED')
  await assert.rejects(client.createCheckout(order.id, 'key'), error => error.code === 'NOT_CONFIGURED')
  assert.equal(called, false)
})

test('API client sends only identity and idempotency, resumes status, and handles failed/expired attempts', async () => {
  const calls = []
  const client = api.createPaymentsClient('/api/', async (url, options) => {
    calls.push({ url, options })
    const result = url.endsWith('/invoice') ? fixtures.invoice : url.endsWith('/checkout') ? fixtures.checkout : fixtures.pending
    return new Response(JSON.stringify(result))
  })
  assert.deepEqual(await client.getInvoice('example-1'), fixtures.invoice)
  assert.deepEqual(await client.getPayment('example-1'), fixtures.pending)
  await client.createCheckout('example-1', 'stable-key')
  await client.createCheckout('example-1', 'stable-key')
  assert.equal(calls[2].url, '/api/orders/example-1/checkout')
  assert.equal(calls[2].options.headers['Idempotency-Key'], 'stable-key')
  assert.equal(calls[3].options.headers['Idempotency-Key'], 'stable-key')
  assert.equal(calls[2].options.body, undefined)
  assert.equal(calls[2].options.credentials, 'include')
  for (const fixture of [fixtures.failed, fixtures.expired]) {
    const client = api.createPaymentsClient('/api', async () => new Response(JSON.stringify(fixture)))
    assert.deepEqual(await client.getPayment(order.id), fixture)
  }
})

test('API client refuses unsafe redirects, malformed success, network failures and state conflicts', async () => {
  for (const url of ['http://sandbox.doku.com/pay', 'https://doku.com.evil.test/pay', 'https://evil.test/pay', 'javascript:alert(1)', 'https://user:pass@sandbox.doku.com/pay']) {
    const client = api.createPaymentsClient('/api', async () => new Response(JSON.stringify({ ...fixtures.checkout, url })))
    await assert.rejects(client.createCheckout(order.id, 'key'), error => error.code === 'INVALID_RESPONSE')
  }
  const bad = api.createPaymentsClient('/api', async () => new Response(JSON.stringify({ ...fixtures.paid, amount: null })))
  await assert.rejects(bad.getPayment(order.id), error => error.code === 'INVALID_RESPONSE')
  const network = api.createPaymentsClient('/api', async () => { throw new Error('Offline') })
  await assert.rejects(network.getPayment(order.id), error => error.code === 'NETWORK_ERROR')
  const conflict = api.createPaymentsClient('/api', async () => new Response('', { status: 409 }))
  await assert.rejects(conflict.createCheckout(order.id, 'key'), error => error.code === 'HTTP_409')
})

test('OpenAPI and all fixtures agree with runtime contracts and document the full server boundary', () => {
  assert.equal(contract.openapi, '3.1.0')
  assert.ok(api.validInvoice(fixtures.invoice))
  assert.ok(api.validCheckout(fixtures.checkout))
  assert.equal(api.validInvoice({ ...fixtures.invoice, lines: [null] }), false)
  for (const [name, fixture] of Object.entries(fixtures)) {
    if (!['invoice', 'checkout'].includes(name)) assert.equal(api.validPaymentSnapshot(fixture), true, name)
  }
  assert.equal(Object.keys(contract.paths).length, 6)
  for (const path of ['/orders/{orderId}/checkout', '/orders/{orderId}/finalize-inspection', '/orders/{orderId}/ready']) assert.ok(contract.paths[path].post.parameters.some(item => item.name === 'Idempotency-Key' && item.required))
  assert.deepEqual(contract.paths['/payments/doku/notifications'].post.security, [])
})

const storage = new Map()
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: memoryStorage() })
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memoryStorage(storage) })
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: true } })
Object.defineProperty(globalThis, 'crypto', { configurable: true, value: webcrypto })
const fixture = fixtureWriter(storage)
const prototype = await load('packages/fixtures/customer-runtime.ts')
const state = () => JSON.parse(storage.get('lm-prototype-v2'))
const savedOrder = () => state().orders.find(item => item.id === 'demo0191')

test('prototype checkout uses the discounted final invoice and resumes the same active session', () => {
  const pending = demo.createDemoCheckout(finalized, finalized.invoice.total, 'qris', time)
  assert.equal(pending.payment, 'pending')
  assert.equal(pending.paymentSource, 'demo')
  assert.equal(pending.invoice.total, 59000)
  assert.equal(pending.invoice.discount, 10000)
  assert.equal(pending.checkout.invoiceId, finalized.invoice.id)
  assert.equal(Date.parse(pending.checkout.expiresAt), time + 15 * 60000)
  assert.equal(pending.checkout.url, undefined)
  assert.equal(api.validCheckout(pending.checkout), false)
  assert.equal(demo.createDemoCheckout(pending, finalized.invoice.total, 'qris', time + 1000), pending)
  assert.equal(finalized.payment, 'unpaid')
  const switched = demo.createDemoCheckout(pending, finalized.invoice.total, 'bca-va', time + 1000)
  assert.notEqual(switched.checkout.id, pending.checkout.id)
  assert.equal(switched.demoPaymentMethod, 'bca-va')
  assert.throws(() => demo.resolveDemoCheckout(switched, pending.checkout.id, 'succeeded', time + 2000), /Sesi pembayaran berubah/)
})

test('prototype rejects unfinalized, real, cancelled, stale-total and malformed invoices', () => {
  for (const invalid of [order, { ...finalized, cancelled: { reason: 'Batal' } }, { ...finalized, rejectedPrice: true },
    { ...finalized, invoice: fixtures.invoice }, { ...finalized, paymentSource: 'doku' },
    { ...finalized, invoice: { ...finalized.invoice, total: 1 } }, { ...finalized, final: [] }]) {
    assert.throws(() => demo.createDemoCheckout(invalid, finalized.invoice.total, 'qris', time), /Simulasi|Tagihan berubah/)
  }
  assert.throws(() => demo.createDemoCheckout(finalized, finalized.invoice.total + 1, 'qris', time), /Tagihan berubah/)
  assert.throws(() => demo.createDemoCheckout(finalized, finalized.invoice.total, 'unknown', time), /Pilih metode/)
})

test('prototype payment succeeds once with an exact-amount receipt for each method', () => {
  for (const method of demo.DEMO_PAYMENT_METHODS) {
    const pending = demo.createDemoCheckout(finalized, finalized.invoice.total, method.id, time)
    const paid = demo.resolveDemoCheckout(pending, pending.checkout.id, 'succeeded', time + 1000)
    assert.equal(paid.payment, 'paid')
    assert.equal(paid.paymentSource, 'demo')
    assert.equal(paid.checkout.status, 'succeeded')
    assert.equal(paid.paidVia.amount, finalized.invoice.total)
    assert.equal(paid.paidVia.method, `${method.label} (prototype)`)
    assert.match(paid.paidVia.receiptNo, /^DEMO-DOKU-/)
    assert.equal(paid.paidAt, new Date(time + 1000).toISOString())
    assert.equal(demo.resolveDemoCheckout(paid, paid.checkout.id, 'succeeded', time + 2000), paid)
    assert.equal(demo.resolveDemoCheckout(paid, paid.checkout.id, 'failed', time + 2000), paid)
    assert.equal(demo.createDemoCheckout(paid, finalized.invoice.total, method.id, time + 2000), paid)
  }
})

test('prototype failure and expiry leave invoices unpaid and permit a new attempt', () => {
  for (const outcome of ['failed', 'expired']) {
    const pending = demo.createDemoCheckout(finalized, finalized.invoice.total, 'qris', time)
    const failed = demo.resolveDemoCheckout(pending, pending.checkout.id, outcome, time + 1000)
    assert.equal(failed.payment, 'unpaid')
    assert.equal(failed.checkout.status, outcome)
    assert.equal(failed.paidAt, undefined)
    assert.equal(failed.paidVia, undefined)
    assert.throws(() => demo.resolveDemoCheckout(failed, failed.checkout.id, 'succeeded', time + 2000), /Sesi sudah berakhir/)
    const retried = demo.createDemoCheckout(failed, finalized.invoice.total, 'bca-va', time + 2000)
    assert.notEqual(retried.checkout.id, failed.checkout.id)
    assert.equal(demo.resolveDemoCheckout(retried, retried.checkout.id, 'succeeded', time + 3000).payment, 'paid')
  }
  const pending = demo.createDemoCheckout(finalized, finalized.invoice.total, 'qris', time)
  const expired = demo.resolveDemoCheckout(pending, pending.checkout.id, 'succeeded', time + 15 * 60000)
  assert.equal(expired.payment, 'unpaid')
  assert.equal(expired.checkout.status, 'expired')
  assert.throws(() => demo.resolveDemoCheckout({ ...pending, checkout: { ...pending.checkout, expiresAt: 'invalid' } }, pending.checkout.id, 'succeeded', time), /Sesi pembayaran berubah/)
})

test('prototype payment unlocks delivery only when paid before its deadline', () => {
  const before = time + 24 * hour - 1000
  const pending = demo.createDemoCheckout(ready, ready.invoice.total, 'qris', before)
  assert.equal(policy.canScheduleDelivery(pending, before), false)
  const paidOnTime = demo.resolveDemoCheckout(pending, pending.checkout.id, 'succeeded', before)
  assert.equal(policy.canScheduleDelivery(paidOnTime, time + 25 * hour), true)
  const latePending = demo.createDemoCheckout(ready, ready.invoice.total, 'qris', time + 25 * hour)
  const paidLate = demo.resolveDemoCheckout(latePending, latePending.checkout.id, 'succeeded', time + 25 * hour + 1000)
  assert.equal(paidLate.payment, 'paid')
  assert.equal(policy.canScheduleDelivery(paidLate, time + 25 * hour + 1000), false)
  assert.equal(paidLate.deliveryEligibilityLost, true)
})

test('prototype store persists checkout, receipt and audit, without duplicate success notifications', () => {
  prototype.resetPrototype(); prototype.auth.loginDemo()
  const initial = state().orders.find(item => item.id === 'o1')
  assert.equal(initial.invoice.total, 95000)
  assert.deepEqual(initial.invoice.lines.map(line => Math.round(line.qty * line.price)), [90000, 5000])
  const pending = prototype.startPrototypePayment(initial.id, initial.invoice.total, 'bca-va')
  assert.equal(state().orders.find(item => item.id === initial.id).checkout.id, pending.checkout.id)
  assert.equal(state().audit[0].actor, 'DOKU prototype')
  const paid = prototype.resolvePrototypePayment(initial.id, pending.checkout.id, 'succeeded')
  assert.equal(state().orders.find(item => item.id === initial.id).payment, 'paid')
  assert.deepEqual(state().orders.find(item => item.id === initial.id).paidVia, paid.paidVia)
  assert.equal(state().audit[0].action, 'Simulasi pembayaran berhasil')
  const count = JSON.parse(storage.get('lm-customer-v3:demo-rina')).notifs.length
  const auditCount = state().audit.length
  prototype.resolvePrototypePayment(initial.id, pending.checkout.id, 'succeeded')
  assert.equal(JSON.parse(storage.get('lm-customer-v3:demo-rina')).notifs.length, count)
  assert.equal(state().audit.length, auditCount)
  assert.throws(() => prototype.updateOrder({ ...paid, demoPaymentMethod: 'qris' }), /API pembayaran/)
})

test('real production updates permit unpaid care, retain readiness, and prevent manual paid or unpaid delivery transitions', () => {
  prototype.resetPrototype(); prototype.auth.loginDemo()
  let current = savedOrder()
  prototype.setStaffContext({ role: 'operator', branchId: 'sby1', staffId: 'bima' })
  prototype.receiveAtBranch(current.id, current.bags)
  current = savedOrder()
  prototype.updateOrder(billing.finalizeInspection(current, current.estimate, 'Baik', 'inspection.jpg'), 'Operator')
  current = savedOrder()
  assert.equal(current.stage, 5)
  assert.equal(current.payment, 'unpaid')
  assert.throws(() => prototype.updateOrder({ ...current, payment: 'paid' }), /API pembayaran/)
  assert.throws(() => prototype.updateOrder({ ...current, invoice: { ...current.invoice, total: 1 } }), /Invoice final/)
  assert.throws(() => prototype.updateOrder({ ...current, stage: 6, jobs: current.jobs.map(job => ({ ...job, status: 'packed' })) }, 'Operator'), /QC/)
  for (const job of current.jobs) {
    prototype.moveProductionJob(current.id, job.serviceId, 'working')
    prototype.moveProductionJob(current.id, job.serviceId, 'qc')
    prototype.moveProductionJob(current.id, job.serviceId, 'packed', { qcPassed: true, packageCount: 2, storageLocation: 'A-01' })
  }
  current = savedOrder()
  assert.ok(current.readyAt)
  assert.equal(Date.parse(current.deliveryPaymentDeadline) - Date.parse(current.readyAt), 24 * hour)
  const originalReady = current.readyAt
  assert.throws(() => prototype.updateOrder({ ...current, note: 'Catatan biasa', readyAt: '2099-01-01T00:00:00Z' }, 'Operator'), /batas pembayaran/)
  prototype.updateOrder({ ...current, note: 'Catatan biasa' }, 'Operator')
  current = savedOrder()
  assert.equal(current.readyAt, originalReady)
  assert.throws(() => prototype.updateOrder({ ...current, stage: 7, delivery: { slot: 'Besok', status: 'scheduled' } }), /Pengantaran/)
  assert.throws(() => prototype.updateOrder({ ...current, stage: 8 }), /Transisi tahap/)
  assert.throws(() => prototype.updateOrder({ ...current, stage: 9, handoverProof: 'handover.jpg' }), /penyerahan|Penyerahan/)
})

test('dispatch locking and departure recheck the persisted payment rather than trusting a batch', () => {
  prototype.resetPrototype(); prototype.auth.loginDemo()
  const unpaid = state().orders.find(item => item.id === 'o4')
  const slot = state().slots.find(slot => slot.branchId === 'sby1' && slot.day === prototype.dateKey(1) && slot.start === 16)
  const batch = { id: 'test-batch', branchId: 'sby1', orderIds: [unpaid.id], locked: false, departed: false, courier: 'andi', vehicle: 'Motor', slotId: slot.id }
  fixture({ batches: [batch] })
  prototype.setStaffContext({ role: 'admin', branchId: 'sby1', staffId: 'dina' })
  assert.throws(() => prototype.lockBatch(batch.id), /kelayakan/)
  fixture({ batches: [{ ...batch, locked: true }] })
  prototype.setStaffContext({ role: 'courier', branchId: 'sby1', staffId: 'andi' })
  assert.throws(() => prototype.departBatch(batch.id), /kelayakan/)
})
