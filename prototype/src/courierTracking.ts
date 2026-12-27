import { useSyncExternalStore } from 'react'

/** Prototype transport: sync GPS updates between tabs on the same origin.
 * A production transport must publish and authorize these updates per assigned visit.
 * Visit IDs include the leg so pickup coordinates cannot be reused for delivery.
 */

export type CourierPosition = {
  courierId: string
  sessionId: string
  visitIds: string[]
  lat: number
  lng: number
  accuracy: number
  updatedAt: number
  sharing: boolean
}

const KEY = 'lm-courier-locations-v1'
type Locations = Record<string, CourierPosition>
function read(): Locations {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([, item]) => {
      const position = item as CourierPosition
      return position && Array.isArray(position.visitIds) && Number.isFinite(position.lat) && Math.abs(position.lat) <= 90 && Number.isFinite(position.lng) && Math.abs(position.lng) <= 180 && Number.isFinite(position.updatedAt)
    })) as Locations
  } catch { return {} }
}
let locations = read()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(listener => listener())
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key !== KEY && event.key !== null) return
  locations = read()
  emit()
})

export function publishCourierPosition(position: CourierPosition) {
  locations = { ...read(), [position.courierId]: position }
  try { localStorage.setItem(KEY, JSON.stringify(locations)) } catch { /* Current tab remains available. */ }
  emit()
}

export function stopCourierSharing(courierId: string, sessionId: string) {
  const position = locations[courierId]
  if (position?.sessionId === sessionId) publishCourierPosition({ ...position, sharing: false })
}

export function clearCourierPositions() {
  locations = {}
  try { localStorage.removeItem(KEY) } catch { /* Session state is still cleared. */ }
  emit()
}

export function getCourierPosition(courierId?: string, visitId?: string) {
  const position = courierId ? locations[courierId] : undefined
  return position && (!visitId || position.visitIds.includes(visitId)) ? position : undefined
}

export function useCourierPosition(courierId?: string, visitId?: string) {
  return useSyncExternalStore(
    listener => { listeners.add(listener); return () => { listeners.delete(listener) } },
    () => getCourierPosition(courierId, visitId),
  )
}

export const isPositionLive = (position: CourierPosition | undefined, now = Date.now()) => !!position?.sharing && now - position.updatedAt < 90_000 && now >= position.updatedAt
