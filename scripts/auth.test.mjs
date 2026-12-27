import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { build } from 'vite'
import { memoryStorage } from './browser-storage.mjs'

const shared = new Map()
const local = memoryStorage(shared)
Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true })
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true })
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true })
const buildResult = await build({ configFile: false, publicDir: false, logLevel: 'silent', build: { write: false, minify: false, lib: { entry: 'packages/fixtures/customer-runtime.ts', formats: ['es'] } } })
const output = Array.isArray(buildResult) ? buildResult[0] : buildResult
const source = Buffer.from(output.output.find(item => item.type === 'chunk').code).toString('base64')
let instance = 0
function activate(tab) {
  Object.defineProperty(globalThis, 'sessionStorage', { value: tab.session, configurable: true })
  globalThis.window = tab.window
}
async function newTab(session = memoryStorage()) {
  const events = new Map()
  const window = { addEventListener: (name, listener) => events.set(name, [...(events.get(name) ?? []), listener]) }
  const tab = { session, events, window }
  activate(tab)
  tab.runtime = await import(`data:text/javascript;base64,${source}#auth-${instance++}`)
  tab.sync = (key, newValue = local.getItem(key)) => { activate(tab); for (const listener of events.get('storage') ?? []) listener({ key, newValue }) }
  return tab
}
const main = await newTab()
const app = main.runtime
const auth = app.auth
const registration = (suffix = '1') => ({ name: `Pelanggan ${suffix}`, phone: '0812345000' + suffix, email: `user${suffix}@example.test`, password: 'CucianBersih123', confirmation: 'CucianBersih123', agreed: true })
function reset() { activate(main); app.setStaffContext(); app.resetPrototype() }
function state() { return JSON.parse(local.getItem('lm-prototype-v2')) }
function data(id) { return JSON.parse(local.getItem(app.customer.customerKey(id)) ?? 'null') }
function freshOrder(id, promo) {
  const slot = state().slots.find(slot => slot.branchId === 'sby1' && slot.day === app.dateKey(1) && slot.start === 16)
  return { id, code: 'LM-' + id, branchId: 'sby1', createdAt: 'prototype', customerName: 'Pelanggan', serviceIds: ['cks'], bags: 1, stage: 0, pricing: 'estimated', payment: 'unpaid', addressId: 'guest-address', addressSnapshot: { id: 'guest-address', line: 'Alamat pelanggan', label: 'Rumah', note: 'Pagar putih', contact: 'Pelanggan' }, pickupSlot: `${app.dayLabel(slot.day)}, ${slot.label}`, returnMethod: 'delivery', estimate: [{ label: 'Cuci Kering Setrika', qty: 5, unit: 'kg', price: 10000 }, { label: 'Jemput & antar', qty: 1, unit: '', price: 5000 }], promo, eta: '' }
}

test('registration validates every field and normalizes local and international Indonesian phone formats', async () => {
  reset()
  for (const phone of ['0812-3456-7890', '6281234567890', '+62 812 3456 7890']) assert.equal(auth.normalizePhone(phone), '+6281234567890')
  for (const phone of ['', '12345', '+12025550123', '+62812abc567890']) assert.throws(() => auth.normalizePhone(phone), /nomor/)
  const before = JSON.parse(local.getItem(auth.AUTH_KEY)).accounts.length
  await assert.rejects(auth.register({ name: '', phone: 'wrong', email: 'bad', password: 'short', confirmation: 'different', agreed: false }), error => Object.keys(error.fields).length === 6)
  assert.equal(JSON.parse(local.getItem(auth.AUTH_KEY)).accounts.length, before)
  const created = await auth.register(registration())
  assert.equal(auth.customerId(), created.id)
  assert.equal(created.phoneVerified, false)
  assert.equal(created.emailVerified, false)
  assert.ok(created.salt && created.passwordHash)
  assert.ok(!local.getItem(auth.AUTH_KEY).includes(registration().password))
  assert.deepEqual(app.customer.customerAddresses(created.id), [])
  app.customer.setState(() => ({}))
  assert.deepEqual(data(created.id).notifs, [])
  await assert.rejects(auth.register({ ...registration(), phone: '+628123450001' }), error => !!error.fields.phone)
})

test('login resumes a session after reload, errors are generic, and logout removes active identity', async () => {
  reset()
  const account = await auth.register(registration())
  auth.logout()
  await assert.rejects(auth.login(registration().phone, 'wrong'), /Nomor telepon atau kata sandi tidak sesuai/)
  await assert.rejects(auth.login(registration('9').phone, 'wrong'), /Nomor telepon atau kata sandi tidak sesuai/)
  await auth.login('+628123450001', registration().password)
  assert.equal(auth.customerId(), account.id)
  const reloaded = await newTab(main.session)
  assert.equal(reloaded.runtime.auth.customerId(), account.id)
  reloaded.runtime.auth.logout()
  assert.equal(reloaded.runtime.auth.customerId(), null)
  assert.equal(main.session.getItem(auth.SESSION_KEY), null)
  activate(main); auth.logout()
})

