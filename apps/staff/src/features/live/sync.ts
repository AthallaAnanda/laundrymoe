import {
  subscribeSSE,
  type AccessRole as ApiAccessRole,
  type AuditLogEntry as ApiAudit,
  type Branch as ApiBranch,
  type EffectiveAccessResponse,
  type OrderDetail as ApiOrderDetail,
  type OrderSummary as ApiOrderSummary,
  type ReadinessItem as ApiReadiness,
  type RouteBatch as ApiBatch,
  type ServiceItem as ApiService,
  type Slot as ApiSlot,
  type StaffUser as ApiStaffUser,
  type Vehicle as ApiVehicle,
} from '@laundrymoe/api-client'
import type { AccessRole, AccessState, InternalUser, RoleAssignment } from '@laundrymoe/domain/access/types'
import { PICKUP_FEE, services, type Order } from '@laundrymoe/domain/data'
import {
  dayLabel,
  hydrateLivePrototypeState,
  setLivePrototypeMode,
  type Audit,
  type Batch,
  type Master,
  type Role,
  type Slot,
  type Staff,
} from '@laundrymoe/domain/prototype'
import { setLiveBranches, type Branch } from '@laundrymoe/domain/store'
import { staffApi } from './api'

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

function mapBranch(b: ApiBranch): Branch {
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

function mapSlot(s: ApiSlot): Slot {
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
    closed: s.closed,
  }
}

function orderToStage(o: ApiOrderSummary): number {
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

function mapOrder(o: ApiOrderDetail | ApiOrderSummary): Order {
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
  const pickupDayStr = pickupDate ? pickupDate.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }) : ''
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
    customerName: detail.pickupAddress?.recipientName || 'Pelanggan LaundryMoe',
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
    cancelled: o.lifecycle === 'cancelled' ? { reason: 'Pesanan dibatalkan', at: updatedAt, by: 'staff' } : undefined,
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

