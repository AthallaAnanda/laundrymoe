import test from 'node:test'
import { memoryStorage } from './browser-storage.mjs'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { build } from 'vite'

const storage = new Map()
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: memoryStorage() })
const events = new Map()
globalThis.localStorage = memoryStorage(storage)
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true })
globalThis.window = { addEventListener: (name, listener) => { events.set(name, [...(events.get(name) ?? []), listener]) } }
let instance = 0
async function load(entry) {
  const result = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry, formats: ['es'] } } })
  const output = Array.isArray(result) ? result[0] : result
  return import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64') + '#' + instance++)
}
const [prototype, workflow, billing, board] = await Promise.all(['scripts/fixtures/customer-runtime.ts', 'src/workflow.ts', 'src/orderBilling.ts', 'src/workspace/boardMoves.ts'].map(load))
const state = () => JSON.parse(storage.get('lm-prototype-v2'))
const order = id => state().orders.find(order => order.id === id)
const context = (role, staffId, branchId = 'sby1') => prototype.setStaffContext({ role, staffId:staffId??({owner:'nadia',system:'satria'}[role]), branchId })
function reset() { prototype.setStaffContext(); prototype.resetPrototype(); prototype.auth.loginDemo() }
function booking(id = 'regression-order') {
  const slot = state().slots.find(slot => slot.branchId === 'sby1' && slot.day === prototype.dateKey(1) && slot.start === 16)
  return { id, code: `LM-${id}`, branchId: 'sby1', createdAt: 'demo', customerName: 'Rina', serviceIds: ['cks', 'shoe'], bags: 2, stage: 0, pricing: 'estimated', payment: 'unpaid', addressId: 'home', addressSnapshot: { id: 'home', label: 'Rumah', line: 'Alamat jemput', note: '', contact: '' }, returnAddressId: 'office', returnAddressSnapshot: { id: 'office', label: 'Kantor', line: 'Alamat antar', note: '', contact: '' }, pickupSlot: `${prototype.dayLabel(slot.day)}, ${slot.label}`, returnMethod: 'delivery', estimate: [{ label: 'Cuci Kering Setrika', qty: 5, unit: 'kg', price: 10000 }, { label: 'Deep Clean Sepatu', qty: 1, unit: 'pasang', price: 35000 }, { label: 'Biaya antar', qty: 1, unit: '', price: 5000 }], promo: { code: 'HEMAT10', amount: 10000 }, eta: '' }
}
function batchFor(o, id = 'batch-pickup') {
  return { id, branchId: o.branchId, slotId: state().slots.find(slot => `${prototype.dayLabel(slot.day)}, ${slot.label}` === (o.stage >= 6 ? o.delivery.slot : o.pickupSlot) && slot.branchId === o.branchId).id, courier: 'andi', vehicle: 'Motor', orderIds: [o.id], locked: false, departed: false }
}
function finishProduction(id) {
  context('operator', 'bima')
  for (const serviceId of order(id).serviceIds) {
    while (order(id).jobs.find(job => job.serviceId === serviceId).status !== 'packed') {
      const status = { queued: 'working', working: 'qc', qc: 'packed', rework: 'working' }[order(id).jobs.find(job => job.serviceId === serviceId).status]
      prototype.moveProductionJob(id, serviceId, status, status === 'packed' ? { qcPassed: true, packageCount: 2, storageLocation: 'A-01' } : {})
    }
  }
}

test('Kanban offers only production transitions the actor can complete', () => {
  const has = (...permissions) => permission => permissions.includes(permission)
  assert.deepEqual(board.productionMoves({status:'queued'}, has('production.start')), ['working'])
  assert.deepEqual(board.productionMoves({status:'working'}, has('production.start')), [])
  assert.deepEqual(board.productionMoves({status:'working'}, has('production.complete')), ['qc'])
  const qc = {status:'qc', reworks:0}
  assert.deepEqual(board.productionMoves(qc, has('packing.confirm')), [])
  assert.deepEqual(board.productionMoves(qc, has('qc.inspect', 'packing.confirm', 'qc.rework')), ['packed', 'rework'])
  assert.deepEqual(board.productionMoves({...qc,qc:{passed:true}}, has('packing.confirm')), ['packed'])
  const repeated = {...qc,reworks:1,qc:{passed:false}}
  assert.deepEqual(board.productionMoves(repeated, has('qc.inspect', 'packing.confirm', 'qc.rework')), [])
  assert.deepEqual(board.productionMoves(repeated, has('qc.approve_rework', 'qc.rework')), ['rework'])
  assert.deepEqual(board.productionMoves({status:'packed'}, () => true), [])
})