test('failed login attempts and link requests enforce their one-minute limits', async () => {
  reset()
  const realNow = Date.now; let now = realNow()
  Date.now = () => now
  try {
    for (let attempt = 0; attempt < 5; attempt++) await assert.rejects(auth.login('08123450009', 'wrong'), /tidak sesuai/)
    await assert.rejects(auth.login('08123450009', 'wrong'), error => error.retryAt === now + 60000)
    now += 60001
    await assert.rejects(auth.login('08123450009', 'wrong'), /tidak sesuai/)
    for (let attempt = 0; attempt < 3; attempt++) auth.requestPasswordReset('08123450009', 'nobody@example.test')
    assert.throws(() => auth.requestPasswordReset('08123450009', 'nobody@example.test'), error => !!error.retryAt)
    assert.deepEqual(auth.demoMessages('08123450009', 'nobody@example.test'), [])
  } finally { Date.now = realNow }
})

test('verification is required for recovery, resend invalidates old links, and verification links cannot be reused', async () => {
  reset()
  await auth.register(registration())
  auth.requestPasswordReset(registration().phone, registration().email)
  assert.equal(auth.demoMessages().filter(message => message.kind === 'reset').length, 0)
  auth.requestVerification()
  const first = auth.demoMessages()[0]
  auth.requestVerification()
  const second = auth.demoMessages()[0]
  assert.notEqual(first.id, second.id)
  assert.throws(() => auth.verifyEmail(first.id), /tidak valid/)
  auth.verifyEmail(second.id)
  assert.equal(auth.getAccount(auth.customerId()).emailVerified, true)
  assert.throws(() => auth.verifyEmail(second.id), /tidak valid/)
  auth.requestPasswordReset(registration().phone, registration().email)
  assert.equal(auth.demoMessages().filter(message => message.kind === 'reset').length, 1)
})

test('expired tokens and changed email cannot verify or reset an account', async () => {
  reset()
  await auth.register(registration())
  auth.requestVerification()
  const link = auth.demoMessages()[0]
  const realNow = Date.now
  Date.now = () => link.expiresAt
  try { assert.throws(() => auth.verifyEmail(link.id), /kedaluwarsa/) } finally { Date.now = realNow }
  auth.requestVerification()
  const old = auth.demoMessages()[0]
  auth.updateIdentity({ name: 'Pelanggan', email: 'changed@example.test' })
  assert.equal(auth.getAccount(auth.customerId()).emailVerified, false)
  assert.throws(() => auth.verifyEmail(old.id), /tidak valid/)
  auth.requestVerification(); auth.verifyEmail(auth.demoMessages()[0].id)
  auth.requestPasswordReset(registration().phone, 'changed@example.test')
  const resetLink = auth.demoMessages().find(message => message.kind === 'reset')
  Date.now = () => resetLink.expiresAt
  try { await assert.rejects(auth.resetPassword(resetLink.id, 'NewPassword123', 'NewPassword123'), /kedaluwarsa/) } finally { Date.now = realNow }
  auth.updateIdentity({ name: 'Pelanggan', email: 'another@example.test' })
  await assert.rejects(auth.resetPassword(resetLink.id, 'NewPassword123', 'NewPassword123'), /tidak valid/)
})

test('reset changes the password, consumes its token, and revokes old sessions in other tabs', async () => {
  reset()
  const account = await auth.register(registration())
  auth.requestVerification(); auth.verifyEmail(auth.demoMessages()[0].id)
  const other = await newTab()
  await other.runtime.auth.login(registration().phone, registration().password)
  activate(main)
  auth.requestPasswordReset(registration().phone, registration().email)
  const message = auth.demoMessages().find(message => message.kind === 'reset')
  await assert.rejects(auth.resetPassword(message.id, 'weak', 'other'), error => !!error.fields.password && !!error.fields.confirmation)
  await auth.resetPassword(message.id, 'NewPassword123', 'NewPassword123')
  assert.equal(auth.customerId(), null)
  other.sync(auth.AUTH_KEY)
  assert.equal(other.runtime.auth.customerId(), null)
  activate(main)
  await assert.rejects(auth.resetPassword(message.id, 'AnotherPassword123', 'AnotherPassword123'), /tidak valid/)
  await assert.rejects(auth.login(registration().phone, registration().password), /tidak sesuai/)
  await auth.login(registration().phone, 'NewPassword123')
  assert.equal(auth.customerId(), account.id)
})

