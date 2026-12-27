import { createLaundryMoeClient, type LaundryMoeClient } from './client.ts'

export type SessionAudience = 'customer' | 'staff'

function csrfStorageKey(audience: SessionAudience): string {
  return audience === 'staff' ? 'lm-csrf-staff' : 'lm-csrf-customer'
}

export function readStoredCsrf(audience: SessionAudience): string | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(csrfStorageKey(audience)) : null
  } catch {
    return null
  }
}

export function writeStoredCsrf(audience: SessionAudience, token: string | null): void {
  try {
    if (typeof sessionStorage === 'undefined') return
    if (token) sessionStorage.setItem(csrfStorageKey(audience), token)
    else sessionStorage.removeItem(csrfStorageKey(audience))
  } catch {
    // Ignore storage restriction in private browsing.
  }
}

export function createBrowserClient(audience: SessionAudience, baseUrl = ''): LaundryMoeClient {
  return createLaundryMoeClient({
    baseUrl,
    getCsrfToken: () => readStoredCsrf(audience),
    onCsrfToken: (token) => writeStoredCsrf(audience, token),
  })
}

export interface LiveSSEMessage {
  id: string
  eventType: string
  data: unknown
}

export function subscribeSSE(
  url: string,
  onMessage: (msg: LiveSSEMessage) => void,
  onError?: (err: Event) => void,
): () => void {
  if (typeof EventSource === 'undefined') return () => {}
  const es = new EventSource(url, { withCredentials: true })
  const handle = (ev: MessageEvent) => {
    let parsed: unknown = ev.data
    try {
      parsed = JSON.parse(String(ev.data))
    } catch {
      // Keep raw string if non-JSON.
    }
    onMessage({ id: ev.lastEventId ?? '', eventType: ev.type, data: parsed })
  }
  es.onmessage = handle
  for (const eventName of [
    'OrderConfirmed',
    'PickupCompleted',
    'IntakeReceived',
    'InspectionFinalized',
    'JobTransitioned',
    'AllLinesPacked',
    'ReceiptVerified',
    'DeliveryEntitlementExpired',
    'DeliveryScheduled',
    'HandedOver',
    'OrderCancelled',
  ]) {
    es.addEventListener(eventName, handle as EventListener)
  }
  if (onError) es.onerror = onError
  return () => es.close()
}
