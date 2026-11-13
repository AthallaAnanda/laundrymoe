export const BOOKING_FLOW_VERSION = 2
export const BOOKING_STEPS = ['Alamat', 'Layanan', 'Penjemputan', 'Ringkasan'] as const
export const BOOKING_REVIEW_STEP = 3
export type PickupSection = 'schedule' | 'handover' | 'return' | 'repeat'

/** Version the step index: legacy index 3 is schedule, current index 3 is review. */
export function migrateBookingDraft(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const draft = value as Record<string, unknown>
  if (!Object.keys(draft).length) return {}
  const index = Number(draft._step ?? 0)
  const current = draft._flowVersion === BOOKING_FLOW_VERSION
  const valid = Number.isInteger(index) && index >= 0 && index <= (current ? BOOKING_REVIEW_STEP : 4)
  const step = valid ? current ? index : [0, 1, 2, 2, 3][index] : 0
  const editing = draft._editingCheckout === true && (step === 1 || step === 2)
  const section = ['schedule', 'handover', 'return', 'repeat'].includes(String(draft._pickupSection))
    ? draft._pickupSection
    : !current && editing && index === 2 ? 'handover' : 'schedule'
  return { ...draft, _flowVersion: BOOKING_FLOW_VERSION, _step: step, _editingCheckout: editing, _pickupSection: section }
}