test('password change verifies the old password and keeps only the current tab signed in', async () => {
  reset()
  const account = await auth.register(registration())
  const other = await newTab()
  await other.runtime.auth.login(registration().phone, registration().password)
  activate(main)
  await assert.rejects(auth.changePassword('wrong', 'NextPassword123', 'NextPassword123'), error => !!error.fields.oldPassword)
  auth.requestVerification(); auth.verifyEmail(auth.demoMessages()[0].id)
  auth.requestPasswordReset(registration().phone, registration().email)
  const resetLink = auth.demoMessages().find(message => message.kind === 'reset')
  const observed = []
  const unsubscribe = auth.subscribeAuth(() => observed.push(auth.customerId()))
  await auth.changePassword(registration().password, 'NextPassword123', 'NextPassword123')
  unsubscribe()
  assert.ok(observed.length > 0 && observed.every(id => id === account.id))
  await assert.rejects(auth.resetPassword(resetLink.id, 'OldLinkPassword123', 'OldLinkPassword123'), /tidak valid/)
  assert.equal(auth.customerId(), account.id)
  other.sync(auth.AUTH_KEY)
  assert.equal(other.runtime.auth.customerId(), null)
  activate(main); auth.logout(); await auth.login(registration().phone, 'NextPassword123')
  assert.equal(auth.customerId(), account.id)
})

test('two accounts isolate addresses, drafts, notifications and order access while staff still updates the owner', async () => {
  reset()
  const accountA = await auth.register(registration('1'))
  app.customer.setState(() => ({ addresses: [{ id: 'address-a', label: 'Rumah A', line: 'Jalan A', note: 'Pagar putih', contact: 'A' }] }))
  app.drafts.saveBookingDraft({ note: 'Draft A' }, 2)
  app.createOrder(freshOrder('account-a', { code: 'HALOMOE', amount: 16500 }))
  const original = state().orders.find(order => order.id === 'account-a')
  assert.equal(original.customerId, accountA.id)
  const tabB = await newTab()
  const accountB = await tabB.runtime.auth.register(registration('2'))
  assert.deepEqual(tabB.runtime.customer.customerAddresses(accountB.id), [])
  assert.deepEqual(tabB.runtime.drafts.readBookingDraft(), {})
  assert.throws(() => tabB.runtime.updateOrder({ ...original, note: 'Access by B' }), /pemilik/)
  tabB.runtime.createOrder(freshOrder('account-b', { code: 'HALOMOE', amount: 16500 }))
  assert.equal(state().orders.find(order => order.id === 'account-b').customerId, accountB.id)
  // A staff action must notify A even with B signed into the same tab.
  tabB.runtime.setStaffContext({ role: 'operator', branchId: 'sby1', staffId: 'bima' })
  tabB.runtime.updateOrder({ ...original, note: 'Staff checked A' }, 'Bima Putra')
  assert.ok(data(accountA.id).notifs.some(notification => notification.orderId === original.id))
  assert.ok(!data(accountB.id)?.notifs.some(notification => notification.orderId === original.id))
  assert.throws(() => tabB.runtime.startPrototypePayment('o1', 104000, 'qris'), /pemilik/)
  main.sync(app.customer.customerKey(accountA.id)); main.sync(auth.AUTH_KEY)
  assert.equal(auth.customerId(), accountA.id)
  assert.equal(app.drafts.readBookingDraft().note, 'Draft A')
  assert.equal(app.customer.customerAddresses(accountA.id)[0].id, 'address-a')
  auth.logout()
  assert.deepEqual(app.customer.getGuestAddresses(), [])
  assert.deepEqual(app.drafts.readBookingDraft(), {})
})

test('guest draft transfers only explicitly, keeps a temporary address, and revalidates current promo and slot', async () => {
  reset()
  const draft = { addressId: 'guest-address', qty: { cks: 5 }, bags: 1, slotId: state().slots.find(slot => slot.branchId === 'sby1' && slot.day === app.dateKey(1) && slot.start === 16).id, promoCode: 'HALOMOE' }
  const address = { id: 'guest-address', label: 'Rumah', line: 'Jalan tamu', note: 'Pagar hitam', contact: 'Tamu' }
  app.customer.setState(() => ({ addresses: [address] }))
  app.drafts.saveBookingDraft(draft, 3)
  assert.throws(() => app.createOrder(freshOrder('guest')), /Masuk atau daftar/)
  auth.loginDemo()
  assert.deepEqual(app.drafts.readBookingDraft(), {})
  assert.equal(app.drafts.guestBookingDraft().addressId, address.id)
  app.drafts.transferGuestDraft([address])
  assert.equal(app.drafts.readBookingDraft()._step, 3)
  assert.equal(app.drafts.readBookingDraft()._flowVersion, 2)
  assert.equal(app.drafts.readBookingDraft()._editingCheckout, false)
  assert.equal(app.drafts.readBookingDraft()._addresses[0].id, address.id)
  assert.ok(!app.customer.customerAddresses('demo-rina').some(item => item.id === address.id))
  assert.throws(() => app.createOrder(freshOrder('bad-promo', { code: 'HALOMOE', amount: 16500 })), /pesanan pertama/)
  app.customer.adoptGuestAddresses([address])
  assert.ok(app.customer.customerAddresses('demo-rina').some(item => item.id === address.id))
  const slotId = draft.slotId
  app.setStaffContext({role:'admin',staffId:'dina',branchId:'sby1'})
  app.change('Test', 'sby1', 'Close slot', slotId, { slots: state().slots.map(slot => slot.id === slotId ? { ...slot, closed: true } : slot) })
  app.setStaffContext()
  assert.throws(() => app.createOrder(freshOrder('slot-closed')), /Slot tidak lagi tersedia/)
  assert.equal(app.drafts.readBookingDraft().addressId, address.id)
})

