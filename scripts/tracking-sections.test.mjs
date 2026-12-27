import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'vite'

async function load(entry) {
  const bundled = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry, formats: ['es'] } } })
  const output = Array.isArray(bundled) ? bundled[0] : bundled
  return import('data:text/javascript;base64,' + Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64'))
}
const { trackingLocation, trackingContext, trackingSlot, customerTrackingNote } = await load('packages/domain/src/trackingSections.ts')
const { getOrderTrackingState } = await load('packages/domain/src/orderTracking.ts')
const { createJourneyDemoOrders } = await load('packages/domain/src/demoOrders.ts')
const orders = createJourneyDemoOrders(Date.parse('2026-10-14T12:00:00+07:00'))
const order = condition => orders.find(order => order.demoCondition === condition)
const branch = { id: 'sby1', name: 'LaundryMoe Surabaya Pusat', address: 'Area Tegalsari, Surabaya · lokasi demo', hours: '08.00–20.00 WIB' }
const location = value => trackingLocation(value, getOrderTrackingState(value), branch, [])

test('location follows custody: pickup address, branch destination, processing branch, return address', () => {
  for (const condition of ['pickup-scheduled', 'pickup-on-the-way', 'pickup-failed']) assert.equal(location(order(condition)).kind, 'pickup')
  assert.equal(location(order('pickup-collected')).label, 'Cabang tujuan')
  for (const condition of ['inspection', 'invoice-issued', 'care-unpaid', 'care-paid', 'care-payment-pending']) {
    const result = location(order(condition))
    assert.equal(result.kind, 'branch')
    assert.equal(result.label, 'Cabang yang menangani')
    assert.equal(result.schedule, undefined, 'Past pickup is not shown as an upcoming appointment')
    assert.equal(result.notes, undefined)
  }
  for (const condition of ['ready-delivery-unpaid', 'ready-awaiting-branch', 'delivery-scheduled', 'delivery-on-the-way', 'delivery-failed']) assert.equal(location(order(condition)).kind, 'delivery')
  for (const condition of ['ready-branch-paid', 'ready-branch-unpaid', 'ready-payment-overdue']) assert.equal(location(order(condition)).kind, 'branch')
})

test('return snapshot and recipient are preserved; branch schedules and failed visits are correctly labeled', () => {
  const returning = { id: 'office', label: 'Kantor', line: 'Jalan Kantor, Surabaya', note: 'Titip di resepsionis', contact: 'Sari', recipientName: 'Sari', recipientPhone: '08111111111' }
  const ready = { ...order('ready-awaiting-branch'), returnAddressId: 'office', returnAddressSnapshot: returning }
  const result = location(ready)
  assert.equal(result.name, 'Kantor')
  assert.equal(result.line, returning.line)
  assert.equal(result.notes, returning.note)
  assert.match(result.contact, /Sari.*08111111111/)
  assert.equal(result.schedule, undefined)
  assert.equal(result.next.title, 'Menunggu jadwal cabang')
  assert.equal(location(order('delivery-scheduled')).schedule.label, 'Jadwal antar')
  assert.equal(location(order('delivery-on-the-way')).schedule.label, 'Jadwal antar')
  assert.equal(location(order('delivery-failed')).schedule.previous, true)
  assert.equal(location(order('pickup-failed')).schedule.label, 'Jadwal jemput sebelumnya')
})

test('failed delivery names the return destination without claiming packages have arrived at the branch', () => {
  const waiting = { ...order('delivery-failed'), custody: { holder: 'courier', at: new Date().toISOString(), by: 'Andi' } }
  const result = location(waiting)
  assert.equal(result.kind, 'branch')
  assert.equal(result.label, 'Cabang tujuan pengembalian')
  assert.equal(result.next.title, 'Dibawa kembali oleh kurir')
  assert.match(trackingContext(waiting, getOrderTrackingState(waiting)).description, /Kurir masih membawa/)
  const received = { ...waiting, custody: { ...waiting.custody, holder: 'branch' } }
  assert.equal(location(received).next, undefined)
  assert.match(trackingContext(received, getOrderTrackingState(received)).description, /pengantaran ulang/)
})

test('slot formatting preserves WIB and falls back honestly for legacy or incomplete captions', () => {
  assert.deepEqual(trackingSlot('Jadwal jemput', 'Kam, 15 Okt, 10.00–12.00'), { label: 'Jadwal jemput', date: 'Kamis, 15 Okt', time: '10.00–12.00 WIB', previous: false })
  assert.equal(trackingSlot('Jadwal antar', 'Kamis, 15 Okt, 16:00 sampai 18:00 WIB').time, '16.00–18.00 WIB')
  assert.deepEqual(trackingSlot('Jadwal antar', 'Menunggu kabar cabang'), { label: 'Jadwal antar', date: 'Menunggu kabar cabang', previous: false })
})

test('customer instructions retain address and order notes while excluding operational/demo annotations', () => {
  const scheduled = order('pickup-scheduled')
  assert.equal(customerTrackingNote(scheduled, scheduled.addressSnapshot), 'Pagar hitam, sebelah warung Bu Sri')
  const actual = { ...scheduled, note: 'Titip ke Bu Sari\nInspeksi: warna tidak luntur\nData demo tahap 1: Pesanan diterima.' }
  assert.equal(customerTrackingNote(actual, { note: 'Pagar hitam' }), 'Pagar hitam\n\nTitip ke Bu Sari')
  assert.equal(customerTrackingNote({ ...actual, note: 'Pagar hitam' }, { note: 'Pagar hitam' }), 'Pagar hitam')
  assert.equal(customerTrackingNote({ note: '', demoSequence: undefined }, { note: '' }), undefined)
  assert.equal(customerTrackingNote({ note: 'Data demo: pakaian untuk pentas sekolah' }), 'Data demo: pakaian untuk pentas sekolah')
})

test('completed/cancelled orders use recorded handover information with no new pickup slot', () => {
  const complete = order('completed')
  assert.equal(location(complete).schedule.label, 'Diserahkan pada')
  assert.equal(location({ ...complete, returnMethod: 'branch' }).schedule.label, 'Diambil pada')
  assert.equal(location({ ...complete, handedOverAt: undefined }).schedule, undefined)
  assert.equal(location({ ...complete, handedOverAt: 'invalid' }).schedule, undefined)
  assert.equal(location(order('cancelled')).schedule, undefined)
  assert.equal(location(order('cancelled')).notes, undefined)
})

test('context adapts handover instructions and never offers customer-selected delivery', () => {
  const scheduled = order('pickup-scheduled')
  assert.match(trackingContext({ ...scheduled, handover: 'deposit' }, getOrderTrackingState(scheduled)).description, /titipkan/)
  assert.match(trackingContext({ ...scheduled, handover: 'unattended' }, getOrderTrackingState(scheduled)).description, /catatan penjemputan/)
  for (const value of orders) {
    const context = trackingContext(value, getOrderTrackingState(value))
    if (context) assert.doesNotMatch(context.description, /pilih jadwal antar|memilih jadwal pengantaran/i)
  }
  assert.equal(trackingContext(order('pickup-on-the-way'), getOrderTrackingState(order('pickup-on-the-way'))), undefined)
  assert.equal(trackingContext(order('ready-awaiting-branch'), getOrderTrackingState(order('ready-awaiting-branch'))).timestamp.label, 'Siap sejak')
})
