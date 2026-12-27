import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'

const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, lib: { entry: 'packages/domain/src/sheetMotion.ts', formats: ['es'] } } })
const { output } = Array.isArray(bundled) ? bundled[0] : bundled
const { sheetDragOffset, sheetDismisses, sheetReleaseVelocity, sheetSpring } = await import('data:text/javascript;base64,' + Buffer.from(output.find(item => item.type === 'chunk').code).toString('base64'))

test('the sheet tracks from its visible offset and resists an upward overdrag', () => {
  assert.equal(sheetDragOffset(20, 400, 50), 70)
  assert.ok(Math.abs(sheetDragOffset(0, 400, -5) + 5) < 1e-9)
  assert.ok(sheetDragOffset(-40, 400) > -12)
  assert.equal(sheetDragOffset(500, 400), 400)
})

test('distance or a short downward flick can dismiss', () => {
  assert.equal(sheetDismisses(81, 400, 0), true)
  assert.equal(sheetDismisses(30, 400, 850), true)
  assert.equal(sheetDismisses(30, 400, -850), false)
})

test('the release spring inherits velocity and ends at its target', () => {
  const returning = sheetSpring(40, 0, 600, 400)
  assert.equal(returning[0], 40)
  assert.ok(returning[1] > 40)
  assert.equal(returning.at(-1), 0)
  const dismissing = sheetSpring(40, 400, 900, 400)
  assert.equal(dismissing[0], 40)
  assert.equal(dismissing.at(-1), 400)
  assert.ok(dismissing.every(y => y <= 400))
})

test('release velocity smooths the last sample and drops after a pause', () => {
  const samples = [{ y: 0, time: 0 }, { y: 30, time: 30 }, { y: 32, time: 40 }]
  assert.equal(sheetReleaseVelocity(samples, 40), 800)
  assert.equal(sheetReleaseVelocity(samples, 80), 400)
  assert.equal(sheetReleaseVelocity(samples, 122), 0)
})