test('legacy Rina profile, addresses, notifications and draft migrate without exposing them to guests or new accounts', async () => {
  reset()
  const legacy = { profile: { name: 'Rina Lama', phone: '081234567890', email: 'legacy@example.test', emailVerified: false }, addresses: [{ id: 'old-address', line: 'Alamat lama' }], notifs: [{ id: 'old-notif', read: false }] }
  local.removeItem(auth.AUTH_KEY)
  local.setItem('lm-customer-v2', JSON.stringify(legacy))
  local.setItem('lm-booking-draft', JSON.stringify({ addressId: 'old-address', note: 'Draft lama' }))
  const tab = await newTab()
  assert.equal(tab.runtime.auth.customerId(), null)
  assert.deepEqual(tab.runtime.customer.getGuestAddresses(), [])
  assert.deepEqual(tab.runtime.drafts.readBookingDraft(), {})
  tab.runtime.auth.loginDemo()
  assert.equal(tab.runtime.auth.getAccount('demo-rina').name, 'Rina Lama')
  assert.equal(tab.runtime.customer.customerAddresses('demo-rina')[0].id, 'old-address')
  assert.equal(tab.runtime.drafts.readBookingDraft().note, 'Draft lama')
  assert.equal(data('demo-rina').notifs[0].id, 'old-notif')
  assert.equal(local.getItem('lm-customer-v2'), null)
  const reloaded = await newTab(tab.session)
  assert.equal(reloaded.runtime.auth.getAccount('demo-rina').email, 'legacy@example.test')
  await reloaded.runtime.auth.register(registration('3'))
  assert.deepEqual(reloaded.runtime.customer.customerAddresses(reloaded.runtime.auth.customerId()), [])
})

test('promo preferences persist per customer, sync across tabs and never suppress transactional notifications', async () => {
  reset()
  const first = await auth.register(registration())
  const notification = kind => ({ kind, title: `New ${kind}`, body: 'Settings test' })
  app.customer.pushNotif(notification('promo'))
  const existing = data(first.id).notifs.length
  app.customer.setState(() => ({ preferences: { promoNotifications: false } }))
  app.customer.pushNotif(notification('promo'))
  assert.equal(data(first.id).notifs.length, existing, 'Existing inbox remains; new promo is suppressed')
  for (const kind of ['status', 'price', 'payment', 'claim']) app.customer.pushNotif(notification(kind))
  assert.equal(data(first.id).notifs.length, existing + 4)
  const reloaded = await newTab(main.session)
  reloaded.runtime.customer.pushNotif(notification('promo'))
  assert.equal(data(first.id).notifs.length, existing + 4, 'Preference survives runtime reload')
  activate(main)
  auth.logout()
  const second = await auth.register(registration('2'))
  app.customer.pushNotif(notification('promo'))
  assert.equal(data(second.id).notifs.length, 1, 'Another account retains default opt-in')
  app.customer.pushNotif(notification('promo'), first.id)
  assert.equal(data(first.id).notifs.length, existing + 4, 'Staff sender uses recipient preferences')
  auth.logout()
  await auth.login(registration().phone, registration().password)
  app.customer.setState(() => ({ preferences: { promoNotifications: true } }))
  reloaded.sync(app.customer.customerKey(first.id))
  reloaded.runtime.customer.pushNotif(notification('promo'))
  assert.equal(data(first.id).notifs.length, existing + 5, 'Another tab accepts promo after opt-in')
  activate(main)
  app.resetPrototype()
  assert.equal(local.getItem(app.customer.customerKey(first.id)), null)
})

