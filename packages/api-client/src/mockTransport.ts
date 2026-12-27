// In-memory mock fetch transport implementing F1 Auth, RBAC, and Branch CRUD + Radius/Polygon Coverage.
// Serves as the parallel frontend development / MSW backing bridge until Go endpoints are live.
import type {
  Address,
  BillingSnapshot,
  Branch,
  BranchCoverageVersion,
  Checkout,
  Claim,
  CoverageType,
  CreateAddressInput,
  CreateBranchInput,
  CreateOrderInput,
  GeoMultiPolygon,
  GeoPoint,
  InspectionRequest,
  Invoice,
  MediaObject,
  NotificationItem,
  OrderDetail,
  PaymentSnapshot,
  PriceLine,
  Refund,
  RouteBatch,
  ServiceItem,
  Slot,
  UpdateBranchCoverageInput,
  UpdateBranchInput,
} from './types.ts'

function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)))
}

function pointInRing(pt: GeoPoint, ring: number[][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    const intersect = yi > pt.lat !== yj > pt.lat && pt.lng < ((xj - xi) * (pt.lat - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function pointInMultiPolygon(pt: GeoPoint, mp: GeoMultiPolygon): boolean {
  return mp.coordinates.some((poly) => poly.length > 0 && pointInRing(pt, poly[0]))
}

function branchCovers(b: Pick<Branch, 'location' | 'coverageType' | 'radiusMeters' | 'coverage'>, pt: GeoPoint): boolean {
  if (b.coverageType === 'radius') {
    return b.radiusMeters != null && haversineMeters(b.location, pt) <= b.radiusMeters
  }
  return b.coverage != null && pointInMultiPolygon(pt, b.coverage)
}

function jsonResponse(status: number, body?: unknown): Response {
  if (status === 204) return new Response(null, { status })
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}

export function createMockTransport() {
  let seq = 1
  const nextId = (prefix: string) => `01900000-0000-7000-8000-${String(seq++).padStart(12, '0')}-${prefix}`.slice(0, 36)
  const bootIso = new Date().toISOString()

  const branches: Branch[] = [
    {
      id: '01900000-0000-7000-8000-000000000201',
      code: 'SBY-PUSAT',
      name: 'LaundryMoe Surabaya Pusat',
      timezone: 'Asia/Jakarta',
      addressText: 'Tegalsari, Surabaya',
      phone: '+62315551001',
      location: { lat: -7.2654, lng: 112.7425 },
      coverageType: 'radius',
      radiusMeters: 5000,
      coverage: null,
      coverageVersionNo: 1,
      priority: 100,
      operatingHours: { daily: '08:00-20:00' },
      status: 'active',
      version: 1,
      createdAt: bootIso,
      updatedAt: bootIso,
    },
    {
      id: '01900000-0000-7000-8000-000000000202',
      code: 'SBY-TIMUR',
      name: 'LaundryMoe Surabaya Timur',
      timezone: 'Asia/Jakarta',
      addressText: 'Mulyorejo, Surabaya',
      phone: '+62315551002',
      location: { lat: -7.2662, lng: 112.7891 },
      coverageType: 'radius',
      radiusMeters: 5000,
      coverage: null,
      coverageVersionNo: 1,
      priority: 100,
      operatingHours: { daily: '08:00-20:00' },
      status: 'active',
      version: 1,
      createdAt: bootIso,
      updatedAt: bootIso,
    },
    {
      id: '01900000-0000-7000-8000-000000000203',
      code: 'SBY-BARAT',
      name: 'LaundryMoe Surabaya Barat',
      timezone: 'Asia/Jakarta',
      addressText: 'Wiyung, Surabaya',
      phone: '+62315551003',
      location: { lat: -7.3105, lng: 112.6947 },
      coverageType: 'radius',
      radiusMeters: 5500,
      coverage: null,
      coverageVersionNo: 1,
      priority: 100,
      operatingHours: { daily: '08:00-20:00' },
      status: 'active',
      version: 1,
      createdAt: bootIso,
      updatedAt: bootIso,
    },
    {
      id: '01900000-0000-7000-8000-000000000204',
      code: 'SBY-SELATAN',
      name: 'LaundryMoe Surabaya Selatan',
      timezone: 'Asia/Jakarta',
      addressText: 'Wonocolo, Surabaya',
      phone: '+62315551004',
      location: { lat: -7.3268, lng: 112.7393 },
      coverageType: 'radius',
      radiusMeters: 5000,
      coverage: null,
      coverageVersionNo: 1,
      priority: 100,
      operatingHours: { daily: '08:00-20:00' },
      status: 'active',
      version: 1,
      createdAt: bootIso,
      updatedAt: bootIso,
    },
  ]

  const coverageVersions: BranchCoverageVersion[] = branches.map((b) => ({
    id: nextId('cv'),
    branchId: b.id,
    versionNo: 1,
    coverageType: b.coverageType,
    radiusMeters: b.radiusMeters,
    coverage: b.coverage,
    priority: b.priority,
    reason: 'Initial seed coverage',
    affectedAddressCount: 0,
    createdAt: b.createdAt,
  }))

  const savedCustomerAddresses: GeoPoint[] = [
    { lat: -7.265, lng: 112.742 },
    { lat: -7.27, lng: 112.748 },
    { lat: -7.295, lng: 112.73 },
  ]

  const services: ServiceItem[] = [
    { id: '01900000-0000-7000-8000-000000000401', code: 'cks', name: 'Cuci Kering Setrika', tagline: 'Rapi, wangi', category: 'kiloan', unit: 'kg', bagLoadUnits: 1, estimatedDurationHours: 48, minQty: 3, popular: true, active: true, branchPriceIdr: 10000, pickupFeeIdr: 5000 },
    { id: '01900000-0000-7000-8000-000000000402', code: 'bed', name: 'Bed Cover', tagline: 'Single-king', category: 'satuan', unit: 'item', bagLoadUnits: 2, estimatedDurationHours: 72, minQty: null, popular: false, active: true, branchPriceIdr: 35000, pickupFeeIdr: 5000 },
  ]

  const tomorrowStart = new Date(Date.now() + 24 * 3600_000)
  const slots: Slot[] = [
    {
      id: '01900000-0000-7000-8000-000000000501',
      branchId: branches[0].id,
      slotType: 'both',
      serviceDate: tomorrowStart.toISOString().slice(0, 10),
      startsAt: tomorrowStart.toISOString(),
      endsAt: new Date(tomorrowStart.getTime() + 2 * 3600_000).toISOString(),
      cutoffAt: new Date(tomorrowStart.getTime() - 90 * 60_000).toISOString(),
      label: '10.00–12.00 WIB',
      maxStops: 1, // Deliberately 1 stop so T01 concurrency/oversell can be tested cleanly
      maxUnits: 12,
      reservedStops: 0,
      reservedUnits: 0,
      closed: false,
      available: true,
      version: 1,
    },
    {
      id: '01900000-0000-7000-8000-000000000502',
      branchId: branches[0].id,
      slotType: 'both',
      serviceDate: tomorrowStart.toISOString().slice(0, 10),
      startsAt: new Date(tomorrowStart.getTime() + 6 * 3600_000).toISOString(),
      endsAt: new Date(tomorrowStart.getTime() + 8 * 3600_000).toISOString(),
      cutoffAt: new Date(tomorrowStart.getTime() + 4.5 * 3600_000).toISOString(),
      label: '16.00–18.00 WIB',
      maxStops: 8,
      maxUnits: 12,
      reservedStops: 0,
      reservedUnits: 0,
      closed: false,
      available: true,
      version: 1,
    },
  ]

  const addresses: Address[] = []
  const orders: (OrderDetail & {
    readyAt?: string
    deliveryPaymentDeadline?: string
    paidAt?: string
    packageCount?: number
    jobs?: { serviceId: string; status: string; reworkCount: number; lastQcPassed?: boolean; version: number }[]
  })[] = []
  const invoices = new Map<string, Invoice>()
  const checkouts = new Map<string, Checkout & { merchantRef: string; orderId: string; amount: number }>()
  const receipts = new Map<string, { id: string; amount: number; paidAt: string; reference: string; method: string }>()
  const claimsList: Claim[] = []
  const refundsList: Refund[] = []
  const inbox: (NotificationItem & { recipientId: string; dedupeKey: string })[] = []
  const seenWebhookIds = new Set<string>()
  const mediaStore = new Map<string, MediaObject & { ownerId: string }>()
  const batches: RouteBatch[] = []
  const idemCache = new Map<string, { payload: string; status: number; body: unknown }>()
  let mockNowMs = Date.now()
  const nowIso = () => new Date(mockNowMs).toISOString()

  const enqueueInbox = (recipientId: string, eventKey: string, dedupeKey: string, title: string, bodyText: string, deepLink: string) => {
    if (inbox.some((n) => n.recipientId === recipientId && n.dedupeKey === dedupeKey)) return
    inbox.unshift({
      id: nextId('ntf'),
      recipientId,
      dedupeKey,
      eventKey,
      title,
      body: bodyText,
      deepLink,
      readAt: null,
      createdAt: nowIso(),
    })
  }

  const challenges = new Map<string, { code: string; channel: 'whatsapp' | 'email'; destination: string }>()
  let activeCustomer: { id: string; name: string; phoneE164?: string; csrfToken: string } | null = null
  let activeStaff: {
    id: string
    name: string
    email: string
    csrfToken: string
    globalPermissions: string[]
    allowedBranches: string[]
  } | null = null

  const fetcher: typeof fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.toString(), 'https://mock.local')
    const method = (init?.method ?? 'GET').toUpperCase()
    const headers = new Headers(init?.headers)
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    const path = url.pathname

    // --- Customer OTP Auth ---
    if (method === 'POST' && path === '/api/v1/auth/otp/request') {
      const id = nextId('otp')
      challenges.set(id, { code: '123456', channel: body.channel, destination: body.destination })
      return jsonResponse(200, {
        data: {
          challengeId: id,
          channel: body.channel,
          expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
          resendAfterSeconds: 45,
        },
      })
    }

    if (method === 'POST' && path === '/api/v1/auth/otp/verify') {
      const ch = challenges.get(body.challengeId)
      if (!ch || ch.code !== body.code) {
        return jsonResponse(401, { code: 'OTP_INVALID', message: 'Kode OTP salah.' })
      }
      challenges.delete(body.challengeId)
      activeCustomer = {
        id: '01900000-0000-7000-8000-000000000901',
        name: body.name || 'Rina Pelanggan',
        phoneE164: ch.channel === 'whatsapp' ? ch.destination : undefined,
        csrfToken: 'mock-customer-csrf-token-123456',
      }
      return jsonResponse(200, {
        data: {
          customer: {
            id: activeCustomer.id,
            name: activeCustomer.name,
            phoneE164: activeCustomer.phoneE164 ?? null,
            active: true,
            createdAt: nowIso(),
          },
          csrfToken: activeCustomer.csrfToken,
          isNewCustomer: true,
        },
      })
    }

    if (method === 'GET' && path === '/api/v1/me') {
      if (!activeCustomer) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      return jsonResponse(200, {
        data: { id: activeCustomer.id, name: activeCustomer.name, phoneE164: activeCustomer.phoneE164 ?? null, active: true, createdAt: nowIso() },
      })
    }

    if (method === 'POST' && path === '/api/v1/auth/logout') {
      if (!activeCustomer) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      if (headers.get('X-CSRF-Token') !== activeCustomer.csrfToken) {
        return jsonResponse(403, { code: 'CSRF_INVALID', message: 'Token CSRF tidak cocok.' })
      }
      activeCustomer = null
      return jsonResponse(204)
    }

    // --- Public Branches & Coverage Check ---
    if (method === 'GET' && path === '/api/v1/branches') {
      return jsonResponse(200, { data: branches.filter((b) => b.status === 'active') })
    }

    if (method === 'POST' && path === '/api/v1/coverage/check') {
      const pt = body.location as GeoPoint
      const eligible = branches
        .filter((b) => b.status === 'active' && branchCovers(b, pt))
        .map((b) => {
          const cv = coverageVersions.find((v) => v.branchId === b.id && v.versionNo === b.coverageVersionNo)!
          return {
            branchId: b.id,
            code: b.code,
            name: b.name,
            distanceMeters: Math.round(haversineMeters(b.location, pt)),
            priority: b.priority,
            coverageVersionId: cv.id,
          }
        })
        .sort((a, b) => b.priority - a.priority || a.distanceMeters - b.distanceMeters)
      return jsonResponse(200, {
        data: {
          covered: eligible.length > 0,
          reason: eligible.length > 0 ? null : 'Alamat di luar area jangkauan cabang aktif LaundryMoe.',
          recommendedBranchId: eligible[0]?.branchId ?? null,
          eligibleBranches: eligible,
        },
      })
    }

    // --- Staff Login ---
    if (method === 'POST' && path === '/api/v1/staff/auth/login') {
      if (body.email === 'owner@laundrymoe.id' && body.password === 'owner-pass-1234') {
        activeStaff = {
          id: '01900000-0000-7000-8000-000000000801',
          name: 'Nadia Rahma',
          email: body.email,
          csrfToken: 'mock-staff-csrf-token-1234567890',
          globalPermissions: [
            'branches.read', 'branches.create', 'branches.update', 'branches.archive',
            'users.read', 'roles.read', 'access.assign',
            'orders.read', 'intake.receive', 'inspection.finalize',
            'production.start', 'production.complete',
            'qc.inspect', 'qc.rework', 'qc.approve_rework',
            'packing.confirm', 'scheduling.delivery',
            'dispatch.read', 'dispatch.create', 'dispatch.lock',
            'visits.read', 'visits.execute', 'visits.fail',
            'handover.release', 'handover.return', 'handover.branch',
            'invoices.read', 'payments.read', 'reconciliation.update',
            'orders.cancel', 'claims.read', 'claims.investigate', 'claims.escalate', 'claims.decide',
            'refunds.read', 'refunds.propose', 'refunds.approve', 'refunds.record',
            'reports.read', 'reports.finance',
          ],
          allowedBranches: branches.map((b) => b.id),
        }
      } else if (body.email === 'operator@laundrymoe.id' && body.password === 'op-pass-1234') {
        activeStaff = {
          id: '01900000-0000-7000-8000-000000000803',
          name: 'Operator Tanpa Approve Rework',
          email: body.email,
          csrfToken: 'mock-staff-csrf-token-operator',
          globalPermissions: [
            'orders.read', 'intake.receive', 'inspection.finalize',
            'production.start', 'production.complete',
            'qc.inspect', 'qc.rework', 'packing.confirm', 'reports.read',
          ],
          allowedBranches: [branches[0].id],
        }
      } else if (body.email === 'admin-pusat@laundrymoe.id' && body.password === 'admin-pass-1234') {
        activeStaff = {
          id: '01900000-0000-7000-8000-000000000802',
          name: 'Admin Pusat',
          email: body.email,
          csrfToken: 'mock-staff-csrf-token-branch-only',
          globalPermissions: [],
          allowedBranches: [branches[0].id],
        }
      } else {
        return jsonResponse(401, { code: 'INVALID_CREDENTIALS', message: 'Email atau kata sandi salah.' })
      }
      return jsonResponse(200, {
        data: {
          requiresTotp: false,
          csrfToken: activeStaff.csrfToken,
          user: { id: activeStaff.id, name: activeStaff.name, email: activeStaff.email, active: true, accessRevision: 1, version: 1, createdAt: nowIso() },
        },
      })
    }

    // --- F2 Public Catalog & Slots ---
    if (method === 'GET' && path === '/api/v1/catalog') {
      const bId = url.searchParams.get('branchId')
      return jsonResponse(200, {
        data: services.map((s) => (bId ? s : { ...s, branchPriceIdr: null, pickupFeeIdr: null })),
      })
    }

    if (method === 'GET' && path === '/api/v1/slots') {
      const bId = url.searchParams.get('branchId')
      return jsonResponse(200, {
        data: slots
          .filter((sl) => sl.branchId === bId)
          .map((sl) => ({ ...sl, available: !sl.closed && sl.reservedStops < sl.maxStops && sl.reservedUnits < sl.maxUnits })),
      })
    }

    // --- F2 Private Media Upload Intent & Complete ---
    if (method === 'POST' && path === '/api/v1/media/upload-intents') {
      const actor = activeStaff ?? activeCustomer
      if (!actor) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      if (body.sizeBytes <= 0 || body.sizeBytes > 5 * 1024 * 1024) {
        return jsonResponse(422, { code: 'FILE_TOO_LARGE', message: 'Ukuran file maksimal 5 MB.' })
      }
      const mediaId = nextId('med')
      mediaStore.set(mediaId, {
        id: mediaId,
        ownerId: actor.id,
        purpose: body.purpose,
        mimeType: body.mimeType,
        sizeBytes: body.sizeBytes,
        status: 'pending',
        createdAt: nowIso(),
      })
      return jsonResponse(201, {
        data: {
          mediaId,
          uploadUrl: `https://r2.mock.local/put/${mediaId}`,
          uploadMethod: 'PUT',
          requiredHeaders: { 'Content-Type': body.mimeType },
          expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
        },
      })
    }

    const mediaCompMatch = path.match(/^\/api\/v1\/media\/([^/]+)\/complete$/)
    if (method === 'POST' && mediaCompMatch) {
      const actor = activeStaff ?? activeCustomer
      if (!actor) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      const m = mediaStore.get(mediaCompMatch[1])
      if (!m) return jsonResponse(404, { code: 'MEDIA_NOT_FOUND', message: 'Media tidak ditemukan.' })
      m.status = 'available'
      return jsonResponse(200, { data: { id: m.id, purpose: m.purpose, mimeType: m.mimeType, sizeBytes: m.sizeBytes, status: m.status, createdAt: m.createdAt } })
    }

    // --- F2 Customer Addresses & Atomic Orders ---
    if (path === '/api/v1/addresses') {
      if (!activeCustomer) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      if (method === 'GET') return jsonResponse(200, { data: addresses })
      if (method === 'POST') {
        if (headers.get('X-CSRF-Token') !== activeCustomer.csrfToken) return jsonResponse(403, { code: 'CSRF_INVALID', message: 'CSRF invalid.' })
        const inA = body as CreateAddressInput
        const created: Address = {
          id: nextId('adr'),
          label: inA.label,
          kind: inA.kind ?? 'house',
          addressLine: inA.addressLine,
          landmarkNote: inA.landmarkNote ?? '',
          recipientName: inA.recipientName,
          recipientPhone: inA.recipientPhone,
          location: inA.location ?? null,
          coordinateSource: inA.location ? 'pin' : 'manual_pending',
          verificationStatus: inA.location ? 'verified' : 'pending',
          isDefault: !!inA.isDefault,
          version: 1,
        }
        addresses.push(created)
        return jsonResponse(201, { data: created })
      }
    }

    if (path === '/api/v1/orders') {
      if (!activeCustomer) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      if (method === 'GET') return jsonResponse(200, { data: orders })
      if (method === 'POST') {
        if (headers.get('X-CSRF-Token') !== activeCustomer.csrfToken) return jsonResponse(403, { code: 'CSRF_INVALID', message: 'CSRF invalid.' })
        const idemKey = headers.get('Idempotency-Key')
        const rawPayload = JSON.stringify(body)
        if (idemKey) {
          const hit = idemCache.get(`customer:${activeCustomer.id}:POST:${path}:${idemKey}`)
          if (hit) {
            if (hit.payload !== rawPayload) {
              return jsonResponse(409, { code: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency-Key dipakai untuk payload berbeda.' })
            }
            return jsonResponse(hit.status, hit.body)
          }
        }

        const inO = body as CreateOrderInput
        const addr = addresses.find((a) => a.id === inO.pickupAddressId)
        if (!addr || !addr.location || addr.verificationStatus !== 'verified') {
          return jsonResponse(422, { code: 'ADDRESS_UNPINNED', message: 'Alamat belum memiliki pin terverifikasi.' })
        }
        if (inO.pickupHandoverMode === 'unattended') {
          const m = inO.handoverPhotoMediaId ? mediaStore.get(inO.handoverPhotoMediaId) : undefined
          if (!m || m.status !== 'available') {
            return jsonResponse(422, { code: 'MEDIA_NOT_AVAILABLE', message: 'Foto bukti wajib selesai diunggah.' })
          }
        }
        const matchedBranch = branches.find((b) => b.status === 'active' && branchCovers(b, addr.location!))
        if (!matchedBranch) {
          return jsonResponse(422, { code: 'OUT_OF_COVERAGE', message: 'Alamat di luar cakupan cabang.' })
        }
        const slot = slots.find((sl) => sl.id === inO.pickupSlotId && sl.branchId === matchedBranch.id)
        if (!slot || slot.closed) {
          return jsonResponse(409, { code: 'SLOT_CLOSED', message: 'Slot ditutup.' })
        }
        if (slot.reservedStops + 1 > slot.maxStops || slot.reservedUnits + inO.bagCount > slot.maxUnits) {
          return jsonResponse(409, { code: 'SLOT_CAPACITY_EXCEEDED', message: 'Slot ini sudah penuh. Pilih jadwal lain.' })
        }
        slot.reservedStops += 1
        slot.reservedUnits += inO.bagCount
        slot.version += 1

        const orderId = nextId('ord')
        const pubNo = `LM-261127-${String(orders.length + 1).padStart(4, '0')}`
        const created: OrderDetail = {
          id: orderId,
          publicNumber: pubNo,
          branchId: matchedBranch.id,
          customerId: activeCustomer.id,
          lifecycle: 'confirmed',
          pricingStatus: 'estimated',
          paymentStatus: 'unpaid',
          handoverStatus: 'not_ready',
          custodyHolder: 'customer',
          customerPhase: 0,
          returnMethod: inO.returnMethod,
          bagCount: inO.bagCount,
          pickupAt: slot.startsAt,
          deliveryEligibilityLost: false,
          version: 1,
          createdAt: nowIso(),
          containers: Array.from({ length: inO.bagCount }, (_, idx) => ({
            id: nextId('cnt'),
            orderId,
            kind: 'bag',
            sequenceNo: idx + 1,
            code: `${pubNo}-B0${idx + 1}`,
            qrPayload: `laundrymoe://container/${pubNo}-B0${idx + 1}`,
          })),
          canSelfCancel: true,
        }
        orders.push(created)
        const respBody = { data: created }
        if (idemKey) {
          idemCache.set(`customer:${activeCustomer.id}:POST:${path}:${idemKey}`, { payload: rawPayload, status: 201, body: respBody })
        }
        return jsonResponse(201, respBody)
      }
    }

    // --- Authenticated Staff Guard ---
    if (path.startsWith('/api/v1/staff/')) {
      if (!activeStaff) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Sesi staf diperlukan.' })
      if (method !== 'GET' && headers.get('X-CSRF-Token') !== activeStaff.csrfToken) {
        return jsonResponse(403, { code: 'CSRF_INVALID', message: 'Token CSRF staf tidak cocok.' })
      }

      const canBranch = (perm: string, branchId?: string) => {
        if (activeStaff!.globalPermissions.includes(perm)) return true
        if (!branchId) return false
        return activeStaff!.allowedBranches.includes(branchId) && perm === 'branches.read'
      }

      if (method === 'GET' && path === '/api/v1/staff/me/access') {
        return jsonResponse(200, {
          data: {
            user: { id: activeStaff.id, name: activeStaff.name, email: activeStaff.email, active: true, accessRevision: 1, version: 1, createdAt: nowIso() },
            accessRevision: 1,
            globalPermissions: activeStaff.globalPermissions,
            branchScopes: activeStaff.allowedBranches.map((id) => ({
              branchId: id,
              branchName: branches.find((b) => b.id === id)?.name ?? '',
              permissions: ['branches.read'],
            })),
            provenance: [],
          },
        })
      }

      if (method === 'GET' && path === '/api/v1/staff/branches') {
        const status = url.searchParams.get('status')
        const scoped = branches.filter(
          (b) => canBranch('branches.read', b.id) && (!status || b.status === status),
        )
        return jsonResponse(200, { data: scoped })
      }

      if (method === 'POST' && path === '/api/v1/staff/branches') {
        if (!activeStaff.globalPermissions.includes('branches.create')) {
          return jsonResponse(403, { code: 'PERMISSION_DENIED', message: 'Izin branches.create diperlukan.' })
        }
        const inb = body as CreateBranchInput
        const code = inb.code.trim().toUpperCase()
        if (branches.some((b) => b.code === code)) {
          return jsonResponse(409, { code: 'BRANCH_CODE_EXISTS', message: 'Kode cabang sudah digunakan.' })
        }
        const now = nowIso()
        const created: Branch = {
          id: nextId('br'),
          code,
          name: inb.name.trim(),
          timezone: inb.timezone ?? 'Asia/Jakarta',
          addressText: inb.addressText.trim(),
          phone: inb.phone ?? '',
          location: inb.location,
          coverageType: inb.coverageType,
          radiusMeters: inb.radiusMeters ?? null,
          coverage: inb.coverage ?? null,
          coverageVersionNo: 1,
          priority: inb.priority ?? 100,
          operatingHours: inb.operatingHours ?? {},
          status: 'active',
          version: 1,
          createdAt: now,
          updatedAt: now,
        }
        branches.push(created)
        coverageVersions.push({
          id: nextId('cv'),
          branchId: created.id,
          versionNo: 1,
          coverageType: created.coverageType,
          radiusMeters: created.radiusMeters,
          coverage: created.coverage,
          priority: created.priority,
          reason: 'Initial branch coverage',
          affectedAddressCount: 0,
          createdAt: now,
        })
        return jsonResponse(201, { data: created })
      }

      const branchMatch = path.match(/^\/api\/v1\/staff\/branches\/([^/]+)(\/.*)?$/)
      if (branchMatch) {
        const branchId = branchMatch[1]
        const sub = branchMatch[2] ?? ''
        const found = branches.find((b) => b.id === branchId)
        if (!found) return jsonResponse(404, { code: 'BRANCH_NOT_FOUND', message: 'Cabang tidak ditemukan.' })

        if (method === 'GET' && sub === '') {
          if (!canBranch('branches.read', branchId)) {
            return jsonResponse(403, { code: 'PERMISSION_DENIED', message: 'Akses cabang ditolak.' })
          }
          return jsonResponse(200, { data: found })
        }

        if (method === 'PATCH' && sub === '') {
          if (!canBranch('branches.update', branchId)) {
            return jsonResponse(403, { code: 'PERMISSION_DENIED', message: 'Izin branches.update diperlukan.' })
          }
          const upd = body as UpdateBranchInput
          if (found.version !== upd.expectedVersion) {
            return jsonResponse(409, { code: 'VERSION_CONFLICT', message: 'Data cabang telah berubah.', currentVersion: found.version })
          }
          if (upd.name) found.name = upd.name
          if (upd.addressText) found.addressText = upd.addressText
          if (upd.phone !== undefined) found.phone = upd.phone
          if (upd.location) found.location = upd.location
          if (upd.priority !== undefined) found.priority = upd.priority
          if (upd.status) found.status = upd.status
          found.version += 1
          found.updatedAt = nowIso()
          return jsonResponse(200, { data: found })
        }

        if (method === 'POST' && sub === '/archive') {
          if (!canBranch('branches.archive', branchId)) {
            return jsonResponse(403, { code: 'PERMISSION_DENIED', message: 'Izin branches.archive diperlukan.' })
          }
          if (found.version !== body.expectedVersion) {
            return jsonResponse(409, { code: 'VERSION_CONFLICT', message: 'Data cabang telah berubah.', currentVersion: found.version })
          }
          found.status = body.active ? 'active' : 'archived'
          found.version += 1
          found.updatedAt = nowIso()
          return jsonResponse(200, { data: found })
        }

        if (method === 'POST' && sub === '/coverage/preview') {
          if (!canBranch('branches.update', branchId)) {
            return jsonResponse(403, { code: 'PERMISSION_DENIED', message: 'Izin branches.update diperlukan.' })
          }
          const proposed = {
            location: found.location,
            coverageType: body.coverageType as CoverageType,
            radiusMeters: (body.radiusMeters ?? null) as number | null,
            coverage: (body.coverage ?? null) as GeoMultiPolygon | null,
          }
          let cur = 0, next = 0, uncov = 0, cov = 0
          for (const pt of savedCustomerAddresses) {
            const cIn = branchCovers(found, pt)
            const nIn = branchCovers(proposed, pt)
            if (cIn) cur++
            if (nIn) next++
            if (cIn && !nIn) uncov++
            if (!cIn && nIn) cov++
          }
          return jsonResponse(200, {
            data: {
              currentCoveredAddresses: cur,
              nextCoveredAddresses: next,
              newlyUncoveredAddresses: uncov,
              newlyCoveredAddresses: cov,
            },
          })
        }

        if (method === 'PUT' && sub === '/coverage') {
          if (!canBranch('branches.update', branchId)) {
            return jsonResponse(403, { code: 'PERMISSION_DENIED', message: 'Izin branches.update diperlukan.' })
          }
          const upd = body as UpdateBranchCoverageInput
          if (found.version !== upd.expectedVersion) {
            return jsonResponse(409, { code: 'VERSION_CONFLICT', message: 'Data cabang telah berubah.', currentVersion: found.version })
          }
          found.coverageType = upd.coverageType
          found.radiusMeters = upd.radiusMeters ?? null
          found.coverage = upd.coverage ?? null
          if (upd.priority !== undefined) found.priority = upd.priority
          found.coverageVersionNo += 1
          found.version += 1
          found.updatedAt = nowIso()
          coverageVersions.unshift({
            id: nextId('cv'),
            branchId: found.id,
            versionNo: found.coverageVersionNo,
            coverageType: found.coverageType,
            radiusMeters: found.radiusMeters,
            coverage: found.coverage,
            priority: found.priority,
            reason: upd.reason,
            affectedAddressCount: 0,
            createdAt: found.updatedAt,
          })
          return jsonResponse(200, { data: found })
        }

        if (method === 'GET' && sub === '/coverage/versions') {
          return jsonResponse(200, { data: coverageVersions.filter((v) => v.branchId === branchId) })
        }
      }

      // --- F2 Staff Dispatch Batches & Courier Pickup Proof (T10) ---
      if (method === 'POST' && path === '/api/v1/staff/batches') {
        if (!activeStaff.globalPermissions.includes('dispatch.create')) {
          return jsonResponse(403, { code: 'PERMISSION_DENIED', message: 'Izin dispatch.create diperlukan.' })
        }
        const batchId = nextId('bat')
        const stops = (body.orderedStops as { orderId: string; visitType: 'pickup' | 'delivery' | 'return' }[]).map((st, idx) => {
          const ord = orders.find((o) => o.id === st.orderId)
          return {
            id: nextId('stp'),
            batchId,
            orderId: st.orderId,
            orderPublicNumber: ord?.publicNumber ?? 'LM-UNKNOWN',
            visitType: st.visitType,
            sequenceNo: idx + 1,
            state: 'scheduled' as const,
          }
        })
        const created: RouteBatch = {
          id: batchId,
          branchId: body.branchId,
          slotId: body.slotId,
          courierId: body.courierId,
          courierName: activeStaff.name,
          state: 'draft',
          stops,
          version: 1,
          createdAt: nowIso(),
        }
        batches.push(created)
        return jsonResponse(201, { data: created })
      }

      const batchAction = path.match(/^\/api\/v1\/staff\/batches\/([^/]+)\/(lock|depart)$/)
      if (method === 'POST' && batchAction) {
        const [, batchId, act] = batchAction
        const b = batches.find((item) => item.id === batchId)
        if (!b) return jsonResponse(404, { code: 'BATCH_NOT_FOUND', message: 'Batch tidak ditemukan.' })
        if (b.version !== body.expectedVersion) {
          return jsonResponse(409, { code: 'VERSION_CONFLICT', message: 'Batch berubah.', currentVersion: b.version })
        }
        if (act === 'lock') {
          b.state = 'locked'
          b.stops.forEach((st) => { st.state = 'assigned' })
        } else {
          b.state = 'departed'
        }
        b.version += 1
        return jsonResponse(200, { data: b })
      }

      if (method === 'GET' && path === '/api/v1/staff/courier/visits') {
        const assigned = batches
          .filter((b) => b.courierId === activeStaff!.id && (b.state === 'locked' || b.state === 'departed'))
          .flatMap((b) => b.stops.filter((st) => st.state === 'assigned' || st.state === 'en_route'))
        return jsonResponse(200, { data: assigned })
      }

      const pickupMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/visits\/pickup$/)
      if (method === 'POST' && pickupMatch) {
        const orderId = pickupMatch[1]
        const m = mediaStore.get(body.evidenceMediaId)
        if (!m || m.status !== 'available' || m.purpose !== 'pickup_proof') {
          return jsonResponse(422, { code: 'MEDIA_NOT_AVAILABLE', message: 'Foto bukti wajib selesai diunggah sebelum konfirmasi.' })
        }
        const ord = orders.find((o) => o.id === orderId)
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        if (ord.version !== body.expectedVersion) {
          return jsonResponse(409, { code: 'VERSION_CONFLICT', message: 'Pesanan berubah.', currentVersion: ord.version })
        }
        ord.lifecycle = 'in_fulfillment'
        ord.custodyHolder = 'courier'
        ord.customerPhase = 2
        ord.version += 1
        for (const b of batches) {
          const st = b.stops.find((s) => s.id === body.stopId)
          if (st) st.state = 'succeeded'
        }
        return jsonResponse(200, { data: ord })
      }

      // --- F3 Staff Intake, Finalize Inspection, Jobs/QC/Rework, Ready, Handover & Smartlink ---
      const receiveMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/receive$/)
      if (method === 'POST' && receiveMatch) {
        const ord = orders.find((o) => o.id === receiveMatch[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        ord.custodyHolder = 'branch'
        ord.customerPhase = 3
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const inspectMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/finalize-inspection$/)
      if (method === 'POST' && inspectMatch) {
        const ord = orders.find((o) => o.id === inspectMatch[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        const inReq = body as InspectionRequest
        const lines: PriceLine[] = inReq.quantities.map((q) => {
          const svc = services.find((s) => s.id === q.serviceId)!
          return { label: svc.name, qty: q.quantity, unit: svc.unit, price: svc.branchPriceIdr ?? 10000 }
        })
        lines.push({ label: 'Biaya jemput-antar', qty: 1, unit: '', price: 5000 })
        const subtotal = lines.reduce((sum, l) => sum + Math.round(l.qty * l.price), 0)
        const inv: Invoice = {
          id: nextId('inv'),
          number: `INV-261127-${String(invoices.size + 1).padStart(4, '0')}`,
          issuedAt: nowIso(),
          currency: 'IDR',
          lines,
          subtotal,
          discount: 0,
          total: subtotal,
        }
        invoices.set(ord.id, inv)
        ord.pricingStatus = 'finalized'
        ord.customerPhase = 5
        ord.jobs = inReq.quantities.map((q) => ({ serviceId: q.serviceId, status: 'queued', reworkCount: 0, version: 1 }))
        ord.version += 1
        const snap: BillingSnapshot = { orderId: ord.id, stage: 5, pricing: 'finalized', invoice: inv, payment: ord.paymentStatus }
        return jsonResponse(200, snap)
      }

      const jobMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/jobs\/([^/]+)\/transition$/)
      if (method === 'POST' && jobMatch) {
        const [, orderId, serviceId] = jobMatch
        const ord = orders.find((o) => o.id === orderId)
        const job = ord?.jobs?.find((j) => j.serviceId === serviceId)
        if (!ord || !job) return jsonResponse(404, { code: 'JOB_NOT_FOUND', message: 'Job tidak ditemukan.' })
        if (body.targetStatus === 'rework') {
          if (job.reworkCount >= 1 && !activeStaff.globalPermissions.includes('qc.approve_rework')) {
            return jsonResponse(403, { code: 'REWORK_APPROVAL_REQUIRED', message: 'Perbaikan berulang memerlukan izin qc.approve_rework.' })
          }
          job.status = 'rework'
          job.reworkCount += 1
          job.lastQcPassed = false
        } else if (body.targetStatus === 'packed') {
          job.status = 'packed'
          job.lastQcPassed = true
          if (ord.jobs!.every((j) => j.status === 'packed')) {
            ord.packageCount = body.packageCount ?? 1
            if (!ord.readyAt) {
              ord.readyAt = nowIso()
              if (ord.returnMethod === 'delivery') {
                ord.deliveryPaymentDeadline = new Date(mockNowMs + 24 * 3600_000).toISOString()
              }
              ord.handoverStatus = ord.paymentStatus === 'paid' ? 'ready_for_delivery' : 'ready_unpaid'
              ord.customerPhase = 6
            }
          }
        } else {
          job.status = body.targetStatus
        }
        job.version += 1
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const readyMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/ready$/)
      if (method === 'POST' && readyMatch) {
        const ord = orders.find((o) => o.id === readyMatch[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        if (!ord.jobs?.length || ord.jobs.some((j) => j.status !== 'packed' || !j.lastQcPassed)) {
          return jsonResponse(422, { code: 'JOBS_NOT_ALL_PACKED', message: 'Seluruh layanan harus lolos QC dan dikemas.' })
        }
        if (!ord.readyAt) {
          ord.readyAt = nowIso()
          if (ord.returnMethod === 'delivery') {
            ord.deliveryPaymentDeadline = new Date(mockNowMs + 24 * 3600_000).toISOString()
          }
        }
        const inv = invoices.get(ord.id)!
        return jsonResponse(200, {
          orderId: ord.id,
          stage: 6,
          pricing: 'finalized',
          invoice: inv,
          payment: ord.paymentStatus,
          readyAt: ord.readyAt,
          deliveryPaymentDeadline: ord.deliveryPaymentDeadline,
        })
      }

      const delivSched = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/delivery-schedule$/)
      if (method === 'POST' && delivSched) {
        const ord = orders.find((o) => o.id === delivSched[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        if (!ord.readyAt) return jsonResponse(422, { code: 'ORDER_NOT_READY', message: 'Belum siap.' })
        if (ord.paymentStatus !== 'paid') return jsonResponse(422, { code: 'PAYMENT_REQUIRED', message: 'Belum lunas.' })
        if (ord.deliveryEligibilityLost) return jsonResponse(422, { code: 'DELIVERY_NOT_ELIGIBLE', message: 'Layanan antar gugur.' })
        if (ord.custodyHolder !== 'branch' || ord.handoverStatus === 'delivery_failed') {
          return jsonResponse(409, { code: 'FAILED_RETURN_ACK_REQUIRED', message: 'Terima kembali paket di cabang sebelum jadwal ulang.' })
        }
        ord.handoverStatus = 'scheduled'
        ord.customerPhase = 7
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const releaseMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/dispatch-release$/)
      if (method === 'POST' && releaseMatch) {
        const ord = orders.find((o) => o.id === releaseMatch[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        ord.custodyHolder = 'courier'
        ord.handoverStatus = 'out_for_delivery'
        ord.customerPhase = 8
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const failVisit = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/visits\/fail$/)
      if (method === 'POST' && failVisit) {
        const ord = orders.find((o) => o.id === failVisit[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        // T13: courier retains custody on failed delivery until failed-return ack
        ord.handoverStatus = 'delivery_failed'
        for (const b of batches) {
          const st = b.stops.find((s) => s.id === body.stopId)
          if (st) st.state = 'failed'
        }
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const failedRet = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/failed-return$/)
      if (method === 'POST' && failedRet) {
        const ord = orders.find((o) => o.id === failedRet[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        ord.custodyHolder = 'branch'
        ord.handoverStatus = ord.deliveryEligibilityLost ? 'self_pickup_required' : 'ready_for_delivery'
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const deliverMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/visits\/deliver$/)
      if (method === 'POST' && deliverMatch) {
        const ord = orders.find((o) => o.id === deliverMatch[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        const m = mediaStore.get(body.evidenceMediaId)
        if (!m || m.status !== 'available' || m.purpose !== 'delivery_proof') {
          return jsonResponse(422, { code: 'MEDIA_NOT_AVAILABLE', message: 'Foto bukti antar belum tersedia.' })
        }
        ord.custodyHolder = 'recipient'
        ord.handoverStatus = 'handed_over'
        ord.lifecycle = 'completed'
        ord.customerPhase = 9
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const branchHandoverMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/branch-handover$/)
      if (method === 'POST' && branchHandoverMatch) {
        const ord = orders.find((o) => o.id === branchHandoverMatch[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        if (ord.paymentStatus !== 'paid') return jsonResponse(409, { code: 'PAYMENT_REQUIRED', message: 'Harus lunas.' })
        const m = mediaStore.get(body.evidenceMediaId)
        if (!m || m.status !== 'available' || m.purpose !== 'branch_handover_proof') {
          return jsonResponse(422, { code: 'MEDIA_NOT_AVAILABLE', message: 'Foto bukti penyerahan cabang belum tersedia.' })
        }
        ord.custodyHolder = 'recipient'
        ord.handoverStatus = 'handed_over'
        ord.lifecycle = 'completed'
        ord.customerPhase = 9
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const posRefMatch = path.match(/^\/api\/v1\/staff\/invoices\/([^/]+)\/pos-reference$/)
      if (method === 'POST' && posRefMatch) {
        const inv = [...invoices.values()].find((i) => i.id === posRefMatch[1])
        if (!inv) return jsonResponse(404, { code: 'INVOICE_NOT_FOUND', message: 'Invoice tidak ditemukan.' })
        const matched = body.observedAmountIdr === inv.total
        return jsonResponse(201, {
          data: {
            id: nextId('rec'),
            branchId: branches[0].id,
            invoiceId: inv.id,
            source: 'smartlink',
            expectedAmountIdr: inv.total,
            observedAmountIdr: body.observedAmountIdr,
            state: matched ? 'reconciled' : 'open',
            resolutionNote: null,
            createdAt: nowIso(),
            resolvedAt: matched ? nowIso() : null,
          },
        })
      }

      // --- F4 Staff Cancel (T11), Claims, Split-Authority Refunds (T14), Reports Redaction ---
      const staffCancelMatch = path.match(/^\/api\/v1\/staff\/orders\/([^/]+)\/cancel$/)
      if (method === 'POST' && staffCancelMatch) {
        const ord = orders.find((o) => o.id === staffCancelMatch[1])
        if (!ord) return jsonResponse(404, { code: 'ORDER_NOT_FOUND', message: 'Pesanan tidak ditemukan.' })
        if (ord.version !== body.expectedVersion) return jsonResponse(409, { code: 'VERSION_CONFLICT', message: 'Berubah.', currentVersion: ord.version })
        ord.lifecycle = 'cancelled'
        if (ord.custodyHolder === 'courier' || ord.custodyHolder === 'branch') {
          ord.handoverStatus = 'return_required'
        }
        ord.version += 1
        return jsonResponse(200, { data: ord })
      }

      const claimEscMatch = path.match(/^\/api\/v1\/staff\/claims\/([^/]+)\/escalate$/)
      if (method === 'POST' && claimEscMatch) {
        const c = claimsList.find((x) => x.id === claimEscMatch[1])
        if (!c) return jsonResponse(404, { code: 'CLAIM_NOT_FOUND', message: 'Klaim tidak ditemukan.' })
        c.escalated = true
        c.status = 'reviewing'
        c.version += 1
        return jsonResponse(200, { data: c })
      }

      const claimDecMatch = path.match(/^\/api\/v1\/staff\/claims\/([^/]+)\/decide$/)
      if (method === 'POST' && claimDecMatch) {
        const c = claimsList.find((x) => x.id === claimDecMatch[1])
        if (!c) return jsonResponse(404, { code: 'CLAIM_NOT_FOUND', message: 'Klaim tidak ditemukan.' })
        if (!c.escalated) return jsonResponse(422, { code: 'ESCALATION_REQUIRED', message: 'Perlu eskalasi.' })
        c.status = body.status
        c.decisionNote = body.note
        c.version += 1
        return jsonResponse(200, { data: c })
      }

      if (method === 'POST' && path === '/api/v1/staff/refunds') {
        const entry = [...receipts.entries()].find(([, r]) => r.id === body.receiptId)
        if (!entry) return jsonResponse(404, { code: 'RECEIPT_NOT_FOUND', message: 'Kuitansi tidak ditemukan.' })
        const [orderId, rcpt] = entry
        const ord = orders.find((o) => o.id === orderId)!
        if (body.amountIdr > rcpt.amount) return jsonResponse(422, { code: 'REFUND_EXCEEDS_ELIGIBLE', message: 'Melebihi pembayaran.' })
        const ref: Refund = {
          id: nextId('rfd'),
          receiptId: rcpt.id,
          orderId,
          branchId: ord.branchId,
          claimId: body.claimId ?? null,
          status: 'proposed',
          proposedAmountIdr: body.amountIdr,
          proposedReason: body.reason,
          proposedAt: nowIso(),
          approvedAmountIdr: null,
          approvedAt: null,
          decisionNote: null,
          executedAmountIdr: null,
          executionReference: null,
          executionProofMediaId: null,
          executedAt: null,
          version: 1,
        }
        refundsList.push(ref)
        return jsonResponse(201, { data: ref })
      }

      const refDecMatch = path.match(/^\/api\/v1\/staff\/refunds\/([^/]+)\/decision$/)
      if (method === 'POST' && refDecMatch) {
        const ref = refundsList.find((r) => r.id === refDecMatch[1])
        if (!ref) return jsonResponse(404, { code: 'REFUND_NOT_FOUND', message: 'Refund tidak ditemukan.' })
        if (body.decision === 'approve') {
          ref.status = 'approved'
          ref.approvedAmountIdr = body.approvedAmountIdr ?? ref.proposedAmountIdr
          ref.approvedAt = nowIso()
        } else {
          ref.status = 'rejected'
        }
        ref.decisionNote = body.note
        ref.version += 1
        return jsonResponse(200, { data: ref })
      }

      const refExecMatch = path.match(/^\/api\/v1\/staff\/refunds\/([^/]+)\/execution$/)
      if (method === 'POST' && refExecMatch) {
        const ref = refundsList.find((r) => r.id === refExecMatch[1])
        if (!ref) return jsonResponse(404, { code: 'REFUND_NOT_FOUND', message: 'Refund tidak ditemukan.' })
        const m = mediaStore.get(body.executionProofMediaId)
        if (!m || m.status !== 'available' || m.purpose !== 'refund_proof') {
          return jsonResponse(422, { code: 'MEDIA_NOT_AVAILABLE', message: 'Bukti transfer refund belum tersedia.' })
        }
        if (ref.status !== 'approved' || body.executedAmountIdr !== ref.approvedAmountIdr) {
          return jsonResponse(422, { code: 'AMOUNT_MISMATCH', message: 'Nominal pelaksanaan harus sama dengan nominal disetujui.' })
        }
        ref.status = 'succeeded'
        ref.executedAmountIdr = body.executedAmountIdr
        ref.executionReference = body.executionReference
        ref.executionProofMediaId = body.executionProofMediaId
        ref.executedAt = nowIso()
        ref.version += 1
        if (ref.claimId) {
          const clm = claimsList.find((c) => c.id === ref.claimId)
          if (clm) clm.status = 'refunded'
        }
        return jsonResponse(200, { data: ref })
      }

      if (method === 'GET' && path === '/api/v1/staff/reports/summary') {
        const canFinance = activeStaff.globalPermissions.includes('reports.finance')
        const grossPaid = [...receipts.values()].reduce((s, r) => s + r.amount, 0)
        const refunded = refundsList.filter((r) => r.status === 'succeeded').reduce((s, r) => s + (r.executedAmountIdr ?? 0), 0)
        return jsonResponse(200, {
          data: {
            orderCount: orders.length,
            completedCount: orders.filter((o) => o.lifecycle === 'completed').length,
            openClaimCount: claimsList.filter((c) => ['submitted', 'need_info', 'reviewing'].includes(c.status)).length,
            grossPaidIdr: canFinance ? grossPaid : null,
            refundedIdr: canFinance ? refunded : null,
          },
        })
      }
    }

    // --- F3 Customer Billing & DOKU Checkout/Payment + Webhook ---
    const invMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/invoice$/)
    if (method === 'GET' && invMatch) {
      const inv = invoices.get(invMatch[1])
      if (!inv) return jsonResponse(404, { code: 'INVOICE_NOT_FOUND', message: 'Invoice belum tersedia.' })
      return jsonResponse(200, inv)
    }

    const coMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/checkout$/)
    if (method === 'POST' && coMatch) {
      const ord = orders.find((o) => o.id === coMatch[1])
      const inv = ord ? invoices.get(ord.id) : undefined
      if (!ord || !inv) return jsonResponse(404, { code: 'INVOICE_NOT_FOUND', message: 'Invoice belum tersedia.' })
      if (ord.paymentStatus === 'paid') return jsonResponse(409, { code: 'ALREADY_PAID', message: 'Sudah lunas.' })
      const existing = [...checkouts.values()].find((c) => c.invoiceId === inv.id && c.status === 'pending' && Date.parse(c.expiresAt) > mockNowMs)
      if (existing) {
        return jsonResponse(200, { id: existing.id, invoiceId: existing.invoiceId, status: existing.status, url: existing.url, expiresAt: existing.expiresAt })
      }
      const id = nextId('chk')
      const merchantRef = `LMOE${String(checkouts.size + 1).padStart(6, '0')}A1`
      const co = {
        id,
        invoiceId: inv.id,
        status: 'pending' as const,
        url: `https://sandbox.doku.com/checkout/v1/demo/${merchantRef}`,
        expiresAt: new Date(mockNowMs + 15 * 60_000).toISOString(),
        merchantRef,
        orderId: ord.id,
        amount: inv.total,
      }
      checkouts.set(merchantRef, co)
      ord.paymentStatus = 'pending'
      return jsonResponse(200, { id: co.id, invoiceId: co.invoiceId, status: co.status, url: co.url, expiresAt: co.expiresAt })
    }

    const payMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/payment$/)
    if (method === 'GET' && payMatch) {
      const ord = orders.find((o) => o.id === payMatch[1])
      const inv = ord ? invoices.get(ord.id) : undefined
      if (!ord || !inv) return jsonResponse(404, { code: 'INVOICE_NOT_FOUND', message: 'Invoice belum tersedia.' })
      const rcpt = receipts.get(ord.id)
      const co = [...checkouts.values()].filter((c) => c.invoiceId === inv.id).at(-1)
      const snap: PaymentSnapshot = {
        orderId: ord.id,
        invoiceId: inv.id,
        payment: ord.paymentStatus,
        source: 'doku',
        ...(rcpt ? { paidAt: rcpt.paidAt, amount: rcpt.amount, reference: rcpt.reference, method: rcpt.method } : {}),
        ...(co ? { checkout: { id: co.id, invoiceId: co.invoiceId, status: co.status, url: co.url, expiresAt: co.expiresAt } } : {}),
        ...(ord.readyAt ? { readyAt: ord.readyAt } : {}),
        ...(ord.deliveryPaymentDeadline ? { deliveryPaymentDeadline: ord.deliveryPaymentDeadline } : {}),
        deliveryEligibilityLost: ord.deliveryEligibilityLost,
        serverTime: nowIso(),
      }
      return jsonResponse(200, snap)
    }

    if (method === 'POST' && path === '/webhooks/doku/notifications') {
      if (headers.get('Signature') !== 'HMACSHA256=VALID_MOCK_SIG') {
        return jsonResponse(401, { code: 'INVALID_SIGNATURE', message: 'Signature tidak valid.' })
      }
      const reqId = headers.get('Request-Id') ?? ''
      if (seenWebhookIds.has(reqId)) return jsonResponse(200)
      seenWebhookIds.add(reqId)

      const co = checkouts.get(body.order.invoice_number)
      if (!co) return jsonResponse(200)
      const ord = orders.find((o) => o.id === co.orderId)!
      const inv = invoices.get(ord.id)!
      // T07/T18: Quarantine wrong amount without marking paid
      if (body.order.amount !== inv.total) return jsonResponse(200)
      // T18: Never downgrade verified SUCCESS
      if (ord.paymentStatus === 'paid') return jsonResponse(200)

      if (body.transaction.status === 'SUCCESS') {
        const paidAt = body.transaction.date as string
        co.status = 'succeeded'
        ord.paymentStatus = 'paid'
        ord.paidAt = paidAt
        // T08: On-time provider paidAt restores delivery eligibility even after deadline cron marked expired
        if (ord.returnMethod === 'delivery' && ord.deliveryPaymentDeadline) {
          ord.deliveryEligibilityLost = Date.parse(paidAt) > Date.parse(ord.deliveryPaymentDeadline)
          ord.handoverStatus = ord.deliveryEligibilityLost ? 'self_pickup_required' : 'ready_for_delivery'
        }
        const receiptId = nextId('rcp')
        receipts.set(ord.id, { id: receiptId, amount: inv.total, paidAt, reference: co.merchantRef, method: 'QRIS' })
        enqueueInbox(ord.customerId, 'ReceiptVerified', `paid:${ord.id}`, 'Pembayaran diterima', `Tagihan ${ord.publicNumber} lunas.`, `/orders/${ord.id}`)
      }
      return jsonResponse(200)
    }

    // --- F4 Customer Claims & Deduplicated Inbox Notifications ---
    const custClaimMatch = path.match(/^\/api\/v1\/orders\/([^/]+)\/claims$/)
    if (method === 'POST' && custClaimMatch) {
      if (!activeCustomer) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      const ord = orders.find((o) => o.id === custClaimMatch[1] && o.customerId === activeCustomer!.id)
      if (!ord || ord.lifecycle !== 'completed') {
        return jsonResponse(422, { code: 'CLAIM_NOT_ELIGIBLE', message: 'Klaim hanya setelah penyerahan.' })
      }
      const c: Claim = {
        id: nextId('clm'),
        orderId: ord.id,
        branchId: ord.branchId,
        category: body.category,
        note: body.note,
        affectedServiceIds: body.affectedServiceIds ?? [],
        mediaIds: body.mediaIds ?? [],
        status: 'submitted',
        escalated: !!body.escalateLate,
        decisionNote: null,
        submittedAt: nowIso(),
        version: 1,
      }
      claimsList.push(c)
      return jsonResponse(201, { data: c })
    }

    if (method === 'GET' && path === '/api/v1/notifications') {
      if (!activeCustomer) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      const mine = inbox.filter((n) => n.recipientId === activeCustomer!.id)
      return jsonResponse(200, { data: mine })
    }

    const notifReadMatch = path.match(/^\/api\/v1\/notifications\/([^/]+)\/read$/)
    if (method === 'POST' && notifReadMatch) {
      if (!activeCustomer) return jsonResponse(401, { code: 'UNAUTHENTICATED', message: 'Belum masuk.' })
      const item = inbox.find((n) => n.id === notifReadMatch[1] && n.recipientId === activeCustomer!.id)
      if (!item) return jsonResponse(404, { code: 'NOTIFICATION_NOT_FOUND', message: 'Notifikasi tidak ditemukan.' })
      item.readAt = nowIso()
      return jsonResponse(204)
    }

    return jsonResponse(404, { code: 'NOT_FOUND', message: `Unhandled mock route: ${method} ${path}` })
  }

  const getReceiptIdForOrder = (orderId: string) => receipts.get(orderId)?.id

  // Test helpers to advance server clock and trigger 24h deadline cron cleanly.
  const advanceTimeMs = (ms: number) => {
    mockNowMs += ms
  }
  const runDeliveryDeadlineCron = () => {
    for (const ord of orders) {
      if (
        ord.readyAt &&
        ord.returnMethod === 'delivery' &&
        ord.paymentStatus !== 'paid' &&
        !ord.deliveryEligibilityLost &&
        ord.deliveryPaymentDeadline &&
        mockNowMs >= Date.parse(ord.deliveryPaymentDeadline)
      ) {
        ord.deliveryEligibilityLost = true
        ord.handoverStatus = 'self_pickup_required'
      }
    }
  }
  const getCheckoutMerchantRef = (checkoutId: string) =>
    [...checkouts.values()].find((c) => c.id === checkoutId)?.merchantRef

  return { fetcher, advanceTimeMs, runDeliveryDeadlineCron, getCheckoutMerchantRef, getReceiptIdForOrder, enqueueInbox }
}