test('Kanban does not bypass physical receipt, payment or branch permissions', () => {
  const all = () => true
  const inspection = {stage:3,pricing:'estimated',custody:{holder:'branch'}}
  assert.deepEqual(board.orderMoves(inspection, all), ['care'])
  assert.deepEqual(board.orderMoves({...inspection,stage:2}, all), [])
  assert.deepEqual(board.orderMoves({...inspection,bagDiscrepancy:{status:'open'}}, all), [])
  assert.deepEqual(board.orderMoves(inspection, permission => permission === 'inspection.read'), [])
  const ready = {stage:6,pricing:'finalized',payment:'paid',returnMethod:'delivery',custody:{holder:'branch'}}
  assert.deepEqual(board.orderMoves(ready, all), ['delivery'])
  assert.deepEqual(board.orderMoves({...ready,payment:'unpaid'}, all), [])
  assert.deepEqual(board.orderMoves({...ready,returnMethod:'branch'}, all), ['done'])
  assert.deepEqual(board.orderMoves({...ready,stage:8}, all), [])
})

test('new booking crosses roles, follows batches and QC, pays discounted invoice, delivers, and refunds with evidence', () => {
  reset()
  const fresh = booking()
  prototype.createOrder(fresh)
  context('admin', 'checker')
  const pickup = batchFor(order(fresh.id))
  prototype.saveBatch(pickup)
  assert.equal(state().audit[0].actor, 'Sari Wulandari')
  prototype.lockBatch(pickup.id)
  context('courier', 'andi')
  prototype.departBatch(pickup.id)
  prototype.startCourierVisit(fresh.id)
  prototype.completeCourierPickup(fresh.id, { bags: 2, recipient: 'Rina', proof: 'pickup-demo.jpg' })
  assert.deepEqual(state().batches[0].completedOrderIds, [fresh.id])
  context('operator', 'bima')
  prototype.receiveAtBranch(fresh.id, 2)
  prototype.updateOrder(billing.finalizeInspection(order(fresh.id), fresh.estimate, 'Baik', 'inspection-demo.jpg'), 'Bima Putra')
  assert.equal(order(fresh.id).invoice.total, 80000)
  assert.equal(order(fresh.id).payment, 'unpaid')
  const invoice = order(fresh.id).invoice
  assert.throws(() => prototype.updateOrder({ ...order(fresh.id), stage: 6, jobs: [] }, 'Bima Putra'), /QC/)
  finishProduction(fresh.id)
  prototype.setStaffContext()
  const pending = prototype.startPrototypePayment(fresh.id, invoice.total, 'qris')
  prototype.resolvePrototypePayment(fresh.id, pending.checkout.id, 'succeeded')
  assert.equal(order(fresh.id).payment, 'paid')
  assert.equal(prototype.orderTotal({ ...order(fresh.id), final: [] }), invoice.total)
  assert.throws(() => prototype.updateOrder({ ...order(fresh.id), stage: 7, delivery: { slot: fresh.pickupSlot, status: 'scheduled' } }), /Pengantaran/)
  context('admin', 'dina')
  prototype.scheduleBranchDelivery(fresh.id, state().slots.find(slot => `${prototype.dayLabel(slot.day)}, ${slot.label}` === fresh.pickupSlot && slot.branchId === 'sby1').id)
  const delivery = batchFor(order(fresh.id), 'batch-delivery')
  prototype.saveBatch(delivery)
  prototype.lockBatch(delivery.id)
  prototype.releaseForDelivery(fresh.id, 2)
  context('courier', 'andi')
  prototype.departBatch(delivery.id)
  assert.equal(workflow.visitAddress(order(fresh.id), []).line, 'Alamat antar')
  prototype.startCourierVisit(fresh.id)
  assert.throws(() => prototype.completeCourierDelivery(fresh.id, { bags: 2, recipient: 'Rina', proof: '' }), /bukti/)
  prototype.completeCourierDelivery(fresh.id, { bags: 2, recipient: 'Rina', proof: 'delivery.jpg' })
  prototype.setStaffContext()
  prototype.updateOrder({ ...order(fresh.id), claim: { type: 'Barang rusak', note: 'Kancing lepas', status: 'submitted' } })
  context('admin', 'dina')
  prototype.updateOrder({ ...order(fresh.id), claim: { ...order(fresh.id).claim, status: 'reviewing', decision: 'Bukti diperiksa' } }, 'Dina Safitri')
  prototype.updateOrder({ ...order(fresh.id), claim: { ...order(fresh.id).claim, status: 'reviewing', escalation: true, refund: 20000, decision: 'Usulan kompensasi' } }, 'Dina Safitri')
  assert.throws(() => prototype.updateOrder({ ...order(fresh.id), claim: { ...order(fresh.id).claim, status: 'approved' } }, 'Dina Safitri'), /claims.decide/)
  context('owner')
  prototype.updateOrder({ ...order(fresh.id), claim: { ...order(fresh.id).claim, status: 'approved', decision: 'Refund disahkan' } }, 'Nadia Rahma')
  assert.throws(() => prototype.updateOrder({ ...order(fresh.id), claim: { ...order(fresh.id).claim, status: 'refunded' } }, 'Nadia Rahma'), /bukti/)
  prototype.updateOrder({ ...order(fresh.id), claim: { ...order(fresh.id).claim, status: 'refunded', refundProof: 'REFUND-DEMO.txt' } }, 'Nadia Rahma')
  assert.equal(order(fresh.id).claim.refund, 20000)
  assert.deepEqual(order(fresh.id).invoice, invoice)
  assert.ok(JSON.parse(storage.get('lm-customer-v3:demo-rina')).notifs.some(notif => notif.orderId === fresh.id))
})

