import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { memoryStorage } from './browser-storage.mjs'

Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage(), configurable: true })
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
const buildResult = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry: 'packages/fixtures/customer-runtime.ts', formats: ['es'] } } })
const output = Array.isArray(buildResult) ? buildResult[0] : buildResult
const source = Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64')
const runtime = await import(`data:text/javascript;base64,${source}#support`)
const { support } = runtime

const order = (id, status) => ({ id, claim: status ? { type: 'Barang rusak', note: ' Tes', status } : undefined })

test('claim buckets separate active tickets from terminal refund decisions', () => {
  for (const status of ['submitted', 'need_info', 'reviewing', 'approved']) assert.equal(support.claimBucket(status), 'active')
  for (const status of ['rejected', 'refunded']) assert.equal(support.claimBucket(status), 'done')
})

test('claim filters preserve order and never invent tickets', () => {
  const orders = [order('a', 'submitted'), order('b', 'need_info'), order('c', 'refunded'), { id: 'd' }]
  assert.deepEqual(support.filterClaims(orders, 'all').map(item => item.id), ['a', 'b', 'c'])
  assert.deepEqual(support.filterClaims(orders, 'active').map(item => item.id), ['a', 'b'])
  assert.deepEqual(support.filterClaims(orders, 'done').map(item => item.id), ['c'])
  assert.equal(support.claimAttention(orders), 1)
})

test('branch proximity prefers pins, names on-pin locations and flags out-of-range branches', () => {
  const branch = { id: 'sby1', code: 'SB01', radiusKm: 5, lat: -7.2808, lng: 112.7383 }
  assert.deepEqual(support.branchProximity(branch, []), { text: 'Radius 5 km', covered: null })
  assert.deepEqual(support.branchProximity(branch, [{ id: 'x' }]), { text: 'Radius 5 km', covered: null })
  assert.deepEqual(support.branchProximity(branch, [{ id: 'home', lat: -7.2808, lng: 112.7383 }]), { text: 'di pin alamatmu', covered: true })
  const near = support.branchProximity(branch, [{ id: 'far-office', lat: -7.285, lng: 112.742 }])
  assert.equal(near.covered, true)
  assert.match(near.text, /dari alamatmu/)
  const far = support.branchProximity(branch, [{ id: 'luar', lat: -7.0, lng: 112.0 }])
  assert.equal(far.covered, false)
  assert.match(far.text, /di luar jangkauan/)
})

test('branch open status follows WIB working hours', () => {
  // 00:00 UTC = 07:00 WIB (closed), 01:00 UTC = 08:00 WIB (open),
  // 12:00 UTC = 19:00 WIB (open), 13:00 UTC = 20:00 WIB (closed).
  const hours = '08.00–20.00 WIB'
  assert.equal(support.branchOpenStatus(hours, new Date('2026-01-01T00:00:00Z')).open, false)
  assert.equal(support.branchOpenStatus(hours, new Date('2026-01-01T01:00:00Z')).open, true)
  assert.equal(support.branchOpenStatus(hours, new Date('2026-01-01T12:00:00Z')).open, true)
  assert.equal(support.branchOpenStatus(hours, new Date('2026-01-01T13:00:00Z')).open, false)
  assert.match(support.branchOpenStatus(hours, new Date('2026-01-01T01:00:00Z')).label, /Buka/)
  assert.match(support.branchOpenStatus(hours, new Date('2026-01-01T00:00:00Z')).label, /08\.00/)
})

test('branch status reads each branch schedule including minutes and overnight hours', () => {
  const at = time => new Date(`2026-01-01T${time}:00+07:00`)
  assert.equal(support.branchOpenStatus('09.30–17.15 WIB', at('09:29')).open, false)
  assert.equal(support.branchOpenStatus('09.30–17.15 WIB', at('09:30')).open, true)
  assert.equal(support.branchOpenStatus('09.30–17.15 WIB', at('17:15')).open, false)
  assert.match(support.branchOpenStatus('09.30–17.15 WIB', at('17:15')).label, /besok 09.30/)
  assert.equal(support.branchOpenStatus('22:00-02:00 WIB', at('23:59')).open, true)
  assert.equal(support.branchOpenStatus('22:00-02:00 WIB', at('01:59')).open, true)
  assert.equal(support.branchOpenStatus('22:00-02:00 WIB', at('02:00')).open, false)
  assert.equal(support.branchOpenStatus('Belum tersedia', at('12:00')).open, false)
})
