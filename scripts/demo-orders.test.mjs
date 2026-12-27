import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'

async function load(entry) {
  const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry, formats: ['es'], fileName: 'demo-orders' } } })
  const output = Array.isArray(bundled) ? bundled[0] : bundled
  return import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))
}
const { createJourneyDemoOrders } = await load('packages/domain/src/demoOrders.ts')
const { migrateOrder } = await load('packages/domain/src/orderBilling.ts')
const now = Date.parse('2026-10-14T08:00:00+07:00')
const orders = createJourneyDemoOrders(now)

test('demo covers all ten journey stages with one order per condition and unique identities', () => {
  assert.deepEqual([...new Set(orders.filter(order => !order.cancelled).map(order => order.stage))], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.equal(orders.length, 20)
  assert.equal(new Set(orders.map(order => order.demoCondition)).size, orders.length)
  assert.equal(new Set(orders.map(order => order.id)).size, orders.length)
  assert.equal(new Set(orders.map(order => order.code)).size, orders.length)
  assert.ok(orders.every(order => order.customerId === 'demo-rina'))
  assert.deepEqual(orders.map(order => migrateOrder(order, now).stage), orders.map(order => order.stage))
})

test('invoice, production, payment and handover evidence match each stage', () => {
  for (const order of orders) {
    assert.equal(!!order.invoice, order.pricing === 'finalized')
    if (order.stage >= 6) assert.ok(order.jobs.every(job => job.status === 'packed'))
    if (order.payment === 'paid') {
      assert.equal(order.paidVia.amount, order.invoice.total)
      if (order.stage >= 6) assert.ok(Date.parse(order.paidAt) <= Date.parse(order.deliveryPaymentDeadline))
    }
    if (order.stage >= 7) assert.equal(order.payment, 'paid')
    if (order.stage === 9) assert.ok(order.handedOverAt && order.handoverProof)
  }
})

test('demo includes payable ready order, paid delivery, branch pickup and cancellation', () => {
  assert.ok(orders.some(order => order.stage === 6 && order.payment === 'unpaid' && Date.parse(order.deliveryPaymentDeadline) > now))
  assert.ok(orders.some(order => order.stage === 6 && order.payment === 'paid' && order.returnMethod === 'delivery' && !order.delivery))
  assert.ok(orders.some(order => order.stage === 6 && order.payment === 'paid' && order.returnMethod === 'branch' && order.pickupCode))
  assert.ok(orders.some(order => order.cancelled && order.stage === 0))
})
