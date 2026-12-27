import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'

const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry: 'packages/domain/src/orderTracking.ts', formats: ['es'], fileName: 'phases' } } })
const output = Array.isArray(bundled) ? bundled[0] : bundled
const { getOrderTrackingState: tracking, getTrackingHistory: history, getTrackingJourney: journey } = await import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))
const order = { id: 'test', code: 'LM-TEST', serviceIds: ['cks'], addressId: 'home', pickupSlot: 'Sen, 12 Okt, 10.00 sampai 12.00', bags: 1, returnMethod: 'delivery', stage: 0, pricing: 'estimated', payment: 'unpaid', estimate: [{ label: 'Cuci Kering Setrika', qty: 3, unit: 'kg', price: 10000 }], eta: 'Rabu, 14 Oktober', readyHoursAgo: 0 }
const finalized = { ...order, pricing: 'finalized' }

test('every operational stage maps to one of the five presentation phases', () => {
  const expected = ['pickup', 'pickup', 'pickup', 'care', 'care', 'care', 'ready', 'delivery', 'delivery', 'complete']
  for (let stage = 0; stage <= 9; stage++) {
    assert.equal(tracking({ ...order, stage }).phase, expected[stage], `stage ${stage}`)
  }
})

test('maps appear only during active pickup and paid delivery, never before or after', () => {
  for (const stage of [0, 2, 3, 4, 5, 6, 7, 9]) assert.equal(tracking({ ...finalized, stage, payment: 'paid' }).mapLeg, undefined)
  assert.equal(tracking({ ...order, stage: 1 }).mapLeg, 'pickup')
  assert.equal(tracking({ ...finalized, stage: 8, payment: 'paid', delivery: { status: 'on_the_way' } }).mapLeg, 'delivery')
  assert.equal(tracking({ ...finalized, stage: 8, payment: 'unpaid' }).mapLeg, undefined)
  assert.equal(tracking({ ...finalized, stage: 8, payment: 'paid', returnMethod: 'branch' }).mapLeg, undefined)
})

test('inspection has no approval action and no premature payment', () => {
  const result = tracking({ ...order, stage: 3 })
  assert.equal(result.phase, 'care')
  assert.equal(result.state, 'inspecting')
  assert.equal(result.primary, undefined)
  assert.equal(result.payment, 'hidden')
})

test('care offers payment immediately after finalization and permits resuming a pending checkout', () => {
  assert.equal(tracking({ ...finalized, stage: 5 }).primary.action, 'pay')
  assert.equal(tracking({ ...finalized, stage: 5, payment: 'pending' }).payment, 'pending')
  assert.equal(tracking({ ...finalized, stage: 5, payment: 'pending' }).primary.action, 'pay')
  assert.equal(tracking({ ...finalized, stage: 5, payment: 'paid' }).payment, 'paid')
  assert.equal(tracking({ ...finalized, stage: 5, payment: 'paid' }).primary, undefined)
})

test('handover actions require verified payment and respect the effective return method', () => {
  assert.equal(tracking({ ...finalized, stage: 6 }).primary.action, 'pay')
  assert.equal(tracking({ ...finalized, stage: 6, payment: 'pending' }).primary.action, 'pay')
  assert.equal(tracking({ ...finalized, stage: 6, payment: 'paid' }).primary, undefined)
  assert.match(tracking({ ...finalized, stage: 6, payment: 'paid' }).description, /Cabang sedang mengatur/)
  assert.equal(tracking({ ...finalized, stage: 6, payment: 'paid', returnMethod: 'branch' }).primary.action, 'pickup')
  const expired = tracking({ ...finalized, stage: 6, payment: 'paid', deliveryEligibilityLost: true })
  assert.equal(expired.branchReturn, true)
  assert.equal(expired.primary.action, 'pickup')
  assert.equal(tracking({ ...finalized, stage: 7, payment: 'paid', delivery: { status: 'scheduled' } }).primary, undefined)
})

