import {
  ApiError,
  subscribeSSE,
  type Address as ApiAddress,
  type Branch as ApiBranch,
  type CustomerProfile as ApiCustomerProfile,
  type NotificationItem as ApiNotification,
  type OrderDetail as ApiOrderDetail,
  type OrderSummary as ApiOrderSummary,
  type Slot as ApiSlot,
} from '@laundrymoe/api-client'
import { clearLiveCustomerSession, setLiveCustomerSession } from '@laundrymoe/domain/auth'
import { PICKUP_FEE, services, type Address, type Order } from '@laundrymoe/domain/data'
import {
  dayLabel,
  getPrototypeState,
  hydrateLivePrototypeState,
  setLivePrototypeMode,
  type Slot,
} from '@laundrymoe/domain/prototype'
import { hydrateLiveCustomerStore, setLiveBranches, type Branch, type Notif } from '@laundrymoe/domain/store'
import { customerApi } from './api'

const DEFAULT_POLICY_VERSION_ID = '01900000-0000-7000-8000-000000000100'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const serviceCodeToUuid = new Map<string, string>()
const serviceUuidToCode = new Map<string, string>()

type WireOrderDetail = ApiOrderDetail & {
  pickupHandoverMode?: 'direct' | 'deposit' | 'unattended'
  customerNote?: string
  etaAt?: string | null
  readyAt?: string | null
  deliveryPaymentDeadline?: string | null
  handedOverAt?: string | null
  updatedAt?: string
  pickupAddress?: {
    sourceAddressId?: string | null
    label: string
    addressLine: string
    landmarkNote?: string
    instructions?: string
    recipientName: string
    recipientPhone: string
    location?: { lat: number; lng: number } | null
  } | null
  lines?: {
    serviceId: string
    serviceName: string
    unit: string
    unitPriceIdr: number
    estimatedQty?: number | null
    finalQty?: number | null
  }[]
  jobs?: {
    serviceId: string
    status: 'queued' | 'working' | 'qc' | 'rework' | 'packed'
    reworkCount: number
    updatedAt?: string
  }[]
}

export function mapApiBranch(b: ApiBranch): Branch {
  return {
    id: b.id,
    code: b.code,
    name: b.name,
    address: b.addressText,
    hours: '08.00–20.00 WIB',
    phone: b.phone || '',
    lat: b.location.lat,
    lng: b.location.lng,
    radiusKm: Math.max(1, Math.round(((b.radiusMeters ?? 5000) / 1000) * 10) / 10),
    priority: b.priority,
    services: ['Kiloan', 'Satuan', 'Sepatu', 'Bed cover'],
  }
}

export function mapApiSlot(s: ApiSlot): Slot {
  const day = s.serviceDate.slice(0, 10)
  const startMatch = s.label.match(/^(\d{1,2})/)
  const start = startMatch ? Number(startMatch[1]) : 10
  return {
    id: s.id,
    branchId: s.branchId,
    day,
    start,
    label: s.label.replace(/\s*WIB$/i, ''),
    maxStops: s.maxStops,
    maxUnits: s.maxUnits,
    closed: s.closed || !s.available,
  }
}

export function mapApiAddress(a: ApiAddress): Address {
  return {
    id: a.id,
    label: a.label,
    line: a.addressLine,
    note: a.landmarkNote || '',
    contact: [a.recipientName, a.recipientPhone].filter(Boolean).join(', '),
    kind: a.kind,
    recipientName: a.recipientName,
    recipientPhone: a.recipientPhone,
    lat: a.location?.lat,
    lng: a.location?.lng,
    verify: a.verificationStatus === 'verified' ? undefined : 'pending',
  }
}

export function orderToStage(o: ApiOrderSummary): number {
  if (o.lifecycle === 'completed') return 9
  if (o.lifecycle === 'confirmed') return 0
  if (typeof o.customerPhase === 'number' && o.customerPhase >= 0) {
    return Math.min(9, o.customerPhase)
  }
  switch (o.handoverStatus) {
    case 'out_for_delivery':
      return 8
    case 'ready_unpaid':
    case 'ready_for_delivery':
    case 'ready_for_branch_pickup':
    case 'scheduled':
    case 'self_pickup_required':
      return 7
    case 'handed_over':
      return 9
    default:
      return o.pricingStatus === 'finalized' ? 4 : 1
  }
}

