import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'

const storage = new Map()
const handlers = new Map()
globalThis.window = { addEventListener: (name, listener) => handlers.set(name, listener) }
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key),
}

const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry: 'packages/domain/src/courierTracking.ts', formats: ['es'], fileName: 'tracking' } } })
const output = Array.isArray(bundled) ? bundled[0] : bundled
const tracking = await import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))
const KEY = 'lm-courier-locations-v1'
const position = { courierId: 'andi', sessionId: 'session-a', visitIds: ['order-a:pickup'], lat: -7.28, lng: 112.73, accuracy: 10, updatedAt: 100_000, sharing: true }

test('live status expires and never treats future timestamps or stopped sharing as live', () => {
  assert.equal(tracking.isPositionLive(position, 100_000), true)
  assert.equal(tracking.isPositionLive(position, 189_999), true)
  assert.equal(tracking.isPositionLive(position, 190_000), false)
  assert.equal(tracking.isPositionLive(position, 99_999), false)
  assert.equal(tracking.isPositionLive({ ...position, sharing: false }, 100_000), false)
  assert.equal(tracking.isPositionLive(undefined), false)
})

test('driver coordinates are isolated to assigned orders and the correct trip leg', () => {
  tracking.publishCourierPosition(position)
  assert.equal(tracking.getCourierPosition('andi', 'order-a:pickup').lat, -7.28)
  assert.equal(tracking.getCourierPosition('andi', 'order-a:delivery'), undefined)
  assert.equal(tracking.getCourierPosition('andi', 'order-b:pickup'), undefined)
  assert.equal(tracking.getCourierPosition('other', 'order-a:pickup'), undefined)
})

test('stopping an older GPS session cannot stop a newer driver session', () => {
  tracking.publishCourierPosition({ ...position, sessionId: 'session-b' })
  tracking.stopCourierSharing('andi', 'session-a')
  assert.equal(tracking.getCourierPosition('andi').sharing, true)
  tracking.stopCourierSharing('andi', 'session-b')
  assert.equal(tracking.getCourierPosition('andi').sharing, false)
})

test('another tab updates the marker data and invalid coordinates are discarded', () => {
  storage.set(KEY, JSON.stringify({ andi: { ...position, lat: -7.29, visitIds: ['order-a:delivery'] }, invalid: { ...position, lat: 200 } }))
  handlers.get('storage')({ key: KEY })
  assert.equal(tracking.getCourierPosition('andi', 'order-a:delivery').lat, -7.29)
  assert.equal(tracking.getCourierPosition('andi', 'order-a:pickup'), undefined)
  assert.equal(tracking.getCourierPosition('invalid'), undefined)
  tracking.clearCourierPositions()
  assert.equal(tracking.getCourierPosition('andi'), undefined)
  assert.equal(storage.has(KEY), false)
})
