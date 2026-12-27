import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { build } from 'vite'
import { memoryStorage } from './browser-storage.mjs'
import { fixtureWriter } from '../packages/fixtures/domain-fixtures.mjs'

const storage = new Map()
globalThis.localStorage = memoryStorage(storage)
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: memoryStorage() })
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: true } })
Object.defineProperty(globalThis, 'crypto', { configurable: true, value: webcrypto })
globalThis.window = { addEventListener() {} }
const fixture = fixtureWriter(storage)
let instance = 0
async function load(entry) {
  const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry, formats: ['es'] } } })
  const output = Array.isArray(bundled) ? bundled[0] : bundled
  return import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64') + '#' + instance++)
}
const app = await load('packages/fixtures/customer-runtime.ts')
const { statusOf } = await load('packages/domain/src/data.ts')
const state = () => JSON.parse(storage.get('lm-prototype-v2'))
const order = condition => state().orders.find(order => order.demoCondition === condition)
const slot = () => state().slots.find(slot => slot.branchId === 'sby1' && slot.day === app.dateKey(1) && slot.start === 16)
const admin = () => app.setStaffContext({ role: 'admin', branchId: 'sby1', staffId: 'dina' })
function reset() { app.setStaffContext(); app.resetPrototype(); app.auth.loginDemo() }

test('customer cannot schedule delivery; branch schedule persists and notifies the customer', () => {
  reset()
  const ready = order('ready-awaiting-branch')
  assert.equal(statusOf(ready).label, 'Siap')
  assert.equal(statusOf(ready).action, 'track')
  assert.match(statusOf(ready).hint, /Cabang sedang mengatur/)
  assert.throws(() => app.scheduleBranchDelivery(ready.id, slot().id), /scheduling.delivery/)
  assert.throws(() => app.updateOrder({ ...ready, stage: 7, delivery: { slot: 'Besok', status: 'scheduled' } }), /Pengantaran/)
  admin()
  app.scheduleBranchDelivery(ready.id, slot().id)
  const scheduled = state().orders.find(order => order.id === ready.id)
  assert.equal(scheduled.stage, 7)
  assert.equal(scheduled.delivery.status, 'scheduled')
  assert.equal(scheduled.delivery.slot, `${app.dayLabel(slot().day)}, ${slot().label}`)
  assert.equal(statusOf(scheduled).label, 'Diantar')
  assert.equal(state().audit[0].actor, 'Dina Safitri')
  const notifications = JSON.parse(storage.get('lm-customer-v3:demo-rina')).notifs.filter(notification => notification.orderId === ready.id)
  assert.equal(notifications.length, 1)
  assert.match(notifications[0].title, /Jadwal antar/)
  assert.match(notifications[0].body, /16.00/)
  app.scheduleBranchDelivery(ready.id, slot().id)
  assert.equal(JSON.parse(storage.get('lm-customer-v3:demo-rina')).notifs.filter(notification => notification.orderId === ready.id).length, 1)
})

test('branch scheduling rechecks readiness, payment, branch scope, closed slots and capacity', () => {
  reset(); admin()
  for (const condition of ['care-paid', 'ready-delivery-unpaid', 'ready-branch-paid', 'ready-payment-overdue']) {
    assert.throws(() => app.scheduleBranchDelivery(order(condition).id, slot().id), /Pengantaran/)
  }
  const ready = order('ready-awaiting-branch')
  app.setStaffContext({ role: 'operator', branchId: 'sby1', staffId: 'bima' })
  assert.throws(() => app.scheduleBranchDelivery(ready.id, slot().id), /scheduling.delivery/)
  fixture(current=>({...current,access:{...current.access,users:[...current.access.users,{id:'other-admin',name:'Admin Barat',active:true}],assignments:[...current.access.assignments,{id:'other-grant',userId:'other-admin',roleId:'builtin-admin',branchIds:['sby2'],active:true,createdAt:'',updatedAt:''}]}}))
  app.setStaffContext({ role: 'admin', branchId: 'sby2', staffId: 'other-admin' })
  assert.throws(() => app.scheduleBranchDelivery(ready.id, slot().id), /scheduling.delivery/)
  admin()
  const chosen = slot()
  app.change('Test', 'sby1', 'Close slot', chosen.id, { slots: state().slots.map(slot => slot.id === chosen.id ? { ...slot, closed: true } : slot) })
  assert.throws(() => app.scheduleBranchDelivery(ready.id, chosen.id), /kapasitas/)
  app.change('Test', 'sby1', 'Reduce capacity', chosen.id, { slots: state().slots.map(slot => slot.id === chosen.id ? { ...slot, closed: false, maxUnits: 1 } : slot) })
  assert.throws(() => app.scheduleBranchDelivery(ready.id, chosen.id), /kapasitas/)
  assert.equal(order('ready-awaiting-branch').stage, 6)
})

