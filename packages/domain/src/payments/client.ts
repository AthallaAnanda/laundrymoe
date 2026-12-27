import type { BillingSnapshot, Checkout, InspectionRequest, Invoice, PaymentSnapshot } from './contracts'

export const PAYMENT_UNAVAILABLE = 'Pembayaran online belum tersedia. Coba lagi nanti.'
export class PaymentApiError extends Error {
  constructor(public code: string, message = PAYMENT_UNAVAILABLE) { super(message) }
}
const iso = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value))
export function validCheckout(value: unknown): value is Checkout {
  const item = value as Checkout | undefined
  if (!item || typeof item.id !== 'string' || !item.id || typeof item.invoiceId !== 'string' || !item.invoiceId || !['pending', 'succeeded', 'failed', 'expired'].includes(item.status) || !iso(item.expiresAt)) return false
  if (item.url != null) {
    try { const url = new URL(item.url); if (url.protocol !== 'https:' || !(url.hostname === 'doku.com' || url.hostname.endsWith('.doku.com')) || url.username || url.password) return false } catch { return false }
  }
  return item.status !== 'pending' || !!item.url
}
export function validPaymentSnapshot(value: unknown): value is PaymentSnapshot {
  const item = value as PaymentSnapshot | undefined
  return !!item && typeof item.orderId === 'string' && !!item.orderId && typeof item.invoiceId === 'string' && !!item.invoiceId
    && item.source === 'doku' && ['unpaid', 'pending', 'paid'].includes(item.payment) && iso(item.serverTime)
    && typeof item.deliveryEligibilityLost === 'boolean' && (item.readyAt === undefined || iso(item.readyAt)) && (item.deliveryPaymentDeadline === undefined || iso(item.deliveryPaymentDeadline))
    && (item.checkout === undefined || validCheckout(item.checkout) && item.checkout.invoiceId === item.invoiceId)
    && (item.payment !== 'paid' || iso(item.paidAt) && Date.parse(item.paidAt) <= Date.parse(item.serverTime)
      && Number.isSafeInteger(item.amount) && item.amount! >= 0 && typeof item.reference === 'string' && !!item.reference && typeof item.method === 'string' && !!item.method)
}
export function validInvoice(value: unknown): value is Invoice {
  const item = value as Invoice | undefined
  if (!item || typeof item.id !== 'string' || !item.id || typeof item.number !== 'string' || !item.number || !iso(item.issuedAt) || item.currency !== 'IDR' || !Array.isArray(item.lines) || !item.lines.length) return false
  if (!item.lines.every(line => !!line && typeof line.label === 'string' && typeof line.unit === 'string' && Number.isFinite(line.qty) && line.qty > 0 && Number.isSafeInteger(line.price) && line.price >= 0)) return false
  const subtotal = item.lines.reduce((sum, line) => sum + Math.round(line.qty * line.price), 0)
  return [item.subtotal, item.discount, item.total].every(Number.isSafeInteger) && item.subtotal === subtotal && item.discount >= 0 && item.discount <= subtotal && item.total === subtotal - item.discount
}
export function validBillingSnapshot(value: unknown): value is BillingSnapshot {
  const item = value as BillingSnapshot | undefined
  return !!item && typeof item.orderId === 'string' && !!item.orderId && [5, 6].includes(item.stage) && item.pricing === 'finalized'
    && validInvoice(item.invoice) && ['unpaid', 'pending', 'paid'].includes(item.payment)
    && (item.stage !== 6 || iso(item.readyAt) && iso(item.deliveryPaymentDeadline)
      && Date.parse(item.deliveryPaymentDeadline) - Date.parse(item.readyAt) === 24 * 3600000)
}

export function createPaymentsClient(baseUrl?: string, fetcher: typeof fetch = globalThis.fetch) {
  const base = baseUrl?.trim().replace(/\/$/, '')
  async function request<T>(path: string, guard: (value: unknown) => value is T, signal?: AbortSignal, idempotencyKey?: string, body?: unknown): Promise<T> {
    if (!base) throw new PaymentApiError('NOT_CONFIGURED')
    let response: Response
    try {
      const csrf = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('lm-csrf-customer') || sessionStorage.getItem('lm-csrf-staff') : null
      response = await fetcher(`${base}${path}`, { method: idempotencyKey ? 'POST' : 'GET', credentials: 'include', signal,
        headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}), ...(csrf && idempotencyKey ? { 'X-CSRF-Token': csrf } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}) })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error
      throw new PaymentApiError('NETWORK_ERROR', 'Koneksi pembayaran terputus. Coba lagi tanpa membuat pembayaran baru.')
    }
    if (!response.ok) throw new PaymentApiError(`HTTP_${response.status}`, response.status === 409 ? 'Status tagihan berubah. Muat ulang pesanan sebelum membayar.' : PAYMENT_UNAVAILABLE)
    let result: unknown
    try { result = await response.json() } catch { throw new PaymentApiError('INVALID_RESPONSE') }
    if (!guard(result)) throw new PaymentApiError('INVALID_RESPONSE')
    return result
  }
  const orderPath = (id: string) => `/orders/${encodeURIComponent(id)}`
  return {
    configured: !!base,
    getInvoice: (id: string, signal?: AbortSignal) => request(`${orderPath(id)}/invoice`, validInvoice, signal),
    getPayment: (id: string, signal?: AbortSignal) => request(`${orderPath(id)}/payment`, validPaymentSnapshot, signal),
    finalizeInspection: (id: string, input: InspectionRequest, key: string, signal?: AbortSignal) => {
      if (!key.trim()) throw new PaymentApiError('MISSING_IDEMPOTENCY_KEY')
      return request(`${orderPath(id)}/finalize-inspection`, validBillingSnapshot, signal, key, input)
    },
    markReady: (id: string, key: string, signal?: AbortSignal) => {
      if (!key.trim()) throw new PaymentApiError('MISSING_IDEMPOTENCY_KEY')
      return request(`${orderPath(id)}/ready`, validBillingSnapshot, signal, key)
    },
    createCheckout: (id: string, key: string, signal?: AbortSignal) => {
      if (!key.trim()) throw new PaymentApiError('MISSING_IDEMPOTENCY_KEY')
      return request(`${orderPath(id)}/checkout`, validCheckout, signal, key)
    },
  }
}

export const paymentsClient = createPaymentsClient(import.meta.env?.VITE_PAYMENT_API_BASE_URL)