export function mapApiOrderDetail(o: ApiOrderDetail | ApiOrderSummary, customerProfileName = 'Pelanggan'): Order {
  const detail = o as WireOrderDetail
  const pickupSnap = detail.pickupAddress
    ? {
        id: detail.pickupAddress.sourceAddressId ?? o.id,
        label: detail.pickupAddress.label,
        line: detail.pickupAddress.addressLine,
        note: detail.pickupAddress.landmarkNote ?? detail.pickupAddress.instructions ?? '',
        contact: [detail.pickupAddress.recipientName, detail.pickupAddress.recipientPhone].filter(Boolean).join(', '),
        recipientName: detail.pickupAddress.recipientName,
        recipientPhone: detail.pickupAddress.recipientPhone,
        lat: detail.pickupAddress.location?.lat,
        lng: detail.pickupAddress.location?.lng,
      }
    : undefined

  const lines = detail.lines ?? []
  const serviceIds = lines.length
    ? Array.from(
        new Set(
          lines.map((l) => {
            const byUuid = serviceUuidToCode.get(l.serviceId)
            if (byUuid) return byUuid
            const byName = services.find((s) => s.name.toLowerCase() === l.serviceName.toLowerCase())
            return byName?.id ?? 'cks'
          }),
        ),
      )
    : ['cks']

  const estimate = lines.length
    ? [
        ...lines.map((l) => ({
          label: l.serviceName,
          qty: l.estimatedQty ?? 1,
          unit: l.unit,
          price: l.unitPriceIdr,
        })),
        { label: o.returnMethod === 'delivery' ? 'Jemput & antar' : 'Jemput', qty: 1, unit: '', price: PICKUP_FEE },
      ]
    : [{ label: 'Cuci Kering Setrika', qty: 3, unit: 'kg', price: 10000 }]

  const finalLines =
    o.pricingStatus === 'finalized' && lines.length
      ? [
          ...lines.map((l) => ({
            label: l.serviceName,
            qty: l.finalQty ?? l.estimatedQty ?? 1,
            unit: l.unit,
            price: l.unitPriceIdr,
          })),
          { label: o.returnMethod === 'delivery' ? 'Jemput & antar' : 'Jemput', qty: 1, unit: '', price: PICKUP_FEE },
        ]
      : undefined

  const created = new Date(o.createdAt)
  const pickupDate = o.pickupAt ? new Date(o.pickupAt) : null
  const pickupDayStr = pickupDate
    ? pickupDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
    : ''
  const pickupHour = pickupDate
    ? Number(pickupDate.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }))
    : 10
  const pickupSlotLabel = pickupDayStr
    ? `${dayLabel(pickupDayStr)}, ${String(pickupHour).padStart(2, '0')}.00–${String(pickupHour + 2).padStart(2, '0')}.00`
    : 'Menunggu jadwal'

  const updatedAt = detail.updatedAt ?? o.createdAt

  return {
    id: o.id,
    code: o.publicNumber,
    createdAt: Number.isNaN(created.getTime())
      ? o.createdAt
      : created.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    branchId: o.branchId,
    customerId: o.customerId,
    customerName: customerProfileName,
    addressId: pickupSnap?.id ?? '',
    addressSnapshot: pickupSnap,
    returnAddressSnapshot: pickupSnap,
    serviceIds,
    bags: o.bagCount,
    handover: detail.pickupHandoverMode ?? 'direct',
    note: detail.customerNote || undefined,
    pickupSlot: pickupSlotLabel,
    pickupAt: o.pickupAt ?? undefined,
    returnMethod: o.returnMethod,
    stage: orderToStage(o),
    pricing: o.pricingStatus === 'finalized' ? 'finalized' : 'estimated',
    payment: o.paymentStatus,
    estimate,
    final: finalLines,
    eta: detail.etaAt
      ? new Date(detail.etaAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' WIB'
      : 'Diperbarui setelah inspeksi',
    readyAt: detail.readyAt ?? undefined,
    deliveryPaymentDeadline: detail.deliveryPaymentDeadline ?? undefined,
    handedOverAt: detail.handedOverAt ?? undefined,
    deliveryEligibilityLost: o.deliveryEligibilityLost || o.handoverStatus === 'self_pickup_required',
    cancelled: o.lifecycle === 'cancelled'
      ? { reason: 'Pesanan dibatalkan', at: updatedAt, by: 'customer' }
      : undefined,
    custody: {
      holder: o.custodyHolder,
      at: updatedAt,
      by: 'Sistem LaundryMoe',
    },
    containers: detail.containers?.map((c) => ({
      id: c.id,
      code: c.code,
      kind: c.kind,
      sequence: c.sequenceNo,
    })),
    jobs: detail.jobs?.map((j) => ({
      serviceId: serviceUuidToCode.get(j.serviceId) ?? 'cks',
      status: j.status,
      reworks: j.reworkCount,
      updatedAt: j.updatedAt,
    })),
  }
}

