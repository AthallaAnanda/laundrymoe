import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'

const result = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry: 'packages/domain/src/bookingFlow.ts', formats: ['es'] } } })
const output = Array.isArray(result) ? result[0] : result
const { migrateBookingDraft } = await import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))

test('legacy instructions and schedule converge on pickup while legacy review remains review', () => {
  for (const [oldStep, newStep] of [[0, 0], [1, 1], [2, 2], [3, 2], [4, 3]]) {
    const migrated = migrateBookingDraft({ _step: oldStep, note: 'Saved instructions' })
    assert.equal(migrated._step, newStep)
    assert.equal(migrated._flowVersion, 2)
  }
})

test('versioned index 3 is not mistaken for legacy schedule on subsequent reloads', () => {
  const saved = { _step: 4, addressId: 'home', qty: { cks: 5, bed: 1 }, bags: 2, handover: 'unattended', sealed: true, _photo: 'teras.png', note: 'Di teras', slotId: 'future-slot', repeat: 'weekly', promoCode: 'HEMAT10', _addresses: [{ id: 'temporary' }] }
  const migrated = migrateBookingDraft(saved)
  assert.deepEqual(migrateBookingDraft(migrated), migrated)
  assert.equal(migrated._step, 3)
  for (const field of ['addressId', 'qty', 'bags', 'handover', 'sealed', '_photo', 'note', 'slotId', 'repeat', 'promoCode', '_addresses']) assert.deepEqual(migrated[field], saved[field])
  assert.equal(saved._step, 4, 'Reading a draft must not mutate caller state')
})

test('legacy checkout edits retain the relevant pickup section and direct-return mode', () => {
  const handover = migrateBookingDraft({ _step: 2, _editingCheckout: true })
  assert.equal(handover._step, 2)
  assert.equal(handover._pickupSection, 'handover')
  assert.equal(handover._editingCheckout, true)
  const schedule = migrateBookingDraft({ _step: 3, _editingCheckout: true })
  assert.equal(schedule._step, 2)
  assert.equal(schedule._pickupSection, 'schedule')
  assert.equal(schedule._editingCheckout, true)
  assert.equal(migrateBookingDraft({ _step: 4, _editingCheckout: true })._editingCheckout, false)
})

test('current return and recurring edits survive reload without losing their target', () => {
  for (const section of ['schedule', 'handover', 'return', 'repeat']) {
    const draft = { _flowVersion: 2, _step: 2, _editingCheckout: true, _pickupSection: section, _day: '2026-12-31' }
    const migrated = migrateBookingDraft(draft)
    assert.equal(migrated._pickupSection, section)
    assert.equal(migrated._editingCheckout, true)
    assert.equal(migrated._day, '2026-12-31')
  }
})

test('malformed storage cannot open a nonexistent step or leave checkout edit mode active', () => {
  for (const value of [null, false, [], 'not a draft', 5, {}]) assert.deepEqual(migrateBookingDraft(value), {})
  for (const step of [-1, 9, 'invalid', Infinity]) {
    const migrated = migrateBookingDraft({ _flowVersion: 2, _step: step, _editingCheckout: true, _pickupSection: 'missing', note: 'Keep this' })
    assert.equal(migrated._step, 0)
    assert.equal(migrated._editingCheckout, false)
    assert.equal(migrated.note, 'Keep this')
  }
})
