import { useSyncExternalStore } from 'react'

/** Browser-only identity simulator. No server sessions or messages are created. */
export type CustomerAccount = {
  id: string; name: string; phone: string; email: string; emailVerified: boolean; phoneVerified: false
  avatar?: string; salt?: string; passwordHash?: string; sessionVersion: number; marketingOptIn?: boolean
}
export type CustomerSession = { customerId: string; version: number }
export type DemoMessage = { id: string; customerId: string; kind: 'verify' | 'reset'; email: string; expiresAt: number; used: boolean }
/** Local simulation only: code is intentionally exposed; no SMS or call is delivered. */
export type DemoPhoneChallenge = { id: string; phone: string; code: string; expiresAt: number; resendAt: number; method: 'sms' | 'call' }
type DemoPhoneAuthorization = { phone: string; expiresAt: number; generation: string; requestVersion: string; customerId?: string; version?: number }
type Database = { accounts: CustomerAccount[]; messages: DemoMessage[]; attempts: Record<string, number[]>; generation: string; phoneRequestVersions?: Record<string, string> }
export const AUTH_KEY = 'lm-auth-v1'
export const SESSION_KEY = 'lm-session-v1'
export const ONBOARDING_KEY = 'lm-onboarding-v1'
export const DEMO_PASSWORD = 'LaundryMoe123!'
const listeners = new Set<() => void>()
export const subscribeAuth = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const emit = () => listeners.forEach(listener => listener())
export class AuthError extends Error {
  constructor(message: string, public fields: Record<string, string> = {}, public retryAt?: number) { super(message) }
}
export function normalizePhone(input: string) {
  const digits = input.replace(/[\s()+.-]/g, '')
  const phone = digits.startsWith('08') ? '62' + digits.slice(1) : digits
  if (!/^628\d{8,11}$/.test(phone)) throw new AuthError('Periksa nomor telepon.', { phone: 'Gunakan nomor Indonesia, misalnya 081234567890.' })
  return '+' + phone
}
export const validEmail = (email: string) => /^\S+@\S+\.\S+$/.test(email)
export const passwordError = (password: string) => password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password) ? 'Minimal 8 karakter, dengan huruf dan angka.' : ''
function seed(): Database {
  let legacy: Partial<CustomerAccount> = {}
  try { legacy = JSON.parse(localStorage.getItem('lm-customer-v2') ?? 'null')?.profile ?? {} } catch { /* Seed */ }
  let phone = '+6281234567890'
  try { phone = normalizePhone(legacy.phone || '081234567890') } catch { /* Preserve demo access with a valid number */ }
  return { accounts: [{ id: 'demo-rina', name: legacy.name || 'Rina Pratiwi', phone, email: legacy.email || 'rina@email.com', emailVerified: false, phoneVerified: false, sessionVersion: 0 }], messages: [], attempts: {}, generation: 'initial' }
}
let database = seed()
try { const saved = JSON.parse(localStorage.getItem(AUTH_KEY) ?? 'null'); if (Array.isArray(saved?.accounts) && Array.isArray(saved?.messages) && saved?.attempts) database = saved } catch { /* In-memory fallback */ }
try { if (!localStorage.getItem(AUTH_KEY)) localStorage.setItem(AUTH_KEY, JSON.stringify(database)) } catch { /* Memory fallback */ }
let session: CustomerSession | null = null
try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') } catch { /* Guest */ }
const phoneChallenges = new Map<string, { challenge: DemoPhoneChallenge; authorization: DemoPhoneAuthorization; attempts: number }>()
const phoneProofs = new Map<string, DemoPhoneAuthorization>()
function phoneAuthorization(phone: string, expiresAt: number): DemoPhoneAuthorization {
  const account = database.accounts.find(account => account.phone === phone)
  return { phone, expiresAt, generation: database.generation, requestVersion: database.phoneRequestVersions![phone], customerId: account?.id, version: account?.sessionVersion }
}
function invalidatePhoneAuthorizations() {
  const valid = (authorization: DemoPhoneAuthorization) => {
    const account = authorization.customerId ? getAccount(authorization.customerId) : undefined
    return authorization.generation === database.generation && authorization.requestVersion === database.phoneRequestVersions?.[authorization.phone] && authorization.expiresAt > Date.now() &&
      (!authorization.customerId || account?.phone === authorization.phone && account.sessionVersion === authorization.version)
  }
  for (const [id, entry] of phoneChallenges) if (!valid(entry.authorization)) phoneChallenges.delete(id)
  for (const [proof, authorization] of phoneProofs) if (!valid(authorization)) phoneProofs.delete(proof)
}
function refresh() {
  try { const saved = JSON.parse(localStorage.getItem(AUTH_KEY) ?? 'null'); if (Array.isArray(saved?.accounts) && Array.isArray(saved?.messages) && saved?.attempts) database = saved } catch { /* In-memory fallback */ }
  invalidatePhoneAuthorizations()
}
function save() { invalidatePhoneAuthorizations(); database = { ...database, accounts: database.accounts.map(account => ({ ...account })), messages: database.messages.map(message => ({ ...message })) }; try { localStorage.setItem(AUTH_KEY, JSON.stringify(database)) } catch { /* Session remains usable */ } emit() }
export function getAccount(id: string) { return database.accounts.find(account => account.id === id) }
export function getSession() {
  if (session && getAccount(session.customerId)?.sessionVersion !== session.version) {
    session = null
    try { sessionStorage.removeItem(SESSION_KEY) } catch { /* Optional */ }
  }
  return session
}
export const customerId = () => getSession()?.customerId ?? null
export function useAuthRevision() { return useSyncExternalStore(subscribeAuth, () => database) }
export function useCustomerSession() { return useSyncExternalStore(subscribeAuth, getSession) }
function signIn(account: CustomerAccount) {
  session = { customerId: account.id, version: account.sessionVersion }
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)) } catch { /* In-memory session */ }
  emit()
}
export function logout() { session = null; try { sessionStorage.removeItem(SESSION_KEY) } catch { /* Optional */ } emit() }
export function loginDemo() { refresh(); const account = getAccount('demo-rina'); if (!account) throw new AuthError('Akun demo tidak tersedia. Reset prototype untuk mencoba lagi.'); signIn(account) }
const hex = (data: Uint8Array) => Array.from(data, byte => byte.toString(16).padStart(2, '0')).join('')
async function hash(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256)
  return hex(new Uint8Array(bits))
}
async function credential(password: string) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, passwordHash: await hash(password, salt) }
}
function limited(key: string, maximum: number, record = true) {
  const now = Date.now()
  const attempts = (database.attempts[key] ?? []).filter(time => now - time < 60000)
  if (attempts.length >= maximum) throw new AuthError('Terlalu banyak percobaan. Coba lagi sebentar.', {}, attempts[0] + 60000)
  database.attempts[key] = record ? [...attempts, now] : attempts
}
function phoneCodeError(message = 'Kode simulasi tidak valid, kedaluwarsa, atau sudah dipakai. Minta kode baru.', retryAt?: number) {
  return new AuthError(message, { code: message }, retryAt)
}
function phoneResendAt(phone: string) {
  const now = Date.now()
  const attempts = (database.attempts['demo-phone:' + phone] ?? []).filter(time => now - time < 60000)
  // Earliest next request under the shared SMS/call limit; no extra cooldown.
  return attempts.length >= 3 ? attempts[0] + 60000 : now
}
/** Returns the displayed demo code, never a claim of real SMS/call delivery. */
export function requestDemoPhoneCode(phoneInput: string, method: DemoPhoneChallenge['method']): DemoPhoneChallenge {
  const phone = normalizePhone(phoneInput)
  if (method !== 'sms' && method !== 'call') throw new AuthError('Pilih metode simulasi SMS atau panggilan.', { method: 'Pilih SMS atau panggilan.' })
  refresh()
  try { limited('demo-phone:' + phone, 3) } catch (error) {
    if (error instanceof AuthError) error.fields.code = error.message
    throw error
  }
  for (const [id, entry] of phoneChallenges) if (entry.challenge.phone === phone) phoneChallenges.delete(id)
  for (const [proof, authorization] of phoneProofs) if (authorization.phone === phone) phoneProofs.delete(proof)
  // Persist only a revocation revision, never a challenge, code or login proof.
  database.phoneRequestVersions = { ...database.phoneRequestVersions, [phone]: crypto.randomUUID() }
  const challenge: DemoPhoneChallenge = {
    id: crypto.randomUUID(), phone, method,
    code: String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0'),
    expiresAt: Date.now() + 5 * 60000, resendAt: phoneResendAt(phone),
  }
  phoneChallenges.set(challenge.id, { challenge: { ...challenge }, authorization: phoneAuthorization(phone, challenge.expiresAt), attempts: 0 })
  save()
  return challenge
}
/** Consumes a challenge and returns a one-use, tab-local proof without signing in. */
export function verifyDemoPhoneCode(id: string, code: string): string {
  refresh()
  const entry = phoneChallenges.get(id)
  if (!entry) throw phoneCodeError()
  entry.attempts++
  if (!/^[0-9]{6}$/.test(code) || code !== entry.challenge.code) {
    if (entry.attempts >= 5) {
      phoneChallenges.delete(id)
      throw phoneCodeError('Terlalu banyak percobaan kode simulasi. Minta kode baru.', phoneResendAt(entry.challenge.phone))
    }
    throw phoneCodeError(/^[0-9]{6}$/.test(code) ? 'Kode simulasi tidak sesuai.' : 'Isi kode simulasi dengan 6 digit angka.')
  }
  phoneChallenges.delete(id)
  const proof = crypto.randomUUID()
  // Registration must finish within the original five-minute challenge lifetime.
  phoneProofs.set(proof, phoneAuthorization(entry.challenge.phone, entry.challenge.expiresAt))
  return proof
}
export function completeDemoPhoneLogin(proof: string, registration?: { name: string; agreed: boolean; marketingOptIn: boolean }): { registered: boolean; account: CustomerAccount } | null {
  refresh()
  const authorization = phoneProofs.get(proof)
  if (!authorization) throw phoneCodeError()
  let account = database.accounts.find(account => account.phone === authorization.phone)
  const registered = !account
  if (!account) {
    if (!registration) return null
    const fields: Record<string, string> = {}
    if (registration.name.trim().length < 2) fields.name = 'Isi nama minimal 2 karakter.'
    if (registration.agreed !== true) fields.agreed = 'Setujui ketentuan layanan dan privasi untuk mendaftar.'
    if (Object.keys(fields).length) throw new AuthError('Periksa isian pendaftaran.', fields)
    account = { id: crypto.randomUUID(), name: registration.name.trim(), phone: authorization.phone, email: '', emailVerified: false, phoneVerified: false, sessionVersion: 0, marketingOptIn: registration.marketingOptIn === true }
    database.accounts.push(account)
  }
  // Consume before notifying subscribers, so a synchronous listener cannot reuse it.
  phoneProofs.delete(proof)
  if (registered) save()
  signIn(account)
  return { registered, account }
}
export type Registration = { name: string; phone: string; password: string; confirmation: string; email: string; agreed: boolean }
export function validateRegistration(input: Registration) {
  const fields: Record<string, string> = {}
  if (input.name.trim().length < 2) fields.name = 'Isi nama minimal 2 karakter.'
  try { normalizePhone(input.phone) } catch { fields.phone = 'Isi nomor telepon Indonesia yang valid.' }
  if (passwordError(input.password)) fields.password = passwordError(input.password)
  if (input.password !== input.confirmation) fields.confirmation = 'Konfirmasi kata sandi belum sama.'
  if (input.email.trim() && !validEmail(input.email.trim())) fields.email = 'Isi alamat email yang valid.'
  if (!input.agreed) fields.agreed = 'Setujui ketentuan layanan dan privasi untuk mendaftar.'
  return fields
}
export async function register(input: Registration) {
  const fields = validateRegistration(input)
  if (Object.keys(fields).length) throw new AuthError('Periksa isian pendaftaran.', fields)
  const phone = normalizePhone(input.phone)
  refresh()
  if (database.accounts.some(account => account.phone === phone)) throw new AuthError('Nomor ini sudah terdaftar. Silakan masuk.', { phone: 'Nomor telepon sudah digunakan.' })
  const generation = database.generation
  const credentials = await credential(input.password)
  refresh()
  if (database.generation !== generation) throw new AuthError('Prototype telah direset. Ulangi pendaftaran.')
  if (database.accounts.some(account => account.phone === phone)) throw new AuthError('Nomor ini sudah terdaftar. Silakan masuk.', { phone: 'Nomor telepon sudah digunakan.' })
  const account: CustomerAccount = { id: crypto.randomUUID(), name: input.name.trim(), phone, email: input.email.trim().toLowerCase(), emailVerified: false, phoneVerified: false, sessionVersion: 0, ...credentials }
  database.accounts.push(account); save(); signIn(account)
  return account
}
export async function login(phoneInput: string, password: string) {
  const phone = normalizePhone(phoneInput)
  refresh(); limited('login:' + phone, 5, false)
  const account = database.accounts.find(account => account.phone === phone)
  const version = account?.sessionVersion
  const generation = database.generation
  const matches = account?.salt && account.passwordHash ? await hash(password, account.salt) === account.passwordHash : account?.id === 'demo-rina' && password === DEMO_PASSWORD
  refresh()
  const latest = account && getAccount(account.id)
  if (!matches || !latest || latest.sessionVersion !== version || database.generation !== generation) {
    limited('login:' + phone, 5); save()
    throw new AuthError('Nomor telepon atau kata sandi tidak sesuai.')
  }
  database.attempts['login:' + phone] = []; save(); signIn(latest)
}
export function updateIdentity(patch: Pick<CustomerAccount, 'name' | 'email'> & { avatar?: string }) {
  refresh()
  const account = getAccount(customerId() ?? '')
  if (!account) throw new AuthError('Masuk untuk memperbarui profil.')
  const email = patch.email.trim().toLowerCase()
  if (patch.name.trim().length < 2 || email && !validEmail(email)) throw new AuthError('Periksa nama dan email profil.')
  if (email !== account.email) { account.emailVerified = false; database.messages = database.messages.filter(message => message.customerId !== account.id) }
  Object.assign(account, { name: patch.name.trim(), email, avatar: patch.avatar })
  save()
}
export function requestVerification() {
  refresh()
  const account = getAccount(customerId() ?? '')
  if (!account?.email || !validEmail(account.email)) throw new AuthError('Isi email pemulihan di profil terlebih dahulu.')
  limited('verify:' + account.id, 3)
  issueMessage(account, 'verify'); save()
}
function issueMessage(account: CustomerAccount, kind: DemoMessage['kind']) {
  database.messages = database.messages.filter(message => !(message.customerId === account.id && message.kind === kind))
  database.messages.push({ id: crypto.randomUUID(), customerId: account.id, kind, email: account.email, expiresAt: Date.now() + 15 * 60000, used: false })
}
export function requestPasswordReset(phoneInput: string, emailInput: string) {
  const phone = normalizePhone(phoneInput); const email = emailInput.trim().toLowerCase()
  if (!validEmail(email)) throw new AuthError('Periksa email pemulihan.', { email: 'Isi alamat email yang valid.' })
  refresh(); limited('reset:' + phone, 3)
  const account = database.accounts.find(account => account.phone === phone && account.email === email && account.emailVerified)
  if (account) issueMessage(account, 'reset')
  save()
}
export function demoMessages(phoneInput?: string, emailInput?: string) {
  const id = phoneInput ? (() => { try { return database.accounts.find(account => account.phone === normalizePhone(phoneInput) && account.email === emailInput?.trim().toLowerCase())?.id } catch { return undefined } })() : customerId()
  return database.messages.filter(message => message.customerId === id)
}
function validMessage(id: string, kind: DemoMessage['kind']) {
  const message = database.messages.find(message => message.id === id && message.kind === kind && !message.used && message.expiresAt > Date.now())
  const account = message && getAccount(message.customerId)
  if (!message || !account || account.email !== message.email || kind === 'reset' && !account.emailVerified) throw new AuthError('Tautan tidak valid, kedaluwarsa, atau sudah dipakai. Minta tautan baru.')
  return { message, account }
}
export function verifyEmail(id: string) {
  refresh()
  const { message, account } = validMessage(id, 'verify')
  if (account.id !== customerId()) throw new AuthError('Masuk ke akun pemilik email untuk membuka tautan ini.')
  message.used = true; account.emailVerified = true; save()
}
export async function resetPassword(id: string, password: string, confirmation: string) {
  const fields: Record<string, string> = {}
  if (passwordError(password)) fields.password = passwordError(password)
  if (password !== confirmation) fields.confirmation = 'Konfirmasi kata sandi belum sama.'
  if (Object.keys(fields).length) throw new AuthError('Periksa kata sandi baru.', fields)
  refresh(); validMessage(id, 'reset')
  const credentials = await credential(password)
  refresh()
  const { message, account } = validMessage(id, 'reset')
  message.used = true; Object.assign(account, credentials); account.sessionVersion++
  database.messages.forEach(item => { if (item.customerId === account.id && item.kind === 'reset') item.used = true })
  save(); getSession(); emit()
}
export async function changePassword(oldPassword: string, password: string, confirmation: string) {
  refresh()
  const account = getAccount(customerId() ?? '')
  if (!account) throw new AuthError('Masuk untuk mengubah kata sandi.')
  if (passwordError(password)) throw new AuthError('Periksa kata sandi baru.', { password: passwordError(password) })
  if (password !== confirmation) throw new AuthError('Konfirmasi kata sandi belum sama.', { confirmation: 'Konfirmasi kata sandi belum sama.' })
  const version = account.sessionVersion
  const matches = account.salt && account.passwordHash ? await hash(oldPassword, account.salt) === account.passwordHash : account.id === 'demo-rina' && oldPassword === DEMO_PASSWORD
  if (!matches) throw new AuthError('Kata sandi lama tidak sesuai.', { oldPassword: 'Periksa kata sandi lama.' })
  const credentials = await credential(password)
  refresh()
  const latest = getAccount(account.id)
  if (!latest || latest.sessionVersion !== version || customerId() !== account.id) throw new AuthError('Sesi berubah. Masuk kembali untuk melanjutkan.')
  Object.assign(latest, credentials); latest.sessionVersion++
  database.messages.forEach(message => { if (message.customerId === latest.id && message.kind === 'reset') message.used = true })
  // Update this tab before notifying subscribers so it never observes a revoked session.
  signIn(latest); save()
}
export function setLiveCustomerSession(profile: { id: string; name: string; phone: string; email?: string; emailVerified?: boolean }) {
  const existing = database.accounts.find((a) => a.id === profile.id)
  const account: CustomerAccount = {
    id: profile.id,
    name: profile.name || 'Pelanggan LaundryMoe',
    phone: profile.phone || '',
    email: profile.email || '',
    emailVerified: Boolean(profile.emailVerified),
    phoneVerified: false,
    sessionVersion: existing?.sessionVersion ?? 0,
  }
  if (existing) {
    Object.assign(existing, account)
  } else {
    database.accounts.push(account)
  }
  session = { customerId: account.id, version: account.sessionVersion }
  emit()
}
export function clearLiveCustomerSession() {
  session = null
  emit()
}
export function resetAuth() {
  phoneChallenges.clear(); phoneProofs.clear()
  database = seed(); database.generation = crypto.randomUUID(); save(); logout()
  try { localStorage.removeItem(ONBOARDING_KEY); sessionStorage.removeItem('lm-guest-data'); sessionStorage.removeItem('lm-booking-draft:guest') } catch { /* Optional */ }
}
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key !== AUTH_KEY && event.key !== null) return
  if (event.newValue) refresh(); else { database = seed(); phoneChallenges.clear(); phoneProofs.clear() }
  getSession(); emit()
})