test('exceptions replace normal progress and never reveal an active trip map', () => {
  const cancelled = tracking({ ...finalized, stage: 8, payment: 'paid', cancelled: { reason: 'Ubah rencana' } })
  assert.equal(cancelled.state, 'cancelled')
  assert.equal(cancelled.mapLeg, undefined)
  assert.equal(cancelled.payment, 'hidden')
  assert.equal(cancelled.primary.action, 'reorder')
  assert.equal(tracking({ ...order, stage: 1, pickupFailure: 'Tidak ada penerima' }).primary.action, 'reschedule')
  const rejected = tracking({ ...finalized, stage: 5, rejectedPrice: true })
  assert.equal(rejected.state, 'return-pending')
  assert.equal(rejected.primary.action, 'help')
  assert.equal(rejected.payment, 'hidden')
  assert.equal(tracking({ ...finalized, stage: 5, rejectedPrice: true, disposition: 'returned', cancelled: { reason: 'Harga ditolak' } }).state, 'returned')
  const failed = tracking({ ...finalized, stage: 6, payment: 'paid', delivery: { status: 'failed', failReason: 'Penerima tidak tersedia' } })
  assert.equal(failed.state, 'delivery-failed')
  assert.equal(failed.mapLeg, undefined)
  assert.equal(failed.primary.action, 'help')
  assert.equal(tracking({ ...finalized, stage: 6, payment: 'pending', delivery: { status: 'failed' } }).primary.action, 'pay')
})

test('failed delivery cannot offer branch collection while packages are still held by the courier', () => {
  const failed = { ...finalized, stage: 6, payment: 'paid', deliveryEligibilityLost: true, delivery: { status: 'failed', failReason: 'Penerima tidak di tempat' }, custody: { holder: 'courier', at: new Date().toISOString(), by: 'Andi' } }
  const waiting = tracking(failed)
  assert.equal(waiting.primary.action, 'help')
  assert.match(waiting.description, /masih dibawa kurir/)
  assert.equal(waiting.mapLeg, undefined)
  const received = tracking({ ...failed, custody: { ...failed.custody, holder: 'branch' } })
  assert.equal(received.primary.action, 'pickup')
  assert.match(received.description, /sudah di cabang/)
})

test('history excludes future steps, missing finalization, and irrelevant delivery for branch collection', () => {
  assert.deepEqual(history({ ...order, stage: 2 }).map(item => item.stage), [0, 1, 2])
  assert.deepEqual(history({ ...finalized, stage: 5 }).map(item => item.stage), [0, 1, 2, 3, 5])
  assert.deepEqual(history({ ...finalized, stage: 9, returnMethod: 'branch' }).map(item => item.stage), [0, 1, 2, 3, 5, 6, 9])
  assert.equal(history({ ...order, stage: 0, cancelled: { reason: 'Batal' } }).length, 0)
  const completion = history({ ...finalized, stage: 9, handedOverAt: '2026-10-12T08:00:00.000Z' })
  assert.equal(completion.at(-1).at, '2026-10-12T08:00:00.000Z')
  assert.equal(completion.slice(0, -1).every(item => item.at === undefined), true)
  assert.equal(completion.some(item => item.current), false)
})

test('journey distinguishes future from completed steps, uses only recorded timestamps, and stops on exceptions', () => {
  const scheduled = journey({ ...order, createdAt: '12 Okt 2026' })
  assert.equal(scheduled[0].state, 'current')
  assert.equal(scheduled.slice(1).every(item => item.state === 'upcoming' && item.at === undefined), true)
  const inspecting = journey({ ...order, stage: 4 })
  assert.equal(inspecting.find(item => item.id === '4').state, 'upcoming')
  const readyAt = '2026-10-12T08:00:00.000Z'
  const branch = journey({ ...finalized, stage: 6, returnMethod: 'branch', readyAt, final: order.estimate })
  assert.equal(branch.some(item => ['7', '8'].includes(item.id)), false)
  assert.equal(branch.find(item => item.id === '6').at, readyAt)
  assert.equal(branch.at(-1).title, 'Diambil di cabang')
  assert.equal(journey({ ...order, stage: 1, pickupFailure: 'Tidak ada penerima' }).some(item => item.state === 'upcoming'), false)
  assert.equal(journey({ ...order, cancelled: { reason: 'Batal' } }).at(-1).title, 'Pesanan dibatalkan')
})