function mapApiNotif(n: ApiNotification): Notif {
  const created = new Date(n.createdAt)
  const time = Number.isNaN(created.getTime())
    ? ''
    : created.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })
  const key = n.eventKey.toLowerCase()
  const kind: Notif['kind'] = key.includes('payment') || key.includes('receipt')
    ? 'payment'
    : key.includes('claim') || key.includes('refund')
      ? 'claim'
      : key.includes('price') || key.includes('inspection')
        ? 'price'
        : key.includes('promo')
          ? 'promo'
          : 'status'
  const orderMatch = n.deepLink.match(/orders\/([0-9a-f-]{36})/i)
  return {
    id: n.id,
    kind,
    title: n.title,
    body: n.body,
    time,
    orderId: orderMatch?.[1],
    read: Boolean(n.readAt),
  }
}

export async function syncLivePublicCatalogAndSlots(): Promise<void> {
  const apiBranches = await customerApi.listPublicBranches()
  const mappedBranches = apiBranches.map(mapApiBranch)
  if (mappedBranches.length) {
    setLiveBranches(mappedBranches)
  }

  const primaryBranch = apiBranches[0]
  if (primaryBranch) {
    const catalog = await customerApi.getCatalog(primaryBranch.id)
    for (const item of catalog) {
      serviceCodeToUuid.set(item.code, item.id)
      serviceUuidToCode.set(item.id, item.code)
    }
  }

  const slotLists = await Promise.all(
    apiBranches.map((b) => customerApi.listSlots(b.id).catch(() => [] as ApiSlot[])),
  )
  const allSlots = slotLists.flat().map(mapApiSlot)
  hydrateLivePrototypeState({ slots: allSlots })
}

export async function syncLiveCustomerAuthedData(profile?: ApiCustomerProfile): Promise<void> {
  const me = profile ?? (await customerApi.getCustomerMe())
  setLiveCustomerSession({
    id: me.id,
    name: me.name || 'Pelanggan LaundryMoe',
    phone: me.phoneE164 || '',
    email: me.email || '',
    emailVerified: Boolean(me.email),
  })

  const [apiAddresses, orderSummaries, apiNotifs] = await Promise.all([
    customerApi.listAddresses().catch(() => [] as ApiAddress[]),
    customerApi.listCustomerOrders().catch(() => [] as ApiOrderSummary[]),
    customerApi.listNotifications().catch(() => [] as ApiNotification[]),
  ])

  const orderDetails = await Promise.all(
    orderSummaries.slice(0, 30).map((s) => customerApi.getCustomerOrder(s.id).catch(() => s)),
  )

  hydrateLiveCustomerStore(me.id, {
    addresses: apiAddresses.map(mapApiAddress),
    notifs: apiNotifs.map(mapApiNotif),
    profile: {
      name: me.name || 'Pelanggan LaundryMoe',
      phone: me.phoneE164 || '',
      email: me.email || '',
      emailVerified: Boolean(me.email),
    },
  })

  hydrateLivePrototypeState({
    orders: orderDetails.map((d) => mapApiOrderDetail(d, me.name || 'Pelanggan')),
  })
}