test('scope, courier identity, slot, capacity, duplicate visits, and order in route are consistent', () => {
  reset()
  const fresh = booking('route-one'), second = booking('route-two')
  prototype.createOrder(fresh); prototype.createOrder(second)
  context('admin', 'dina')
  const batch = { ...batchFor(fresh), orderIds: [second.id, fresh.id] }
  assert.throws(() => prototype.saveBatch({ ...batch, orderIds: [] }), /unik/)
  assert.throws(() => prototype.saveBatch({ ...batch, courier: 'bima' }), /visits.execute/)
  assert.throws(() => prototype.saveBatch({ ...batch, branchId: 'sby2' }), /cabang/)
  assert.throws(() => prototype.saveBatch({ ...batch, orderIds: [fresh.id, fresh.id] }), /unik/)
  const anotherSlot = state().slots.find(slot => slot.branchId === 'sby1' && slot.day === prototype.dateKey(1) && slot.start === 10)
  assert.throws(() => prototype.saveBatch({ ...batch, slotId: anotherSlot.id }), /Jadwal/)
  prototype.saveBatch(batch)
  prototype.change('Fixture', 'sby1', 'Reduce capacity', '', { slots: state().slots.map(slot => slot.id === batch.slotId ? { ...slot, maxUnits: 1 } : slot) })
  assert.throws(() => prototype.lockBatch(batch.id), /kapasitas/)
  prototype.change('Fixture', 'sby1', 'Restore capacity', '', { slots: state().slots.map(slot => slot.id === batch.slotId ? { ...slot, maxUnits: 12 } : slot) })
  prototype.lockBatch(batch.id)
  assert.deepEqual(workflow.courierVisits(state(), 'sby1', 'andi').map(order => order.id), [second.id, fresh.id])
  assert.deepEqual(workflow.courierVisits(state(), 'sby2', 'andi'), [])
  assert.deepEqual(workflow.courierVisits(state(), 'sby1', 'other'), [])
  context('courier', 'other')
  assert.throws(() => prototype.departBatch(batch.id), /visits.execute|pengguna lain/)
  context('admin', 'dina')
  prototype.saveAccessUser({...prototype.getAccessState().users.find(user=>user.id==='andi'),active:false})
  context('courier', 'andi')
  assert.throws(() => prototype.departBatch(batch.id), /visits.execute/)
  context('operator', 'bima', 'sby2')
  const western=state().orders.find(item=>item.branchId==='sby2')
  assert.throws(() => prototype.updateOrder({ ...western, note: 'cross branch' }, 'Bima Putra'), /orders.update/)
  assert.equal(state().orders.filter(record => workflow.inBranch('sby2', record)).every(record => record.branchId === 'sby2'), true)
  assert.equal(state().orders.filter(record => workflow.inBranch('all', record)).length, state().orders.length)
  assert.equal(workflow.visitAddress(fresh, []).line, 'Alamat jemput')
})