test('help-center claim persists once with evidence and recipient notification; retries and offline submission cannot duplicate it', () => {
  reset()
  auth.loginDemo()
  const sourceOrder=state().orders.find(order=>order.id==='o3')
  const order={...sourceOrder,id:'help-claim',code:'LM-HELP',claim:undefined,handedOverAt:new Date().toISOString()}
  local.setItem('lm-prototype-v2',JSON.stringify({...state(),orders:[...state().orders,order]})); main.sync('lm-prototype-v2')
  const draft={type:'Barang rusak',note:'Kancing kemeja lepas',affectedServices:order.serviceIds,evidence:[{name:'bukti.jpg',dataUrl:'data:image/jpeg;base64,YWJj'}]}
  const beforeAudit=state().audit.length
  app.submitCustomerClaim(order.id,draft)
  assert.equal(state().orders.find(item=>item.id===order.id).claim.status,'submitted')
  assert.equal(state().orders.find(item=>item.id===order.id).claim.evidence[0].name,'bukti.jpg')
  const count=data('demo-rina').notifs.filter(item=>item.orderId===order.id).length
  assert.equal(count,1)
  assert.equal(state().audit.length,beforeAudit+1)
  assert.throws(()=>app.submitCustomerClaim(order.id,draft),/sudah memiliki/)
  assert.equal(data('demo-rina').notifs.filter(item=>item.orderId===order.id).length,count)
  const offline={...order,id:'help-offline',code:'LM-OFFLINE'}
  local.setItem('lm-prototype-v2',JSON.stringify({...state(),orders:[...state().orders,offline]})); main.sync('lm-prototype-v2')
  navigator.onLine=false
  try {assert.throws(()=>app.submitCustomerClaim(offline.id,draft),/Koneksi/);assert.equal(state().orders.find(item=>item.id===offline.id).claim,undefined)} finally {navigator.onLine=true}
})

test('support request history persists staff/customer actions and prevents forged history or duplicate replies',()=>{
  reset();auth.loginDemo()
  const current=state().orders.find(order=>order.id==='o3')
  app.updateOrder({...current,claim:{type:'Barang rusak',note:'Kancing kemeja lepas',status:'submitted'}})
  const submitted=state().orders.find(order=>order.id==='o3')
  app.setStaffContext({role:'admin',staffId:'dina',branchId:'sby1'})
  app.updateOrder({...submitted,claim:{...submitted.claim,status:'need_info',decision:'Jelaskan warna pakaian'}},'Dina Safitri','Meminta informasi')
  app.replyToCustomerRequest(current.id,'Kemeja biru satu buah')
  const claim=state().orders.find(order=>order.id===current.id).claim
  assert.equal(claim.status,'reviewing')
  assert.equal(claim.history.at(-2).side,'staff')
  assert.equal(claim.history.at(-1).text,'Kemeja biru satu buah')
  assert.throws(()=>app.replyToCustomerRequest(current.id,'Balasan kedua'),/petugas/)
  const latest=state().orders.find(order=>order.id===current.id)
  assert.throws(()=>app.updateOrder({...latest,claim:{...claim,status:'need_info',decision:'Pesan palsu',history:[]}},'Dina Safitri'),/Riwayat permintaan/)
})

test('reset clears registered accounts, sessions, customer records, onboarding and account drafts', async () => {
  reset()
  const account = await auth.register(registration())
  app.customer.setState(() => ({ addresses: [{ id: 'to-reset' }] }))
  app.drafts.saveBookingDraft({ note: 'Reset me' }, 1)
  local.setItem(auth.ONBOARDING_KEY, 'done')
  app.resetPrototype()
  assert.equal(auth.customerId(), null)
  assert.equal(auth.getAccount(account.id), undefined)
  assert.equal(local.getItem(app.customer.customerKey(account.id)), null)
  assert.equal(local.getItem('lm-booking-draft:' + account.id), null)
  assert.equal(local.getItem(auth.ONBOARDING_KEY), null)
  assert.ok(state().orders.some(order => order.customerId === 'demo-rina'))
})

test('demo phone requests normalize numbers and share a persisted three-per-minute SMS/call limit', async () => {
  reset()
  const realNow = Date.now; let now = realNow()
  Date.now = () => now
  try {
    assert.throws(() => auth.requestDemoPhoneCode('wrong', 'sms'), error => error instanceof auth.AuthError && !!error.fields.phone)
    assert.throws(() => auth.requestDemoPhoneCode(registration().phone, 'email'), error => !!error.fields.method)
    const first = auth.requestDemoPhoneCode('0812-3450-001', 'sms')
    assert.deepEqual(Object.keys(first).sort(), ['id', 'phone', 'code', 'expiresAt', 'resendAt', 'method'].sort())
    assert.equal(first.phone, '+628123450001')
    assert.match(first.code, /^[0-9]{6}$/)
    assert.equal(first.method, 'sms')
    assert.equal(first.expiresAt, now + 300000)
    assert.equal(first.resendAt, now)
    const other = await newTab()
    const second = other.runtime.auth.requestDemoPhoneCode('+62 812 3450 001', 'call')
    assert.equal(second.method, 'call')
    activate(main)
    const third = auth.requestDemoPhoneCode('628123450001', 'sms')
    assert.equal(third.resendAt, now + 60000)
    assert.equal(JSON.parse(local.getItem(auth.AUTH_KEY)).attempts['demo-phone:' + first.phone].length, 3)
    assert.throws(() => auth.requestDemoPhoneCode(first.phone, 'call'), error => error instanceof auth.AuthError && !!error.fields.code && error.retryAt === now + 60000)
    // A rejected resend must not invalidate the most recent challenge.
    const proof = auth.verifyDemoPhoneCode(third.id, third.code)
    assert.equal(auth.completeDemoPhoneLogin(proof), null)
    now += 60000
    assert.equal(auth.requestDemoPhoneCode(first.phone, 'call').resendAt, now)
  } finally { Date.now = realNow; activate(main) }
})

