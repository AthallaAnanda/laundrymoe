import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'
const result = await build({ configFile:false, publicDir:false, logLevel:'silent', build:{write:false,minify:false,lib:{entry:'packages/domain/src/helpContent.ts',formats:['es']}} })
const output = Array.isArray(result) ? result[0] : result
const source = Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64')
const {searchHelp,helpAnswers} = await import(`data:text/javascript;base64,${source}`)

test('help search supports Indonesian terms, case, accents and words across answer fields', () => {
  assert.ok(searchHelp('  BÁTAL   2 JAM ').some(item => item.id === 'schedule'))
  assert.ok(searchHelp('qris').some(item => item.id === 'pay'))
  assert.ok(searchHelp('pengembalian dana').some(item => item.id === 'refund'))
  assert.ok(searchHelp('refund').some(item => item.id === 'refund'))
  assert.ok(searchHelp('invoice').some(item => item.id === 'price'))
  assert.ok(searchHelp('driver').some(item => item.id === 'courier-late'))
  assert.equal(searchHelp('batal refund mustnotexist').length,0)
  assert.deepEqual(searchHelp('   '),helpAnswers)
})

test('help search exposes actionable guidance without promising automatic refunds or unrestricted cancellation', () => {
  const schedule = searchHelp('pembatalan').find(item => item.id === 'schedule')
  assert.match(schedule.answer,/2 jam/)
  assert.match(schedule.answer,/jadwal pelaksanaan kurir/)
  const deadline = helpAnswers.find(item => item.id === 'deadline')
  assert.match(deadline.answer,/24 jam/)
  const refund = helpAnswers.find(item => item.id === 'refund')
  assert.match(refund.answer,/disetujui/)
  assert.match(refund.answer,/metode pembayaran awal/)
  assert.equal(refund.action.target,'claims')
})
