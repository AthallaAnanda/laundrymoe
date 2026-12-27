import type {
  AccessRole,
  Address,
  ApiErrorPayload,
  AuditLogEntry,
  BillingSnapshot,
  Branch,
  BranchCoverageVersion,
  Checkout,
  Claim,
  CoverageCheckResponse,
  CoveragePreviewResponse,
  CoverageType,
  CreateAddressInput,
  CreateBranchInput,
  CreateOrderInput,
  CustomerProfile,
  CustomerSessionResponse,
  EffectiveAccessResponse,
  EstimateResponse,
  GeoMultiPolygon,
  GeoPoint,
  InspectionRequest,
  Invoice,
  InvoiceAdjustment,
  MediaObject,
  MediaUploadIntentResponse,
  NotificationItem,
  OrderDetail,
  OrderSummary,
  OtpRequestInput,
  OtpRequestResult,
  PaymentSnapshot,
  PolicyVersion,
  ReadinessItem,
  ReconciliationCase,
  Refund,
  RouteBatch,
  RouteStop,
  ServiceItem,
  Slot,
  StaffLoginResponse,
  StaffUser,
  SummaryReport,
  SupportRequestItem,
  UpdateBranchCoverageInput,
  UpdateBranchInput,
  Vehicle,
} from './types.ts'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields?: Record<string, string[]>
  readonly currentVersion?: number
  readonly requestId?: string

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message)
    this.name = 'ApiError'
    this.status = status
    this.code = payload.code
    this.fields = payload.fields
    this.currentVersion = payload.currentVersion
    this.requestId = payload.requestId
  }
}

export interface ClientOptions {
  baseUrl?: string
  fetcher?: typeof fetch
  getCsrfToken?: () => string | null | undefined
  onCsrfToken?: (token: string | null) => void
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

export function createLaundryMoeClient(options: ClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? '').replace(/\/$/, '')
  const fetcher = options.fetcher ?? globalThis.fetch
  let memoryCsrf: string | null = null

  const getCsrf = () => options.getCsrfToken?.() ?? memoryCsrf
  const setCsrf = (token: string) => {
    memoryCsrf = token
    options.onCsrfToken?.(token)
  }