export async function bootstrapLiveCustomer(): Promise<{ authenticated: boolean; error?: string }> {
  setLivePrototypeMode(true)
  try {
    await syncLivePublicCatalogAndSlots()
  } catch (err) {
    return {
      authenticated: false,
      error: err instanceof Error ? err.message : 'Gagal terhubung ke server API LaundryMoe (:8080).',
    }
  }

  try {
    const me = await customerApi.getCustomerMe()
    await syncLiveCustomerAuthedData(me)
    return { authenticated: true }
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      clearLiveCustomerSession()
      hydrateLivePrototypeState({ orders: [] })
      return { authenticated: false }
    }
    return { authenticated: false }
  }
}

export async function saveLiveCustomerAddress(addr: Address): Promise<Address> {
  const payload = {
    label: addr.label || 'Rumah',
    kind: addr.kind ?? 'house',
    addressLine: addr.line || addr.street || 'Surabaya',
    landmarkNote: addr.note || '',
    recipientName: addr.recipientName || addr.contact.split(',')[0]?.trim() || 'Pelanggan',
    recipientPhone: addr.recipientPhone || addr.contact.split(',')[1]?.trim() || '081234567890',
    location: addr.lat != null && addr.lng != null ? { lat: addr.lat, lng: addr.lng } : null,
  }

  const saved = UUID_RE.test(addr.id)
    ? await customerApi.updateAddress(addr.id, { ...payload, expectedVersion: 1 }).catch(() => customerApi.createAddress(payload))
    : await customerApi.createAddress(payload)

  await syncLiveCustomerAuthedData().catch(() => undefined)
  return mapApiAddress(saved)
}

export async function createLiveCustomerOrder(order: Order, slotId: string): Promise<Order> {
  let pickupAddressId = order.addressId
  if (!UUID_RE.test(pickupAddressId) && order.addressSnapshot) {
    const saved = await saveLiveCustomerAddress(order.addressSnapshot)
    pickupAddressId = saved.id
  }

  if (serviceCodeToUuid.size === 0) {
    await syncLivePublicCatalogAndSlots()
  }

  const requestedLines = order.serviceIds.map((code) => {
    const serviceUuid = serviceCodeToUuid.get(code) ?? Array.from(serviceCodeToUuid.values())[0]
    const svc = services.find((s) => s.id === code)
    const estLine = order.estimate.find((l) => l.label === svc?.name)
    return {
      serviceId: serviceUuid,
      estimatedQty: estLine?.qty && estLine.qty > 0 ? estLine.qty : undefined,
    }
  })

  const created = await customerApi.createOrder(
    {
      pickupAddressId,
      pickupSlotId: slotId,
      requestedLines,
      bagCount: order.bags,
      pickupHandoverMode: order.handover ?? 'direct',
      returnMethod: order.returnMethod,
      customerNote: order.note,
      promoCode: order.promo?.code ?? null,
      acceptedPolicyVersionId: DEFAULT_POLICY_VERSION_ID,
    },
    `web-order-${order.id}`,
  )

  await Promise.all([syncLiveCustomerAuthedData(), syncLivePublicCatalogAndSlots()])
  const synced = getPrototypeState().orders.find((o) => o.id === created.id)
  return synced ?? mapApiOrderDetail(created, order.customerName)
}

export async function updateLiveCustomerOrder(next: Order, prev?: Order): Promise<void> {
  if (next.cancelled && !prev?.cancelled) {
    await customerApi.cancelCustomerOrder(next.id, { reason: next.cancelled.reason, expectedVersion: 1 })
  } else if (prev && next.returnMethod !== prev.returnMethod) {
    await customerApi.updateOrderHandoverPreference(next.id, {
      returnMethod: next.returnMethod,
      expectedVersion: 1,
    })
  }
  await syncLiveCustomerAuthedData()
}

export async function logoutLiveCustomer(): Promise<void> {
  try {
    await customerApi.logoutCustomer()
  } catch {
    /* ignore */
  }
  clearLiveCustomerSession()
  hydrateLivePrototypeState({ orders: [] })
}

export function subscribeLiveCustomerEvents(): () => void {
  return subscribeSSE('/api/v1/events/stream', () => {
    void syncLiveCustomerAuthedData().catch(() => undefined)
  })
}