test('bag differences block inspection until Admin records a decision; QC supports rework without payment', () => {
  reset()
  let current = state().orders.find(order => order.id === 'demo0191')
  context('operator', 'bima')
  prototype.receiveAtBranch(current.id, current.bags)
  current = order(current.id)
  prototype.updateOrder({ ...current, bagDiscrepancy: { expected: current.bags, actual: 3, reason: 'Tambahan kantong', reporter: 'Bima Putra', status: 'open' } }, 'Bima Putra')
  current = order(current.id)
  assert.throws(() => billing.finalizeInspection(current, current.estimate, 'Baik', 'demo.jpg'), /selisih/)
  assert.throws(() => prototype.updateOrder({ ...current, bags: 3, bagDiscrepancy: { ...current.bagDiscrepancy, status: 'resolved', decision: 'Diterima' } }, 'Bima Putra'), /selisih/)
  context('admin', 'checker')
  prototype.updateOrder({ ...current, bags: 3, bagDiscrepancy: { ...current.bagDiscrepancy, status: 'resolved', decision: 'Cocok dengan pelanggan' } }, 'Dina Safitri')
  context('operator', 'bima')
  current = order(current.id)
  prototype.updateOrder(billing.finalizeInspection(current, current.estimate, 'Baik', 'demo.jpg'), 'Bima Putra')
  current = order(current.id)
  for (const status of ['working', 'qc', 'rework', 'working', 'qc']) {
    current = order(current.id)
    for (const job of current.jobs) prototype.moveProductionJob(current.id, job.serviceId, status, status === 'rework' ? { reason: 'Noda masih terlihat' } : {})
  }
  finishProduction(current.id)
  assert.equal(order(current.id).stage, 6)
  assert.equal(order(current.id).payment, 'unpaid')
  assert.equal(order(current.id).bagDiscrepancy.status, 'resolved')
})