test('demo phone verification rejects malformed, wrong and expired codes without signing in', () => {
  reset()
  const challenge = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const wrong = challenge.code === '000000' ? '000001' : '000000'
  for (const code of ['12345', '1234567', 'abcdef', wrong]) {
    assert.throws(() => auth.verifyDemoPhoneCode(challenge.id, code), error => error instanceof auth.AuthError && !!error.fields.code)
    assert.equal(auth.getSession(), null)
  }
  // A correct fifth attempt still succeeds. Verification only produces a proof.
  const proof = auth.verifyDemoPhoneCode(challenge.id, challenge.code)
  assert.equal(typeof proof, 'string')
  assert.notEqual(proof, challenge.id)
  assert.notEqual(proof, challenge.code)
  assert.equal(auth.getSession(), null)
  assert.throws(() => auth.verifyDemoPhoneCode(challenge.id, challenge.code), error => !!error.fields.code)
  const expired = auth.requestDemoPhoneCode(registration('2').phone, 'call')
  const realNow = Date.now
  Date.now = () => challenge.expiresAt
  try {
    assert.throws(() => auth.completeDemoPhoneLogin(proof), /kedaluwarsa/)
    Date.now = () => expired.expiresAt
    assert.throws(() => auth.verifyDemoPhoneCode(expired.id, expired.code), error => !!error.fields.code && /kedaluwarsa/.test(error.message))
  } finally { Date.now = realNow }
})

test('five wrong demo codes exhaust the challenge even if the next code is correct', () => {
  reset()
  const challenge = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const wrong = challenge.code === '000000' ? '000001' : '000000'
  for (let attempt = 0; attempt < 4; attempt++) assert.throws(() => auth.verifyDemoPhoneCode(challenge.id, wrong), /tidak sesuai/)
  assert.throws(() => auth.verifyDemoPhoneCode(challenge.id, wrong), error => !!error.fields.code && /Terlalu banyak/.test(error.message) && typeof error.retryAt === 'number')
  assert.throws(() => auth.verifyDemoPhoneCode(challenge.id, challenge.code), /tidak valid/)
  const next = auth.requestDemoPhoneCode(challenge.phone, 'call')
  assert.equal(auth.completeDemoPhoneLogin(auth.verifyDemoPhoneCode(next.id, next.code)), null)
  assert.equal(auth.getSession(), null)
})

test('resending invalidates same-phone challenges and proofs but leaves other phones usable', () => {
  reset()
  const first = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const unrelated = auth.requestDemoPhoneCode(registration('2').phone, 'sms')
  const second = auth.requestDemoPhoneCode(first.phone, 'call')
  assert.throws(() => auth.verifyDemoPhoneCode(first.id, first.code), /tidak valid/)
  const proof = auth.verifyDemoPhoneCode(second.id, second.code)
  const third = auth.requestDemoPhoneCode(first.phone, 'sms')
  assert.throws(() => auth.completeDemoPhoneLogin(proof), /tidak valid/)
  const unrelatedProof = auth.verifyDemoPhoneCode(unrelated.id, unrelated.code)
  assert.equal(auth.completeDemoPhoneLogin(unrelatedProof), null)
  // The exposed challenge is a copy, not mutable module authorization state.
  const id = third.id; const code = third.code
  third.code = 'invalid'; third.phone = unrelated.phone; third.expiresAt = 0
  assert.equal(auth.completeDemoPhoneLogin(auth.verifyDemoPhoneCode(id, code)), null)
})

test('a resend in another tab invalidates older demo challenges and proofs on refresh', async () => {
  reset()
  const first = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const other = await newTab()
  const second = other.runtime.auth.requestDemoPhoneCode(first.phone, 'call')
  activate(main)
  assert.throws(() => auth.verifyDemoPhoneCode(first.id, first.code), /tidak valid/)
  activate(other)
  const proof = other.runtime.auth.verifyDemoPhoneCode(second.id, second.code)
  activate(main)
  const third = auth.requestDemoPhoneCode(first.phone, 'sms')
  other.sync(auth.AUTH_KEY)
  assert.throws(() => other.runtime.auth.completeDemoPhoneLogin(proof), /tidak valid/)
  activate(main)
  assert.equal(auth.completeDemoPhoneLogin(auth.verifyDemoPhoneCode(third.id, third.code)), null)
})

