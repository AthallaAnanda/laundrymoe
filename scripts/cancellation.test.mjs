import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { webcrypto } from 'node:crypto'
import { memoryStorage } from './browser-storage.mjs'

async function loadSource(entry, suffix = '') {
  const result = await build({ configFile:false,publicDir:false,logLevel:'silent',build:{ write:false,minify:false,lib:{ entry,formats:['es'],fileName:'cancellation' } } })
  const output = Array.isArray(result) ? result[0] : result
  return import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64') + suffix)
}
const { getCancellationEligibility: eligibility, slotPickupAt, resolvePickupAt } = await loadSource('packages/domain/src/cancellationPolicy.ts')
const slot = { branchId:'sby1',day:'2026-10-14',start:10,label:'10.00–12.00' }
const order = { id:'test',branchId:'sby1',pickupSlot:'Rab, 14 Okt, 10.00–12.00',stage:0,pricing:'estimated',payment:'unpaid' }
const boundary = Date.parse('2026-10-14T08:00:00+07:00')

test('two-hour cancellation includes the exact boundary and rejects one millisecond after it', () => {
  assert.equal(eligibility(order,[slot],[],boundary-1).allowed,true)
  assert.equal(eligibility(order,[slot],[],boundary).allowed,true)
  assert.equal(eligibility(order,[slot],[],boundary+1).allowed,false)
  assert.equal(eligibility(order,[slot],[],boundary).deadline,'2026-10-14T01:00:00.000Z')
})
test('pickup cutoff is based on slot start in WIB, including midnight/year rollover and afternoon slots', () => {
  assert.equal(slotPickupAt({ day:'2027-01-01',start:0 }),'2026-12-31T17:00:00.000Z')
  const midnight = { ...order,pickupAt:slotPickupAt({ day:'2027-01-01',start:0 }),pickupSlot:'Legacy midnight caption' }
  assert.equal(eligibility(midnight,[],[],Date.parse('2026-12-31T22:00:00+07:00')).allowed,true)
  assert.equal(eligibility(midnight,[],[],Date.parse('2026-12-31T22:00:00.001+07:00')).allowed,false)
  const afternoon = { ...slot,start:16,label:'16.00–18.00' }
  assert.equal(eligibility({ ...order,pickupSlot:'Rab, 14 Okt, 16.00–18.00' },[afternoon],[],Date.parse('2026-10-14T14:00:00+07:00')).allowed,true)
  assert.equal(slotPickupAt({ day:'2026-02-30',start:10 }),undefined)
  assert.equal(slotPickupAt({ day:'2026-10-14',start:24 }),undefined)
})
test('legacy captions use the correct branch slot, persisted timestamps cover retired slots and unknown schedules fail closed', () => {
  assert.equal(resolvePickupAt(order,[slot]),'2026-10-14T03:00:00.000Z')
  assert.equal(eligibility({ ...order,branchId:'sda1' },[slot],[],boundary).allowed,false)
  assert.equal(eligibility(order,[],[],boundary).allowed,false)
  assert.equal(eligibility({ ...order,pickupAt:'2026-10-14T10:00:00' },[],[],boundary).allowed,false)
  assert.equal(eligibility({ ...order,pickupAt:'2026-10-14T10:00:00+07:00' },[],[],boundary).allowed,true)
  assert.equal(resolvePickupAt({ ...order,pickupAt:'2030-01-01T00:00:00Z' },[slot]),'2026-10-14T03:00:00.000Z')
})
test('dispatch, custody, terminal orders and billing states prevent customer self-cancellation', () => {
  for (const patch of [{ stage:1 },{ stage:2 },{ cancelled:{ reason:'Batal' } },{ rejectedPrice:true },{ payment:'paid' },{ payment:'pending' },{ pricing:'finalized' },{ invoice:{} }]) assert.equal(eligibility({ ...order,...patch },[slot],[],boundary).allowed,false)
  assert.equal(eligibility(order,[slot],[{ orderIds:['test'],locked:true,departed:false }],boundary).allowed,false)
  assert.equal(eligibility(order,[slot],[{ orderIds:['test'],locked:false,departed:true }],boundary).allowed,false)
  assert.equal(eligibility(order,[slot],[{ orderIds:['test'],locked:false,departed:false }],boundary).allowed,true)
})