test('failed pickup closes its visit, can be rescheduled, and late successful payment requires branch handover', () => {
  reset()
  const fresh = booking('failure-route')
  prototype.createOrder(fresh)
  context('admin', 'dina')
  const batch = batchFor(fresh)
  prototype.saveBatch(batch); prototype.lockBatch(batch.id)
  context('courier', 'andi'); prototype.departBatch(batch.id)
  prototype.failCourierVisit(fresh.id, 'Tidak ada penyerah')
  assert.equal(workflow.courierVisits(state(), 'sby1', 'andi').length, 0)
  context('admin', 'dina')
  prototype.updateOrder({ ...order(fresh.id), stage: 0, pickupFailure: undefined }, 'Dina Safitri')
  prototype.saveBatch(batchFor(order(fresh.id), 'retry-batch'))
  prototype.setStaffContext()
  const late = state().orders.find(order => order.id === 'o4')
  assert.ok(late.readyAt)
  context('admin', 'dina')
  assert.throws(() => prototype.completeBranchHandover(late.id, { bags: late.packageCount, recipient: 'Rina', proof: 'branch.jpg' }), /Pembayaran|pembayaran/)
  prototype.setStaffContext()
  for (const outcome of ['failed', 'expired']) {
    const pending = prototype.startPrototypePayment(late.id, late.invoice.total, 'qris')
    prototype.resolvePrototypePayment(late.id, pending.checkout.id, outcome)
    assert.equal(order(late.id).payment, 'unpaid')
  }
  const pending = prototype.startPrototypePayment(late.id, late.invoice.total, 'qris')
  prototype.resolvePrototypePayment(late.id, pending.checkout.id, 'succeeded')
  assert.throws(() => prototype.updateOrder({ ...order(late.id), stage: 7, delivery: { slot: fresh.pickupSlot, status: 'scheduled' } }), /Pengantaran/)
  context('admin', 'dina')
  prototype.completeBranchHandover(late.id, { bags: order(late.id).packageCount, recipient: 'Rina', proof: 'branch.jpg' })
  assert.equal(order(late.id).stage, 9)
})

test('claim terminal states, decision authority, and refund amount cannot be bypassed', () => {
  const base = { ...booking(), stage: 9, payment: 'paid', paidVia: { amount: 80000 }, claim: { type: 'Rusak', note: 'Kancing', status: 'reviewing', escalation: true, decision: 'Ditinjau' } }
  for (const refund of [-1, NaN, 0.5, 80001]) assert.throws(() => workflow.validateClaim(base, { ...base, claim: { ...base.claim, status: 'approved', refund } }, 'owner'), /Nominal/)
  assert.throws(() => workflow.validateClaim(base, { ...base, claim: { ...base.claim, status: 'approved', refund: 10000 } }, 'admin'), /Owner/)
  for (const status of ['refunded', 'rejected']) assert.throws(() => workflow.validateClaim({ ...base, claim: { ...base.claim, status } }, { ...base, claim: { ...base.claim, status: 'reviewing' } }, 'owner'), /Transisi/)
  assert.throws(() => workflow.validateClaim(base, { ...base, claim: { ...base.claim, refund: 20000 } }, 'customer'), /Pelanggan/)
})

test('reload and storage events retain legacy records, invoice snapshots, staff audit, and notifications', async () => {
  reset()
  context('admin', 'checker')
  const current = state().orders.find(order => order.branchId === 'sby1')
  prototype.updateOrder({ ...current, note: 'Persisted' }, 'Dina Safitri')
  const snapshot = state()
  const reloaded = await load('scripts/fixtures/customer-runtime.ts')
  assert.equal(reloaded.orderTotal(state().orders.find(order => order.id === current.id)), prototype.orderTotal(current))
  assert.equal(state().audit[0].actor, 'Sari Wulandari')
  const updated = { ...snapshot, orders: snapshot.orders.map(order => order.id === current.id ? { ...order, note: 'Other tab' } : order) }
  storage.set('lm-prototype-v2', JSON.stringify(updated))
  for (const listener of events.get('storage') ?? []) listener({ key: 'lm-prototype-v2', newValue: JSON.stringify(updated) })
  reloaded.updateOrder({ ...updated.orders.find(order => order.id === current.id), eta: 'Updated after sync' })
  assert.equal(order(current.id).note, 'Other tab')
  const customer = JSON.parse(storage.get('lm-customer-v3:demo-rina'))
  const remote = { ...customer, notifs: [{ id: 'remote-notif', title: 'Other tab' }, ...customer.notifs] }
  storage.set('lm-customer-v3:demo-rina', JSON.stringify(remote))
  for (const listener of events.get('storage') ?? []) listener({ key: 'lm-customer-v3:demo-rina', newValue: JSON.stringify(remote) })
  context('admin','checker')
  prototype.updateOrder({ ...order(current.id), note: 'Notify again' }, 'Dina Safitri')
  assert.ok(JSON.parse(storage.get('lm-customer-v3:demo-rina')).notifs.some(notif => notif.id === 'remote-notif'))
})