test('existing accounts sign in after demo verification without registration and proofs are one-use', async () => {
  reset()
  const account = await auth.register(registration())
  const original = { ...account }
  auth.logout()
  const challenge = auth.requestDemoPhoneCode(account.phone, 'sms')
  const proof = auth.verifyDemoPhoneCode(challenge.id, challenge.code)
  assert.equal(auth.customerId(), null)
  assert.deepEqual(auth.completeDemoPhoneLogin(proof), { registered: false, account: original })
  assert.deepEqual(auth.getSession(), { customerId: account.id, version: account.sessionVersion })
  assert.throws(() => auth.completeDemoPhoneLogin(proof), /sudah dipakai/)
  auth.logout()
  const next = auth.requestDemoPhoneCode(account.phone, 'call')
  const again = auth.completeDemoPhoneLogin(auth.verifyDemoPhoneCode(next.id, next.code), { name: '', agreed: false, marketingOptIn: true })
  assert.deepEqual(again, { registered: false, account: original })
  assert.equal(again.account.phoneVerified, false)
  assert.equal(JSON.parse(local.getItem(auth.AUTH_KEY)).accounts.length, 2)
})

test('new phone proofs survive null and invalid registration until successful local demo registration', () => {
  reset()
  const challenge = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const proof = auth.verifyDemoPhoneCode(challenge.id, challenge.code)
  assert.equal(auth.completeDemoPhoneLogin(proof), null)
  assert.equal(auth.completeDemoPhoneLogin(proof), null)
  assert.equal(auth.getSession(), null)
  assert.throws(() => auth.completeDemoPhoneLogin(proof, { name: ' A ', agreed: false, marketingOptIn: true }), error => error instanceof auth.AuthError && Object.keys(error.fields).length === 2 && !!error.fields.name && !!error.fields.agreed)
  assert.equal(JSON.parse(local.getItem(auth.AUTH_KEY)).accounts.length, 1)
  assert.equal(auth.getSession(), null)
  const result = auth.completeDemoPhoneLogin(proof, { name: '  Pelanggan OTP  ', agreed: true, marketingOptIn: true })
  assert.equal(result.registered, true)
  assert.equal(result.account.name, 'Pelanggan OTP')
  assert.equal(result.account.phone, challenge.phone)
  assert.equal(result.account.marketingOptIn, true)
  assert.equal(result.account.phoneVerified, false)
  assert.equal(result.account.emailVerified, false)
  assert.equal(result.account.email, '')
  assert.equal(result.account.salt, undefined)
  assert.equal(result.account.passwordHash, undefined)
  assert.equal(auth.customerId(), result.account.id)
  assert.throws(() => auth.completeDemoPhoneLogin(proof), /sudah dipakai/)
})

test('passwordless demo accounts persist sessions, re-login by OTP and isolate customer data', async () => {
  reset()
  app.customer.setState(() => ({ addresses: [{ id: 'guest-only', line: 'Alamat tamu' }] }))
  app.drafts.saveBookingDraft({ note: 'Draft tamu' }, 1)
  const first = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const { account: accountA } = auth.completeDemoPhoneLogin(auth.verifyDemoPhoneCode(first.id, first.code), { name: 'Pelanggan A', agreed: true, marketingOptIn: true })
  assert.deepEqual(app.customer.customerAddresses(accountA.id), [])
  assert.deepEqual(app.drafts.readBookingDraft(), {})
  app.customer.setState(() => ({ addresses: [{ id: 'otp-address-a', label: 'Rumah A', line: 'Jalan A', note: '', contact: 'A' }] }))
  app.drafts.saveBookingDraft({ note: 'Draft OTP A' }, 2)
  app.createOrder(freshOrder('otp-a', { code: 'HALOMOE', amount: 16500 }))
  const orderA = state().orders.find(order => order.id === 'otp-a')
  assert.equal(orderA.customerId, accountA.id)
  const reloaded = await newTab(main.session)
  assert.equal(reloaded.runtime.auth.customerId(), accountA.id)
  assert.deepEqual(reloaded.runtime.auth.getAccount(accountA.id), accountA)
  activate(main)
  auth.logout()
  const second = auth.requestDemoPhoneCode(registration('2').phone, 'call')
  const { account: accountB } = auth.completeDemoPhoneLogin(auth.verifyDemoPhoneCode(second.id, second.code), { name: 'Pelanggan B', agreed: true, marketingOptIn: false })
  assert.equal(accountB.marketingOptIn, false)
  assert.deepEqual(app.customer.customerAddresses(accountB.id), [])
  assert.deepEqual(app.drafts.readBookingDraft(), {})
  app.customer.setState(() => ({}))
  assert.deepEqual(data(accountB.id).notifs, [])
  assert.throws(() => app.updateOrder({ ...orderA, note: 'B mencoba' }), /pemilik/)
  app.setStaffContext({ role: 'operator', branchId: 'sby1', staffId: 'bima' })
  app.updateOrder({ ...orderA, note: 'Staff checked OTP A' }, 'Bima Putra')
  assert.ok(data(accountA.id).notifs.some(notification => notification.orderId === orderA.id))
  assert.ok(!data(accountB.id).notifs.some(notification => notification.orderId === orderA.id))
  auth.logout()
  assert.deepEqual(app.drafts.readBookingDraft().note, 'Draft tamu')
  const again = auth.requestDemoPhoneCode(accountA.phone, 'call')
  const result = auth.completeDemoPhoneLogin(auth.verifyDemoPhoneCode(again.id, again.code))
  assert.equal(result.registered, false)
  assert.equal(result.account.id, accountA.id)
  assert.equal(result.account.marketingOptIn, true)
  assert.equal(result.account.phoneVerified, false)
  assert.equal(app.customer.customerAddresses(accountA.id)[0].id, 'otp-address-a')
  assert.equal(app.drafts.readBookingDraft().note, 'Draft OTP A')
  assert.equal(JSON.parse(local.getItem(auth.AUTH_KEY)).accounts.length, 3)
})