const storage = new Map()
Object.defineProperty(globalThis,'localStorage',{ configurable:true,value:memoryStorage(storage) })
Object.defineProperty(globalThis,'sessionStorage',{ configurable:true,value:memoryStorage() })
Object.defineProperty(globalThis,'navigator',{ configurable:true,value:{ onLine:true } })
Object.defineProperty(globalThis,'crypto',{ configurable:true,value:webcrypto })
const app = await loadSource('packages/fixtures/customer-runtime.ts')
const state = () => JSON.parse(storage.get('lm-prototype-v2'))
const saved = id => state().orders.find(order => order.id === id)
const originalNow = Date.now
function reset() { Date.now = originalNow; app.setStaffContext(undefined); app.resetPrototype(); app.auth.loginDemo() }
function create(id = 'cancel-test') {
  const day = app.dateKey(1)
  const order = { id,code:`LM-${id}`,branchId:'sby1',serviceIds:['cks','bed'],addressId:'home',bags:2,pickupSlot:`${app.dayLabel(day)}, 10.00–12.00`,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{ label:'Cuci Kering Setrika',qty:3,unit:'kg',price:10000 },{ label:'Bed Cover',qty:1,unit:'item',price:35000 }],eta:'Setelah inspeksi' }
  app.createOrder(order)
  return saved(id)
}
test('confirmed cancellation releases stop/load capacity and draft routes, records metadata/audit and notifies once across retries', () => {
  reset(); const slot = state().slots.find(slot => slot.branchId === 'sby1' && slot.day === app.dateKey(1) && slot.start === 10); const prior = app.slotUsage(slot); const order = create()
  assert.equal(app.slotUsage(slot).stops,prior.stops+1); assert.equal(app.slotUsage(slot).units,prior.units+3)
  app.setStaffContext({ role:'admin',branchId:'sby1',staffId:'dina' })
  app.saveBatch({ id:'cancel-draft',branchId:'sby1',slotId:slot.id,courier:'andi',vehicle:'Motor',orderIds:[order.id],locked:false,departed:false })
  const result = app.cancelCustomerOrder(order.id,'  Salah pilih jadwal  ')
  assert.equal(result.cancelled.reason,'Salah pilih jadwal'); assert.equal(result.cancelled.by,'customer')
  assert.ok(Number.isFinite(Date.parse(result.cancelled.at)))
  assert.equal(result.cancelled.pickupAt,order.pickupAt)
  assert.equal(Date.parse(result.cancelled.deadline),Date.parse(order.pickupAt)-2*3600000)
  assert.deepEqual(app.slotUsage(slot),prior); assert.equal(state().batches.length,1)
  assert.ok(state().batches[0].cancelled)
  assert.deepEqual(state().batches[0].completedOrderIds,[order.id])
  const before = storage.get('lm-prototype-v2'); const notices = JSON.parse(storage.get(app.customer.customerKey('demo-rina'))).notifs.filter(item => item.orderId === order.id)
  assert.equal(notices.length,1)
  assert.deepEqual(app.cancelCustomerOrder(order.id,'Lainnya'),result)
  assert.equal(storage.get('lm-prototype-v2'),before)
  app.updateOrder(result); assert.equal(storage.get('lm-prototype-v2'),before)
  assert.equal(state().audit.filter(item => item.action === 'Membatalkan pesanan' && item.target === order.code).length,1)
  assert.throws(() => app.updateOrder({ ...result,cancelled:undefined }),/tidak dapat diubah/)
  assert.throws(() => app.updateOrder({ ...result,note:'Change cancelled order' }),/tidak dapat diubah/)
  assert.throws(() => app.saveBatch({ id:'bad-dispatch',branchId:'sby1',slotId:slot.id,courier:'andi',vehicle:'Motor',orderIds:[order.id],locked:false,departed:false }),/kelayakan/)
})
test('mutation boundary rechecks current time and persisted schedule/stage, rejecting stale confirmation and forged future pickup', () => {
  reset(); const order = create('stale-cancel'); const cutoff = Date.parse(order.pickupAt)-2*3600000
  Date.now = () => cutoff+1
  try {
    assert.throws(() => app.cancelCustomerOrder(order.id,'Tidak ada di alamat'),/Batas pembatalan/)
    assert.throws(() => app.updateOrder({ ...order,pickupSlot:`${app.dayLabel(app.dateKey(2))}, 10.00–12.00`,pickupAt:'2030-01-01T00:00:00Z',cancelled:{ reason:'Bypass',at:'2030-01-01T00:00:00Z' } }),/Batas pembatalan/)
    assert.equal(saved(order.id).cancelled,undefined)
    Date.now = () => cutoff
    assert.throws(() => app.updateOrder({ ...order,estimate:[{ label:'Changed charge',qty:1,price:1,unit:'kg' }],cancelled:{ reason:'Alter billing while cancelling' } }),/Detail pesanan/)
    assert.throws(() => app.updateOrder({ ...order,stage:1,cancelled:{ reason:'Alter stage while cancelling' } }),/Detail pesanan/)
    const result = app.cancelCustomerOrder(order.id,'Tidak ada di alamat')
    assert.equal(result.cancelled.at,new Date(cutoff).toISOString())
  } finally { Date.now = originalNow }
})
test('new and rescheduled pickups derive timestamps from actual slot, ignoring client timestamp at creation and blocking later edits', () => {
  reset(); const order = create('reschedule-cancel')
  assert.ok(order.pickupAt.endsWith('03:00:00.000Z'))
  assert.throws(() => app.updateOrder({ ...order,pickupAt:'2030-01-01T00:00:00Z' }),/slot yang tersimpan/)
  const day = app.dateKey(2)
  app.updateOrder({ ...order,pickupSlot:`${app.dayLabel(day)}, 16.00–18.00`,pickupAt:'2030-01-01T00:00:00Z' })
  assert.equal(saved(order.id).pickupAt,slotPickupAt({ day,start:16 }))
  const second = { ...order,id:'snapshot-forged',code:'LM-SNAPSHOT',pickupAt:'2030-01-01T00:00:00Z' }
  app.createOrder(second); assert.equal(saved(second.id).pickupAt,order.pickupAt)
  assert.throws(() => app.createOrder({ ...second,id:'already-cancelled-new',cancelled:{ reason:'Bypass' } }),/Pesanan baru/)
})
test('other accounts cannot cancel or retry; empty/oversized reasons and offline mutation preserve original order', async () => {
  reset(); const order = create('owner-cancel')
  assert.throws(() => app.cancelCustomerOrder(order.id,'  '),/alasan/)
  assert.throws(() => app.cancelCustomerOrder(order.id,'a'.repeat(301)),/maksimal/)
  navigator.onLine = false
  assert.throws(() => app.cancelCustomerOrder(order.id,'Salah pilih jadwal'),/Koneksi/)
  navigator.onLine = true
  assert.equal(saved(order.id).cancelled,undefined)
  await app.auth.register({ name:'Sinta',phone:'081234560987',email:'',password:'Strong123',confirmation:'Strong123',agreed:true })
  assert.throws(() => app.cancelCustomerOrder(order.id,'Tidak ada di alamat'),/pemilik/)
  app.auth.loginDemo(); app.cancelCustomerOrder(order.id,'Salah pilih jadwal')
  app.auth.logout(); assert.throws(() => app.cancelCustomerOrder(order.id,'Retry'),/pemilik/)
})
test('locking a dispatch after opening confirmation rejects cancellation without releasing its route', () => {
  reset(); const order = create('locked-cancel'); const slot = state().slots.find(slot => slot.day === app.dateKey(1) && slot.branchId === 'sby1' && slot.start === 10)
  app.setStaffContext({ role:'admin',branchId:'sby1',staffId:'dina' })
  app.saveBatch({ id:'locked-route',branchId:'sby1',slotId:slot.id,courier:'andi',vehicle:'Motor',orderIds:[order.id],locked:false,departed:false })
  app.lockBatch('locked-route')
  assert.throws(() => app.cancelCustomerOrder(order.id,'Salah pilih jadwal'),/jadwal pelaksanaan kurir/)
  assert.equal(saved(order.id).cancelled,undefined); assert.equal(state().batches[0].orderIds[0],order.id)
})
test('cancellation keeps the remaining draft visits and survives a fresh application runtime', async () => {
  reset(); const first = create('cancel-one'); const second = create('keep-two')
  const slot = state().slots.find(slot => slot.day === app.dateKey(1) && slot.branchId === 'sby1' && slot.start === 10)
  app.setStaffContext({ role:'admin',branchId:'sby1',staffId:'dina' })
  app.saveBatch({ id:'mixed-draft',branchId:'sby1',slotId:slot.id,courier:'andi',vehicle:'Motor',orderIds:[first.id,second.id],locked:false,departed:false })
  const cancelled = app.cancelCustomerOrder(first.id,'Belum jadi laundry')
  assert.deepEqual(state().batches[0].orderIds,[first.id,second.id]); assert.deepEqual(state().batches[0].completedOrderIds,[first.id]); assert.equal(saved(second.id).cancelled,undefined)
  const reloaded = await loadSource('packages/fixtures/customer-runtime.ts','#cancellation-reload')
  assert.deepEqual(reloaded.cancelCustomerOrder(first.id,'Repeated after reload').cancelled,cancelled.cancelled)
  assert.deepEqual(state().batches[0].orderIds,[first.id,second.id])
  assert.deepEqual(state().batches[0].completedOrderIds,[first.id])
})
