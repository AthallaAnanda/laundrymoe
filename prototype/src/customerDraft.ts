import { customerId } from './auth'
import { BOOKING_FLOW_VERSION, BOOKING_REVIEW_STEP, migrateBookingDraft } from './bookingFlow'
const key = (id = customerId()) => `lm-booking-draft:${id ?? 'guest'}`
const storage = (id = customerId()) => id ? localStorage : sessionStorage
export function readBookingDraft(): Record<string, unknown> {
  try { return migrateBookingDraft(JSON.parse(storage().getItem(key()) ?? '{}')) } catch { return {} }
}
export function saveBookingDraft(draft: unknown, step: number, photo = '') {
  try { storage().setItem(key(), JSON.stringify(migrateBookingDraft({ ...(draft as object), _flowVersion: BOOKING_FLOW_VERSION, _step: step, _photo: photo }))) } catch { /* Draft remains in memory */ }
}
export function clearBookingDraft() { try { storage().removeItem(key()) } catch { /* Optional */ } }
export function guestBookingDraft() {
  try { return migrateBookingDraft(JSON.parse(sessionStorage.getItem(key(null)) ?? '{}')) } catch { return {} }
}
export function transferGuestDraft(addresses: unknown[] = []) {
  if (!customerId()) return
  const draft = guestBookingDraft()
  if (!Object.keys(draft).length) return
  // Confirmation and eligibility are checked again after authentication.
  saveBookingDraft({ ...draft, _addresses: addresses, _editingCheckout: false }, BOOKING_REVIEW_STEP, String(draft._photo ?? ''))
  try { sessionStorage.removeItem(key(null)) } catch { /* Optional */ }
}