test('demo challenges and proofs stay module-local and are invalidated by reset and storage removal', async () => {
  reset()
  const challenge = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const verified = auth.requestDemoPhoneCode(registration('2').phone, 'sms')
  const proof = auth.verifyDemoPhoneCode(verified.id, verified.code)
  const stored = local.getItem(auth.AUTH_KEY)
  assert.ok(!stored.includes(challenge.id) && !stored.includes(verified.id) && !stored.includes(proof))
  const other = await newTab()
  assert.throws(() => other.runtime.auth.verifyDemoPhoneCode(challenge.id, challenge.code), /tidak valid/)
  assert.throws(() => other.runtime.auth.completeDemoPhoneLogin(proof), /tidak valid/)
  other.runtime.auth.resetAuth()
  activate(main)
  // Refresh detects a generation change even before a storage event arrives.
  assert.throws(() => auth.verifyDemoPhoneCode(challenge.id, challenge.code), /tidak valid/)
  assert.throws(() => auth.completeDemoPhoneLogin(proof), /tidak valid/)
  const fresh = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const freshVerified = auth.requestDemoPhoneCode(registration('2').phone, 'sms')
  const freshProof = auth.verifyDemoPhoneCode(freshVerified.id, freshVerified.code)
  auth.resetAuth()
  assert.throws(() => auth.verifyDemoPhoneCode(fresh.id, fresh.code), /tidak valid/)
  assert.throws(() => auth.completeDemoPhoneLogin(freshProof), /tidak valid/)
  const removed = auth.requestDemoPhoneCode(registration().phone, 'call')
  local.removeItem(auth.AUTH_KEY)
  main.sync(auth.AUTH_KEY, null)
  assert.throws(() => auth.verifyDemoPhoneCode(removed.id, removed.code), /tidak valid/)
})

test('password changes and recovery revoke existing-account demo challenges and proofs across tabs', async () => {
  reset()
  await auth.register(registration())
  const other = await newTab()
  const pending = other.runtime.auth.requestDemoPhoneCode(registration().phone, 'call')
  activate(main)
  const verified = auth.requestDemoPhoneCode(registration().phone, 'sms')
  const proof = auth.verifyDemoPhoneCode(verified.id, verified.code)
  await auth.changePassword(registration().password, 'NextPassword123', 'NextPassword123')
  assert.throws(() => auth.completeDemoPhoneLogin(proof), /tidak valid/)
  other.sync(auth.AUTH_KEY)
  assert.throws(() => other.runtime.auth.verifyDemoPhoneCode(pending.id, pending.code), /tidak valid/)
  activate(main)
  auth.requestVerification(); auth.verifyEmail(auth.demoMessages()[0].id)
  auth.requestPasswordReset(registration().phone, registration().email)
  const resetLink = auth.demoMessages().find(message => message.kind === 'reset')
  const next = auth.requestDemoPhoneCode(registration().phone, 'call')
  const nextProof = auth.verifyDemoPhoneCode(next.id, next.code)
  await auth.resetPassword(resetLink.id, 'RecoveryPassword123', 'RecoveryPassword123')
  assert.equal(auth.getSession(), null)
  assert.throws(() => auth.completeDemoPhoneLogin(nextProof), /tidak valid/)
})