  async function request<T>(
    method: string,
    path: string,
    opts?: { body?: unknown; idempotencyKey?: string; needsIdempotency?: boolean },
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (opts?.body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
    if (method !== 'GET' && method !== 'HEAD') {
      const csrf = getCsrf()
      if (csrf) headers['X-CSRF-Token'] = csrf
      if (opts?.idempotencyKey) {
        headers['Idempotency-Key'] = opts.idempotencyKey
      } else if (opts?.needsIdempotency) {
        headers['Idempotency-Key'] = makeIdempotencyKey()
      }
    }

    const res = await fetcher(`${baseUrl}${path}`, {
      method,
      credentials: 'include',
      headers,
      body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })

    if (res.status === 204) {
      return undefined as T
    }

    const json = (await res.json().catch(() => null)) as { data?: T } & Partial<ApiErrorPayload> | null
    if (!res.ok) {
      throw new ApiError(res.status, {
        code: json?.code ?? 'HTTP_ERROR',
        message: json?.message ?? `Request failed (${res.status})`,
        fields: json?.fields,
        currentVersion: json?.currentVersion,
        requestId: json?.requestId,
      })
    }
    return (json && 'data' in json ? json.data : json) as T
  }

  return {
    // Customer Auth
    requestCustomerOtp: (input: OtpRequestInput) =>
      request<OtpRequestResult>('POST', '/api/v1/auth/otp/request', { body: input }),

    verifyCustomerOtp: async (input: { challengeId: string; code: string; name?: string }) => {
      const res = await request<CustomerSessionResponse>('POST', '/api/v1/auth/otp/verify', { body: input })
      setCsrf(res.csrfToken)
      return res
    },

    getCustomerMe: () => request<CustomerProfile>('GET', '/api/v1/me'),

    logoutCustomer: async () => {
      await request<void>('POST', '/api/v1/auth/logout')
      memoryCsrf = null
      options.onCsrfToken?.(null)
    },

    // Public Branches & Coverage
    listPublicBranches: () => request<Branch[]>('GET', '/api/v1/branches'),

    checkCoverage: (location: GeoPoint, serviceIds?: string[]) =>
      request<CoverageCheckResponse>('POST', '/api/v1/coverage/check', {
        body: { location, ...(serviceIds ? { serviceIds } : {}) },
      }),

    // Staff Auth & Access
    loginStaff: async (email: string, password: string) => {
      const res = await request<StaffLoginResponse>('POST', '/api/v1/staff/auth/login', {
        body: { email, password },
      })
      setCsrf(res.csrfToken)
      return res
    },

    logoutStaff: async () => {
      await request<void>('POST', '/api/v1/staff/auth/logout')
      memoryCsrf = null
      options.onCsrfToken?.(null)
    },

    verifyStaffTotp: (code: string) =>
      request<EffectiveAccessResponse>('POST', '/api/v1/staff/auth/totp/verify', { body: { code } }),

    getStaffMyAccess: () => request<EffectiveAccessResponse>('GET', '/api/v1/staff/me/access'),

    // Staff Branch CRUD & Coverage
    listStaffBranches: (status?: string) =>
      request<Branch[]>('GET', `/api/v1/staff/branches${status ? `?status=${encodeURIComponent(status)}` : ''}`),

    createStaffBranch: (input: CreateBranchInput, idempotencyKey?: string) =>
      request<Branch>('POST', '/api/v1/staff/branches', {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    getStaffBranch: (branchId: string) =>
      request<Branch>('GET', `/api/v1/staff/branches/${encodeURIComponent(branchId)}`),

    updateStaffBranch: (branchId: string, input: UpdateBranchInput, idempotencyKey?: string) =>
      request<Branch>('PATCH', `/api/v1/staff/branches/${encodeURIComponent(branchId)}`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    archiveStaffBranch: (
      branchId: string,
      input: { active: boolean; expectedVersion: number; reason?: string },
      idempotencyKey?: string,
    ) =>
      request<Branch>('POST', `/api/v1/staff/branches/${encodeURIComponent(branchId)}/archive`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    updateStaffBranchCoverage: (branchId: string, input: UpdateBranchCoverageInput, idempotencyKey?: string) =>
      request<Branch>('PUT', `/api/v1/staff/branches/${encodeURIComponent(branchId)}/coverage`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    previewBranchCoverage: (
      branchId: string,
      input: { coverageType: CoverageType; radiusMeters?: number | null; coverage?: GeoMultiPolygon | null },
    ) =>
      request<CoveragePreviewResponse>('POST', `/api/v1/staff/branches/${encodeURIComponent(branchId)}/coverage/preview`, {
        body: input,
      }),

    listBranchCoverageVersions: (branchId: string) =>
      request<BranchCoverageVersion[]>('GET', `/api/v1/staff/branches/${encodeURIComponent(branchId)}/coverage/versions`),

    // --- F2: Catalog, Slots, Addresses, Orders, Media, Dispatch & Courier Visits ---
    getCatalog: (branchId?: string) =>
      request<ServiceItem[]>('GET', `/api/v1/catalog${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`),

    listSlots: (branchId: string, date?: string) =>
      request<Slot[]>('GET', `/api/v1/slots?branchId=${encodeURIComponent(branchId)}${date ? `&date=${encodeURIComponent(date)}` : ''}`),

    listAddresses: () => request<Address[]>('GET', '/api/v1/addresses'),

    createAddress: (input: CreateAddressInput, idempotencyKey?: string) =>
      request<Address>('POST', '/api/v1/addresses', { body: input, idempotencyKey, needsIdempotency: true }),

    createOrder: (input: CreateOrderInput, idempotencyKey?: string) =>
      request<OrderDetail>('POST', '/api/v1/orders', { body: input, idempotencyKey, needsIdempotency: true }),

    listCustomerOrders: () => request<OrderSummary[]>('GET', '/api/v1/orders'),

    getCustomerOrder: (orderId: string) =>
      request<OrderDetail>('GET', `/api/v1/orders/${encodeURIComponent(orderId)}`),

    rescheduleCustomerOrder: (
      orderId: string,
      input: { slotId: string; expectedVersion: number; reason?: string },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/orders/${encodeURIComponent(orderId)}/reschedule`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    cancelCustomerOrder: (
      orderId: string,
      input: { reason: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/orders/${encodeURIComponent(orderId)}/cancel`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    createMediaUploadIntent: (
      input: { purpose: string; mimeType: string; sizeBytes: number; branchId?: string | null },
      idempotencyKey?: string,
    ) =>
      request<MediaUploadIntentResponse>('POST', '/api/v1/media/upload-intents', {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    completeMediaUpload: (mediaId: string, sha256Hex?: string) =>
      request<MediaObject>('POST', `/api/v1/media/${encodeURIComponent(mediaId)}/complete`, {
        body: sha256Hex ? { sha256Hex } : {},
      }),

    createDispatchBatch: (
      input: { branchId: string; slotId: string; courierId: string; orderedStops: { orderId: string; visitType: 'pickup' | 'delivery' | 'return' }[] },
      idempotencyKey?: string,
    ) =>
      request<RouteBatch>('POST', '/api/v1/staff/batches', { body: input, idempotencyKey, needsIdempotency: true }),

    lockDispatchBatch: (batchId: string, expectedVersion: number, idempotencyKey?: string) =>
      request<RouteBatch>('POST', `/api/v1/staff/batches/${encodeURIComponent(batchId)}/lock`, {
        body: { expectedVersion },
        idempotencyKey,
        needsIdempotency: true,
      }),

    departDispatchBatch: (batchId: string, expectedVersion: number, idempotencyKey?: string) =>
      request<RouteBatch>('POST', `/api/v1/staff/batches/${encodeURIComponent(batchId)}/depart`, {
        body: { expectedVersion },
        idempotencyKey,
        needsIdempotency: true,
      }),

    listCourierVisits: () => request<RouteStop[]>('GET', '/api/v1/staff/courier/visits'),

    completeCourierPickup: (
      orderId: string,
      input: {
        stopId: string
        containerCount: number
        recipientName: string
        evidenceMediaId: string
        discrepancyReason?: string | null
        note?: string
        expectedVersion: number
      },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/visits/pickup`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    // --- F3: Intake, Inspection, Production/QC/Packing, DOKU Checkout & Handover ---
    receiveOrderIntake: (
      orderId: string,
      input: { actualBags: number; conditionNotes?: string; discrepancyReason?: string | null; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/receive`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    finalizeInspection: (orderId: string, input: InspectionRequest, idempotencyKey?: string) =>
      request<BillingSnapshot>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/finalize-inspection`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    transitionJob: (
      orderId: string,
      serviceId: string,
      input: {
        targetStatus: 'working' | 'qc' | 'rework' | 'packed'
        reason?: string
        packageCount?: number
        storageLocation?: string
        expectedVersion: number
      },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>(
        'POST',
        `/api/v1/staff/orders/${encodeURIComponent(orderId)}/jobs/${encodeURIComponent(serviceId)}/transition`,
        { body: input, idempotencyKey, needsIdempotency: true },
      ),

    markOrderReady: (orderId: string, idempotencyKey?: string) =>
      request<BillingSnapshot>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/ready`, {
        body: {},
        idempotencyKey,
        needsIdempotency: true,
      }),

    getOrderInvoice: (orderId: string) =>
      request<Invoice>('GET', `/api/v1/orders/${encodeURIComponent(orderId)}/invoice`),

    createOrderCheckout: (orderId: string, idempotencyKey?: string) =>
      request<Checkout>('POST', `/api/v1/orders/${encodeURIComponent(orderId)}/checkout`, {
        body: {},
        idempotencyKey,
        needsIdempotency: true,
      }),

    getOrderPayment: (orderId: string) =>
      request<PaymentSnapshot>('GET', `/api/v1/orders/${encodeURIComponent(orderId)}/payment`),

    scheduleOrderDelivery: (
      orderId: string,
      input: { slotId: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/delivery-schedule`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    dispatchRelease: (
      orderId: string,
      input: { batchId: string; packageCount: number; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/dispatch-release`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    failCourierVisit: (
      orderId: string,
      input: { stopId: string; reason: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/visits/fail`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    receiveFailedReturn: (
      orderId: string,
      input: { stopId: string; packageCount: number; note?: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/failed-return`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    completeCourierDelivery: (
      orderId: string,
      input: { stopId: string; containerCount: number; recipientName: string; evidenceMediaId: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/visits/deliver`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    completeBranchHandover: (
      orderId: string,
      input: { packageCount: number; recipientName: string; evidenceMediaId: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/branch-handover`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    recordSmartlinkPosReference: (
      invoiceId: string,
      input: { provider?: 'smartlink' | 'manual_pos'; outletCode: string; transactionId: string; observedAmountIdr: number },
      idempotencyKey?: string,
    ) =>
      request<ReconciliationCase>('POST', `/api/v1/staff/invoices/${encodeURIComponent(invoiceId)}/pos-reference`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    // --- F4: Staff Cancel, Claims, Split-Authority Refunds, Notifications & Scoped Reports ---
    cancelStaffOrder: (
      orderId: string,
      input: { reason: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/cancel`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    submitOrderClaim: (
      orderId: string,
      input: { category: string; note: string; affectedServiceIds?: string[]; mediaIds?: string[]; escalateLate?: boolean },
      idempotencyKey?: string,
    ) =>
      request<Claim>('POST', `/api/v1/orders/${encodeURIComponent(orderId)}/claims`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    escalateClaim: (claimId: string, input: { note: string; expectedVersion: number }, idempotencyKey?: string) =>
      request<Claim>('POST', `/api/v1/staff/claims/${encodeURIComponent(claimId)}/escalate`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    decideClaim: (
      claimId: string,
      input: { status: 'approved' | 'rejected'; note: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<Claim>('POST', `/api/v1/staff/claims/${encodeURIComponent(claimId)}/decide`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    proposeRefund: (
      input: { receiptId: string; claimId?: string | null; amountIdr: number; reason: string },
      idempotencyKey?: string,
    ) =>
      request<Refund>('POST', '/api/v1/staff/refunds', { body: input, idempotencyKey, needsIdempotency: true }),

    decideRefund: (
      refundId: string,
      input: { decision: 'approve' | 'reject'; approvedAmountIdr?: number; note: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<Refund>('POST', `/api/v1/staff/refunds/${encodeURIComponent(refundId)}/decision`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    recordRefundExecution: (
      refundId: string,
      input: { executedAmountIdr: number; executionReference: string; executionProofMediaId: string; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<Refund>('POST', `/api/v1/staff/refunds/${encodeURIComponent(refundId)}/execution`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    listNotifications: () => request<NotificationItem[]>('GET', '/api/v1/notifications'),

    markNotificationRead: (notificationId: string) =>
      request<void>('POST', `/api/v1/notifications/${encodeURIComponent(notificationId)}/read`),

    getReportsSummary: (from: string, to: string, branchId?: string) =>
      request<SummaryReport>(
        'GET',
        `/api/v1/staff/reports/summary?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}${branchId ? `&branchId=${encodeURIComponent(branchId)}` : ''}`,
      ),

    // --- Full Production Parity Helpers & Remaining Endpoints ---
    createEstimate: (input: {
      branchId: string
      requestedLines: { serviceId: string; estimatedQty?: number | null }[]
      returnMethod: 'delivery' | 'branch'
      promoCode?: string | null
    }) => request<EstimateResponse>('POST', '/api/v1/estimates', { body: input }),

    updateAddress: (addressId: string, input: Partial<CreateAddressInput> & { expectedVersion: number }) =>
      request<Address>('PATCH', `/api/v1/addresses/${encodeURIComponent(addressId)}`, { body: input }),

    archiveAddress: (addressId: string) =>
      request<void>('DELETE', `/api/v1/addresses/${encodeURIComponent(addressId)}`),

    updateOrderHandoverPreference: (
      orderId: string,
      input: { returnMethod: 'delivery' | 'branch'; deliveryAddressId?: string | null; expectedVersion: number },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/orders/${encodeURIComponent(orderId)}/handover-preference`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    listSupportRequests: () => request<SupportRequestItem[]>('GET', '/api/v1/support-requests'),

    createSupportRequest: (
      input: { orderId?: string | null; category: string; subject: string; message: string },
      idempotencyKey?: string,
    ) =>
      request<SupportRequestItem>('POST', '/api/v1/support-requests', {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    getMediaSignedUrl: (mediaId: string) =>
      request<{ url: string; expiresAt: string }>('GET', `/api/v1/media/${encodeURIComponent(mediaId)}/url`),

    // Upload a File/Blob directly to R2 (or local dev receiver) via intent -> PUT -> complete.
    uploadMediaFile: async (
      file: Blob & { type?: string },
      input: { purpose: string; branchId?: string | null },
    ): Promise<MediaObject> => {
      const mimeType = file.type || 'image/jpeg'
      const intent = await request<MediaUploadIntentResponse>('POST', '/api/v1/media/upload-intents', {
        body: {
          purpose: input.purpose,
          mimeType,
          sizeBytes: file.size,
          branchId: input.branchId ?? null,
        },
        needsIdempotency: true,
      })
      const putRes = await fetcher(intent.uploadUrl, {
        method: 'PUT',
        headers: intent.requiredHeaders,
        body: file,
      })
      if (!putRes.ok) {
        throw new ApiError(putRes.status, {
          code: 'MEDIA_UPLOAD_PUT_FAILED',
          message: `Gagal mengunggah file media (${putRes.status}).`,
        })
      }
      return request<MediaObject>('POST', `/api/v1/media/${encodeURIComponent(intent.mediaId)}/complete`, {
        body: {},
      })
    },

    // Staff Orders, Master, Fleet, Policies, RBAC, Reconciliations & Audit
    listStaffOrders: (branchId?: string) =>
      request<OrderSummary[]>('GET', `/api/v1/staff/orders${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`),

    getStaffOrder: (orderId: string) =>
      request<OrderDetail>('GET', `/api/v1/staff/orders/${encodeURIComponent(orderId)}`),

    staffReschedulePickup: (
      orderId: string,
      input: { slotId: string; expectedVersion: number; reason?: string },
      idempotencyKey?: string,
    ) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/pickup-reschedule`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    listDispatchBatches: (branchId?: string) =>
      request<RouteBatch[]>('GET', `/api/v1/staff/batches${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`),

    startCourierVisit: (orderId: string, stopId: string, idempotencyKey?: string) =>
      request<OrderDetail>('POST', `/api/v1/staff/orders/${encodeURIComponent(orderId)}/visits/start`, {
        body: { stopId },
        idempotencyKey,
        needsIdempotency: true,
      }),

    listStaffServices: () => request<ServiceItem[]>('GET', '/api/v1/staff/services'),

    createStaffService: (
      input: {
        code: string
        name: string
        tagline?: string
        category: 'kiloan' | 'satuan' | 'khusus'
        unit: 'kg' | 'item' | 'pasang'
        bagLoadUnits?: number
        estimatedDurationHours?: number
        minQty?: number | null
        popular?: boolean
      },
      idempotencyKey?: string,
    ) =>
      request<ServiceItem>('POST', '/api/v1/staff/services', {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    listVehicles: (branchId?: string) =>
      request<Vehicle[]>('GET', `/api/v1/staff/vehicles${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`),

    listPolicies: () => request<PolicyVersion[]>('GET', '/api/v1/staff/policies'),

    createPolicy: (
      input: { scope: 'global' | 'branch'; branchId?: string | null; status?: 'draft' | 'published'; values: Record<string, unknown> },
      idempotencyKey?: string,
    ) =>
      request<PolicyVersion>('POST', '/api/v1/staff/policies', {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    listStaffUsers: () => request<StaffUser[]>('GET', '/api/v1/staff/users'),

    listStaffRoles: () => request<AccessRole[]>('GET', '/api/v1/staff/roles'),

    updateStaffRole: (
      roleId: string,
      input: { expectedVersion: number; name?: string; description?: string; permissions?: string[] },
      idempotencyKey?: string,
    ) =>
      request<AccessRole>('PATCH', `/api/v1/staff/roles/${encodeURIComponent(roleId)}`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    archiveStaffRole: (
      roleId: string,
      input: { active: boolean; expectedVersion: number; reason?: string },
      idempotencyKey?: string,
    ) =>
      request<AccessRole>('POST', `/api/v1/staff/roles/${encodeURIComponent(roleId)}/archive`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    createInvoiceAdjustment: (
      invoiceId: string,
      input: { kind: 'debit' | 'credit'; amountIdr: number; reason: string },
      idempotencyKey?: string,
    ) =>
      request<InvoiceAdjustment>('POST', `/api/v1/staff/invoices/${encodeURIComponent(invoiceId)}/adjustments`, {
        body: input,
        idempotencyKey,
        needsIdempotency: true,
      }),

    listReconciliations: (branchId?: string, state?: string) => {
      const qs = new URLSearchParams()
      if (branchId) qs.set('branchId', branchId)
      if (state) qs.set('state', state)
      const q = qs.toString()
      return request<ReconciliationCase[]>('GET', `/api/v1/staff/reconciliations${q ? `?${q}` : ''}`)
    },

    resolveReconciliation: (caseId: string, resolutionNote: string, idempotencyKey?: string) =>
      request<ReconciliationCase>('POST', `/api/v1/staff/reconciliations/${encodeURIComponent(caseId)}/resolve`, {
        body: { resolutionNote },
        idempotencyKey,
        needsIdempotency: true,
      }),

    listRefunds: () => request<Refund[]>('GET', '/api/v1/staff/refunds'),

    listStaffClaims: () => request<Claim[]>('GET', '/api/v1/staff/claims'),

    listAuditLogs: () => request<AuditLogEntry[]>('GET', '/api/v1/staff/audit-logs'),

    listReadiness: () => request<ReadinessItem[]>('GET', '/api/v1/staff/readiness'),
  }
}

export type LaundryMoeClient = ReturnType<typeof createLaundryMoeClient>