test('failed delivery is rescheduled by branch and can enter a new courier batch', () => {
  reset(); admin()
  const failed = order('delivery-failed')
  assert.equal(statusOf(failed).action, 'help')
  assert.throws(() => app.scheduleBranchDelivery(failed.id, slot().id), /Terima kembali/)
  app.acceptFailedDeliveryReturn(failed.id, failed.packageCount, 'Paket utuh diterima')
  app.scheduleBranchDelivery(failed.id, slot().id)
  app.saveBatch({ id: 'retry-delivery', branchId: 'sby1', slotId: slot().id, courier: 'andi', vehicle: 'Motor', orderIds: [failed.id], locked: false, departed: false })
  app.lockBatch('retry-delivery')
  assert.equal(state().batches[0].locked, true)
  const otherSlot = state().slots.find(slot => slot.branchId === 'sby1' && slot.day === app.dateKey(2) && slot.start === 16)
  assert.throws(() => app.scheduleBranchDelivery(failed.id, otherSlot.id), /rute aktif/)
})

test('demo migration replaces duplicate seed records, preserves customer-created orders and runs once', async () => {
  reset()
  const saved = state()
  const custom = { ...saved.orders[0], id: 'customer-created', code: 'LM-CUSTOMER', demoSequence: undefined, demoCondition: undefined }
  const oldDuplicate = { ...saved.orders[0], id: 'demo-journey-01', demoCondition: undefined }
  storage.set('lm-prototype-v2', JSON.stringify({ ...saved, journeyDemoVersion: 1, orders: [...saved.orders, oldDuplicate, custom] }))
  await load('packages/fixtures/customer-runtime.ts')
  const migrated = state()
  assert.equal(migrated.journeyDemoVersion, 2)
  const demo = migrated.orders.filter(order => order.demoCondition)
  assert.equal(demo.length, 20)
  assert.equal(new Set(demo.map(order => order.demoCondition)).size, 20)
  assert.deepEqual(migrated.orders.find(order => order.id === custom.id), JSON.parse(JSON.stringify(custom)))
  assert.equal(migrated.orders.some(order => order.id === oldDuplicate.id), false)
  await load('packages/fixtures/customer-runtime.ts')
  assert.deepEqual(state().orders, migrated.orders)
})

test('migration retains demo orders with audit activity instead of overwriting interactions', async () => {
  reset()
  const saved = state()
  const original = { ...saved.orders.find(order => order.id === 'o1'), note: 'Catatan pengguna yang harus tetap ada' }
  storage.set('lm-prototype-v2', JSON.stringify({ ...saved, journeyDemoVersion: 1, orders: saved.orders.map(order => order.id === original.id ? original : order), audit: [{ id: 'activity', actor: 'Pelanggan', branchId: 'sby1', target: original.code, action: 'Memperbarui pesanan', at: new Date().toISOString() }] }))
  await load('packages/fixtures/customer-runtime.ts')
  assert.deepEqual(state().orders.find(order => order.id === original.id), original)
  assert.equal(state().orders.filter(order => order.id === original.id).length, 1)
})
