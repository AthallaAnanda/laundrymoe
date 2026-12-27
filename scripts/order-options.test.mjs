import test from 'node:test'
import { memoryStorage } from './browser-storage.mjs'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { build } from 'vite'

async function loadSource(file) {
  const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry: file, formats: ['es'], fileName: 'options-source' } } })
  const output = Array.isArray(bundled) ? bundled[0] : bundled
  return import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))
}
const { resolvePromo, repeatDate, nextRepeatDate, nextScheduleDate } = await loadSource('packages/domain/src/orderOptions.ts')
const { lineTotal, orderDiscount } = await loadSource('packages/domain/src/data.ts')

test('coupon codes normalize case and whitespace and enforce minimum spend', () => {
  assert.equal(resolvePromo(' hemat10 ', 50000, false).amount, 10000)
  assert.match(resolvePromo('HEMAT10', 49999, false).error, /Minimum/)
  assert.match(resolvePromo('INVALID', 90000, false).error, /tidak ditemukan/)
})
test('first order and unknown weight eligibility prevent an unsupported discount', () => {
  assert.match(resolvePromo('HALOMOE', 100000, false).error, /pesanan pertama/)
  assert.equal(resolvePromo('HALOMOE', 100000, true).amount, 25000)
  assert.equal(resolvePromo('CUCI20', 100000, false).amount, 15000)
  assert.equal(resolvePromo('CUCI20', 100000, false, true).amount, 0)
})
test('discount never makes a reduced final invoice negative', () => {
  const order = { promo: { code: 'HEMAT10', amount: 10000 }, estimate: [{ qty: 1, price: 50000 }], final: [{ qty: 1, price: 7000 }] }
  assert.equal(orderDiscount(order), 7000)
  assert.equal(lineTotal(order.final) - orderDiscount(order), 0)
})
test('weekly and fortnightly schedules cross year boundaries correctly', () => {
  assert.equal(repeatDate('2026-12-28', 'weekly'), '2027-01-04')
  assert.equal(repeatDate('2026-12-28', 'biweekly'), '2027-01-11')
})
test('monthly schedules clamp February without drifting from the original day', () => {
  assert.equal(repeatDate('2026-01-31', 'monthly'), '2026-02-28')
  assert.equal(repeatDate('2026-01-31', 'monthly', 2), '2026-03-31')
  assert.equal(repeatDate('2028-01-31', 'monthly'), '2028-02-29')
  assert.equal(nextRepeatDate('2026-01-31', 'monthly', '2026-03-31'), '2026-04-30')
  assert.equal(nextRepeatDate('2026-01-05', 'weekly', '2026-02-01'), '2026-02-02')
  assert.equal(nextScheduleDate({ day: '2026-01-31', start: 10, lastDay: '2026-02-28' }, 'monthly', '2026-02-15'), '2026-03-31')
})

// Exercise the real confirmation boundary with local browser storage in memory.
const storage = new Map()
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: memoryStorage() })
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memoryStorage(storage) })
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: true } })
Object.defineProperty(globalThis, 'crypto', { configurable: true, value: webcrypto })
const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry: 'packages/fixtures/customer-runtime.ts', formats: ['es'], fileName: 'options' } } })
const output = Array.isArray(bundled) ? bundled[0] : bundled
const prototype = await import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))

test('confirmation rejects a changed coupon and persists valid discount and repeat settings', () => {
  prototype.auth.loginDemo()
  const day = prototype.dateKey(1)
  const order = { id: 'options-valid', code: 'LM-OPTIONS', branchId: 'sby1', serviceIds: ['cks'], addressId: 'home', bags: 1, pickupSlot: `${prototype.dayLabel(day)}, 10.00–12.00`, returnMethod: 'delivery', stage: 0, pricing: 'estimated', payment: 'unpaid', estimate: [{ label: 'Cuci Kering Setrika', qty: 5, price: 10000, unit: 'kg' }, { label: 'Jemput & antar', qty: 1, price: 5000, unit: '' }], promo: { code: 'HEMAT10', amount: 10000 }, repeat: 'biweekly', repeatSchedule: { day, start: 10 } }
  assert.throws(() => prototype.createOrder({ ...order, id: 'options-invalid', promo: { code: 'HEMAT10', amount: 15000 } }), /Promo berubah/)
  assert.throws(() => prototype.createOrder({ ...order, id: 'options-first-only', promo: { code: 'HALOMOE', amount: 16500 } }), /pesanan pertama/)
  prototype.createOrder(order)
  let saved = JSON.parse(storage.get('lm-prototype-v2')).orders.find(item => item.id === order.id)
  assert.equal(saved.promo.amount, 10000)
  assert.equal(prototype.orderTotal(saved), 45000)
  assert.deepEqual(saved.repeatSchedule, { day, start: 10 })
  prototype.createOrder({ ...saved, id: 'options-child', code: 'LM-OPTIONS-CHILD', repeatParentId: saved.id, promo: undefined })
  assert.equal(JSON.parse(storage.get('lm-prototype-v2')).orders.find(item => item.id === order.id).repeatPaused, true)
  assert.throws(() => prototype.createOrder({ ...saved, id: 'options-duplicate', repeatParentId: saved.id, promo: undefined }), /sudah dijeda|sudah dibuat/)
  prototype.updateOrder({ ...saved, repeatPaused: true })
  saved = JSON.parse(storage.get('lm-prototype-v2')).orders.find(item => item.id === order.id)
  assert.equal(saved.repeatPaused, true)
  prototype.updateOrder({ ...saved, repeat: undefined, repeatSchedule: undefined, repeatPaused: undefined })
  saved = JSON.parse(storage.get('lm-prototype-v2')).orders.find(item => item.id === order.id)
  assert.equal(saved.repeat, undefined)
})