function buildLiveAccessState(
  me: EffectiveAccessResponse,
  apiUsers: ApiStaffUser[],
  apiRoles: ApiAccessRole[],
): AccessState {
  const usersMap = new Map<string, InternalUser>()
  usersMap.set(me.user.id, {
    id: me.user.id,
    name: me.user.name,
    email: me.user.email || undefined,
    phone: me.user.phoneE164 || undefined,
    active: me.user.active,
  })
  for (const u of apiUsers) {
    usersMap.set(u.id, {
      id: u.id,
      name: u.name,
      email: u.email || undefined,
      phone: u.phone || undefined,
      active: u.active,
    })
  }

  const rolesMap = new Map<string, AccessRole>()
  for (const r of apiRoles ?? []) {
    const slug = r.slug ?? r.templateKey ?? ''
    rolesMap.set(r.id, {
      id: r.id,
      name: r.name,
      description: r.description || slug || r.name,
      permissions: Array.isArray(r.permissions) ? r.permissions : [],
      active: r.active,
      template: slug ? slug.replace(/^builtin-/, '') : undefined,
    })
  }

  const nowIso = new Date().toISOString()
  const assignments: RoleAssignment[] = []

  for (const prov of me.provenance ?? []) {
    const provPerms = Array.isArray(prov.permissions) ? prov.permissions : []
    const existingRole = rolesMap.get(prov.roleId)
    if (!existingRole) {
      rolesMap.set(prov.roleId, {
        id: prov.roleId,
        name: prov.roleName,
        description: prov.roleName,
        permissions: provPerms,
        active: true,
      })
    } else if (existingRole.permissions.length === 0 && provPerms.length > 0) {
      rolesMap.set(prov.roleId, { ...existingRole, permissions: provPerms })
    }
    assignments.push({
      id: prov.assignmentId,
      userId: me.user.id,
      roleId: prov.roleId,
      branchIds: prov.scope === 'global' || !prov.branchId ? ['*'] : [prov.branchId],
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    })
  }

  if (assignments.length === 0) {
    const globalPerms = Array.isArray(me.globalPermissions) ? me.globalPermissions : []
    if (globalPerms.length > 0) {
      const roleId = 'live-global-effective'
      rolesMap.set(roleId, {
        id: roleId,
        name: 'Akses Global Aktif',
        description: 'Izin global dari server',
        permissions: globalPerms,
        active: true,
        template: 'owner',
      })
      assignments.push({
        id: `live-grant-${me.user.id}-global`,
        userId: me.user.id,
        roleId,
        branchIds: ['*'],
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
    }
    for (const scope of me.branchScopes ?? []) {
      const roleId = `live-branch-${scope.branchId}`
      rolesMap.set(roleId, {
        id: roleId,
        name: `Akses ${scope.branchName}`,
        description: 'Izin cabang dari server',
        permissions: Array.isArray(scope.permissions) ? scope.permissions : [],
        active: true,
      })
      assignments.push({
        id: `live-grant-${me.user.id}-${scope.branchId}`,
        userId: me.user.id,
        roleId,
        branchIds: [scope.branchId],
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
    }
  }

  return {
    version: me.accessRevision || 1,
    users: Array.from(usersMap.values()),
    roles: Array.from(rolesMap.values()),
    assignments,
  }
}

export function resolveStaffRoleFromAccess(access: EffectiveAccessResponse): Exclude<Role, 'customer'> {
  const all = new Set([
    ...access.globalPermissions,
    ...access.branchScopes.flatMap((s) => s.permissions),
  ])
  if (all.has('branches.create') || all.has('roles.create')) return 'owner'
  if (all.has('monitoring.read') && !all.has('orders.read')) return 'system'
  if (all.has('visits.read') && !all.has('orders.read')) return 'courier'
  if (all.has('dispatch.create') || all.has('invoices.read')) return 'admin'
  return 'operator'
}

export async function syncLiveStaffWorkspace(accessInput?: EffectiveAccessResponse): Promise<{
  access: EffectiveAccessResponse
  defaultBranchId: string
}> {
  setLivePrototypeMode(true)
  const access = accessInput ?? (await staffApi.getStaffMyAccess())

  const [
    apiBranches,
    orderSummaries,
    apiServices,
    apiVehicles,
    apiUsers,
    apiRoles,
    apiBatches,
    apiAudits,
    apiReadiness,
  ] = await Promise.all([
    staffApi.listStaffBranches().catch(() => [] as ApiBranch[]),
    staffApi.listStaffOrders().catch(() => [] as ApiOrderSummary[]),
    staffApi.listStaffServices().catch(() => [] as ApiService[]),
    staffApi.listVehicles().catch(() => [] as ApiVehicle[]),
    staffApi.listStaffUsers().catch(() => [] as ApiStaffUser[]),
    staffApi.listStaffRoles().catch(() => [] as ApiAccessRole[]),
    staffApi.listDispatchBatches().catch(() => [] as ApiBatch[]),
    staffApi.listAuditLogs().catch(() => [] as ApiAudit[]),
    staffApi.listReadiness().catch(() => [] as ApiReadiness[]),
  ])

  for (const svc of apiServices) {
    serviceUuidToCode.set(svc.id, svc.code)
  }

  const mappedBranches = apiBranches.map(mapBranch)
  if (mappedBranches.length) {
    setLiveBranches(mappedBranches)
  }

  const [orderDetails, slotLists] = await Promise.all([
    Promise.all(orderSummaries.slice(0, 50).map((o) => staffApi.getStaffOrder(o.id).catch(() => o))),
    Promise.all(apiBranches.map((b) => staffApi.listSlots(b.id).catch(() => [] as ApiSlot[]))),
  ])

  const liveAccess = buildLiveAccessState(access, apiUsers, apiRoles)
  const primaryBranchId = mappedBranches[0]?.id ?? access.branchScopes[0]?.branchId ?? 'all'

  const staffList: Staff[] = liveAccess.users.map((u) => ({
    id: u.id,
    name: u.name,
    role: u.id === access.user.id ? resolveStaffRoleFromAccess(access) : 'operator',
    branchId: primaryBranchId,
    active: u.active,
    phone: u.phone,
  }))

  const batches: Batch[] = (apiBatches ?? []).map((b) => {
    const stops = Array.isArray(b.stops) ? b.stops : []
    return {
      id: b.id,
      branchId: b.branchId,
      slotId: b.slotId,
      courier: b.courierId,
      vehicle: b.courierName || 'Armada Cabang',
      orderIds: stops.map((s) => s.orderId),
      completedOrderIds: stops.filter((s) => s.state === 'succeeded').map((s) => s.orderId),
      locked: b.state === 'locked' || b.state === 'departed' || b.state === 'completed',
      departed: b.state === 'departed' || b.state === 'completed',
    }
  })

  const masters: Master[] = [
    ...apiServices.map((s) => ({
      id: s.id,
      group: 'Layanan & tarif',
      name: s.name,
      value: `${s.branchPriceIdr ?? 0}/${s.unit}`,
      active: s.active,
    })),
    ...mappedBranches.map((b) => ({
      id: b.id,
      group: 'Cabang & cakupan',
      name: b.name,
      value: `${b.radiusKm} km · ${b.hours}`,
      active: true,
    })),
    ...apiVehicles.map((v) => ({
      id: v.id,
      group: 'Armada',
      name: `${v.name} · ${v.plateNumber || v.code}`,
      value: `${v.maxUnits} unit · ${v.maxStops} stop`,
      active: v.active,
    })),
  ]

  const audit: Audit[] = apiAudits.map((a) => ({
    id: a.id,
    at: a.createdAt,
    actor: a.actorName,
    branchId: a.branchId ?? 'global',
    action: a.action,
    target: `${a.entityType}:${a.entityId ?? ''}`,
  }))

  const checks: Record<string, boolean> = {}
  for (const item of apiReadiness) {
    checks[item.code] = item.status === 'passed'
  }

  hydrateLivePrototypeState({
    access: liveAccess,
    orders: orderDetails.map(mapOrder),
    slots: slotLists.flat().map(mapSlot),
    batches,
    staff: staffList,
    masters,
    audit,
    checks,
  })

  return {
    access,
    defaultBranchId: primaryBranchId,
  }
}

export function subscribeLiveStaffEvents(onRefresh?: () => void): () => void {
  return subscribeSSE('/api/v1/staff/events/stream', () => {
    void syncLiveStaffWorkspace()
      .then(() => onRefresh?.())
      .catch(() => undefined)
  })
}
