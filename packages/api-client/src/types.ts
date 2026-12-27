// F1 API contract types mirroring api/openapi.yaml.
// Run `pnpm --filter @laundrymoe/api-client generate:types` once openapi-typescript is installed to generate full schema types.

export interface ApiErrorPayload {
  code: string
  message: string
  fields?: Record<string, string[]>
  currentVersion?: number
  requestId?: string
}

export interface GeoPoint {
  lat: number
  lng: number
}

export interface GeoMultiPolygon {
  type: 'MultiPolygon'
  coordinates: number[][][][]
}

export type CoverageType = 'radius' | 'polygon'
export type BranchStatus = 'active' | 'inactive' | 'archived'

export interface Branch {
  id: string
  code: string
  name: string
  timezone: string
  addressText: string
  phone: string
  location: GeoPoint
  coverageType: CoverageType
  radiusMeters: number | null
  coverage: GeoMultiPolygon | null
  coverageVersionNo: number
  priority: number
  operatingHours: Record<string, unknown>
  status: BranchStatus
  version: number
  createdAt: string
  updatedAt: string
}

export interface CreateBranchInput {
  code: string
  name: string
  timezone?: string
  addressText: string
  phone?: string
  location: GeoPoint
  coverageType: CoverageType
  radiusMeters?: number | null
  coverage?: GeoMultiPolygon | null
  priority?: number
  operatingHours?: Record<string, unknown>
}

export interface UpdateBranchInput {
  expectedVersion: number
  name?: string
  addressText?: string
  phone?: string
  location?: GeoPoint
  priority?: number
  operatingHours?: Record<string, unknown>
  status?: 'active' | 'inactive'
}

export interface UpdateBranchCoverageInput {
  expectedVersion: number
  coverageType: CoverageType
  radiusMeters?: number | null
  coverage?: GeoMultiPolygon | null
  priority?: number
  reason: string
}

export interface CoveragePreviewResponse {
  currentCoveredAddresses: number
  nextCoveredAddresses: number
  newlyUncoveredAddresses: number
  newlyCoveredAddresses: number
}

export interface BranchCoverageVersion {
  id: string
  branchId: string
  versionNo: number
  coverageType: CoverageType
  radiusMeters: number | null
  coverage: GeoMultiPolygon | null
  priority: number
  reason: string
  affectedAddressCount: number
  createdAt: string
}

export interface CoverageCheckResponse {
  covered: boolean
  reason: string | null
  recommendedBranchId: string | null
  eligibleBranches: {
    branchId: string
    code: string
    name: string
    distanceMeters: number
    priority: number
    coverageVersionId: string
  }[]
}

export interface OtpRequestInput {
  channel: 'whatsapp' | 'email'
  destination: string
  purpose?: 'customer_login' | 'phone_verify' | 'email_verify'
}

export interface OtpRequestResult {
  challengeId: string
  channel: 'whatsapp' | 'email'
  expiresAt: string
  resendAfterSeconds: number
}

export interface CustomerProfile {
  id: string
  name: string
  phoneE164?: string | null
  email?: string | null
  active: boolean
  createdAt: string
}

export interface CustomerSessionResponse {
  customer: CustomerProfile
  csrfToken: string
  isNewCustomer: boolean
}

export interface InternalUser {
  id: string
  name: string
  email: string
  phoneE164?: string | null
  active: boolean
  accessRevision: number
  version: number
  createdAt: string
}

export interface StaffLoginResponse {
  requiresTotp: boolean
  csrfToken: string
  user: InternalUser
}

export interface EffectiveAccessResponse {
  user: InternalUser
  accessRevision: number
  globalPermissions: string[]
  branchScopes: { branchId: string; branchName: string; permissions: string[] }[]
  provenance: {
    assignmentId: string
    roleId: string
    roleName: string
    scope: 'branch' | 'global'
    branchId: string | null
    permissions: string[]
  }[]
}

// --- F2: Catalog, Slots, Addresses, Orders, Dispatch, Courier Visits, Media ---

export interface ServiceItem {
  id: string
  code: string
  name: string
  tagline: string
  category: 'kiloan' | 'satuan' | 'khusus'
  unit: 'kg' | 'item' | 'pasang'
  bagLoadUnits: number
  estimatedDurationHours: number
  minQty: number | null
  popular: boolean
  active: boolean
  branchPriceIdr?: number | null
  pickupFeeIdr?: number | null
}

export interface Slot {
  id: string
  branchId: string
  slotType: 'pickup' | 'delivery' | 'both'
  serviceDate: string
  startsAt: string
  endsAt: string
  cutoffAt: string
  label: string
  maxStops: number
  maxUnits: number
  reservedStops: number
  reservedUnits: number
  closed: boolean
  available: boolean
  version: number
}

export interface Address {
  id: string
  label: string
  kind: 'house' | 'apartment' | 'office'
  addressLine: string
  landmarkNote: string
  recipientName: string
  recipientPhone: string
  location: GeoPoint | null
  coordinateSource: 'pin' | 'gps' | 'manual_pending'
  verificationStatus: 'verified' | 'pending'
  isDefault: boolean
  version: number
}

export interface CreateAddressInput {
  label: string
  kind?: 'house' | 'apartment' | 'office'
  addressLine: string
  landmarkNote?: string
  recipientName: string
  recipientPhone: string
  location?: GeoPoint | null
  isDefault?: boolean
}

export interface CreateOrderInput {
  pickupAddressId: string
  pickupSlotId: string
  requestedLines: { serviceId: string; estimatedQty?: number | null; notes?: string }[]
  bagCount: number
  pickupHandoverMode: 'direct' | 'deposit' | 'unattended'
  handoverPhotoMediaId?: string | null
  returnMethod: 'delivery' | 'branch'
  promoCode?: string | null
  customerNote?: string
  acceptedPolicyVersionId: string
}

export interface OrderSummary {
  id: string
  publicNumber: string
  branchId: string
  customerId: string
  lifecycle: 'confirmed' | 'in_fulfillment' | 'completed' | 'cancelled'
  pricingStatus: 'estimated' | 'finalized'
  paymentStatus: 'unpaid' | 'pending' | 'paid'
  handoverStatus: string
  custodyHolder: 'customer' | 'courier' | 'branch' | 'recipient'
  customerPhase: number
  returnMethod: 'delivery' | 'branch'
  bagCount: number
  pickupAt: string
  deliveryEligibilityLost: boolean
  version: number
  createdAt: string
}

export interface OrderDetail extends OrderSummary {
  containers: { id: string; orderId: string; kind: 'bag' | 'package'; sequenceNo: number; code: string; qrPayload: string }[]
  canSelfCancel: boolean
}

export interface MediaUploadIntentResponse {
  mediaId: string
  uploadUrl: string
  uploadMethod: 'PUT'
  requiredHeaders: Record<string, string>
  expiresAt: string
}

export interface MediaObject {
  id: string
  purpose: string
  mimeType: string
  sizeBytes: number
  status: 'pending' | 'available' | 'quarantined' | 'deleted'
  createdAt: string
}

export interface RouteStop {
  id: string
  batchId: string
  orderId: string
  orderPublicNumber: string
  visitType: 'pickup' | 'delivery' | 'return'
  sequenceNo: number
  state: 'scheduled' | 'assigned' | 'en_route' | 'succeeded' | 'failed' | 'cancelled'
}

export interface RouteBatch {
  id: string
  branchId: string
  slotId: string
  courierId: string
  courierName: string
  state: 'draft' | 'locked' | 'departed' | 'completed' | 'cancelled'
  stops: RouteStop[]
  version: number
  createdAt: string
}

// --- F3: Operations, Billing & DOKU Payment Contract (exact parity with payments.openapi.json) ---

export interface PriceLine {
  label: string
  qty: number
  unit: string
  price: number
}

export interface Invoice {
  id: string
  number: string
  issuedAt: string
  currency: 'IDR'
  lines: PriceLine[]
  subtotal: number
  discount: number
  total: number
}

export interface Checkout {
  id: string
  invoiceId: string
  status: 'pending' | 'succeeded' | 'failed' | 'expired'
  url?: string
  expiresAt: string
}

export interface PaymentSnapshot {
  orderId: string
  invoiceId: string
  payment: 'unpaid' | 'pending' | 'paid'
  source: 'doku'
  paidAt?: string
  amount?: number
  reference?: string
  method?: string
  checkout?: Checkout
  readyAt?: string
  deliveryPaymentDeadline?: string
  deliveryEligibilityLost: boolean
  serverTime: string
}

export interface BillingSnapshot {
  orderId: string
  stage: 5 | 6
  pricing: 'finalized'
  invoice: Invoice
  payment: 'unpaid' | 'pending' | 'paid'
  readyAt?: string
  deliveryPaymentDeadline?: string
}

export interface InspectionRequest {
  bags: number
  quantities: { serviceId: string; quantity: number }[]
  condition: string
  evidenceId: string
  expectedVersion?: number
}

export interface ReconciliationCase {
  id: string
  branchId: string
  invoiceId: string | null
  source: 'smartlink' | 'doku_webhook' | 'doku_settlement'
  expectedAmountIdr: number
  observedAmountIdr: number
  state: 'open' | 'investigating' | 'reconciled'
  resolutionNote: string | null
  createdAt: string
  resolvedAt: string | null
}

// --- F4: Claims, Split-Authority Refunds, Support, Inbox, Reports & Audit ---

export interface Refund {
  id: string
  receiptId: string
  orderId: string
  branchId: string
  claimId: string | null
  status: 'proposed' | 'approved' | 'rejected' | 'succeeded' | 'failed'
  proposedAmountIdr: number
  proposedReason: string
  proposedAt: string
  approvedAmountIdr: number | null
  approvedAt: string | null
  decisionNote: string | null
  executedAmountIdr: number | null
  executionReference: string | null
  executionProofMediaId: string | null
  executedAt: string | null
  version: number
}

export interface Claim {
  id: string
  orderId: string
  branchId: string
  category: string
  note: string
  affectedServiceIds: string[]
  mediaIds: string[]
  status: 'submitted' | 'need_info' | 'reviewing' | 'approved' | 'rejected' | 'refunded'
  escalated: boolean
  decisionNote: string | null
  refund?: Refund | null
  submittedAt: string
  version: number
}

export interface NotificationItem {
  id: string
  eventKey: string
  title: string
  body: string
  deepLink: string
  readAt: string | null
  createdAt: string
}

export interface SummaryReport {
  orderCount: number
  completedCount: number
  openClaimCount: number
  grossPaidIdr: number | null
  refundedIdr: number | null
}

export interface Vehicle {
  id: string
  branchId: string
  code: string
  name: string
  plateNumber: string
  maxStops: number
  maxUnits: number
  active: boolean
  version: number
}

export interface PolicyVersion {
  id: string
  scope: 'global' | 'branch'
  branchId: string | null
  versionNo: number
  status: 'draft' | 'published' | 'superseded'
  values: Record<string, unknown>
  effectiveFrom: string | null
  createdAt: string
}

export interface AccessRole {
  id: string
  slug: string | null
  name: string
  description: string
  templateKey: string | null
  active: boolean
  version: number
  permissions: string[]
  createdAt: string
}

export interface StaffUser {
  id: string
  name: string
  email: string | null
  phone: string | null
  active: boolean
  version: number
  createdAt: string
}

export interface InvoiceAdjustment {
  id: string
  invoiceId: string
  branchId: string
  kind: 'debit' | 'credit'
  amountIdr: number
  reason: string
  approvedBy: string
  createdAt: string
}

export interface EstimateResponse {
  branchId: string
  lines: PriceLine[]
  subtotalIdr: number
  pickupFeeIdr: number
  discountIdr: number
  estimatedTotalIdr: number
  estimateIncomplete: boolean
  promoApplied: string | null
  promoError: string | null
  expiresAt: string
}

export interface SupportRequestItem {
  id: string
  orderId: string | null
  branchId: string | null
  category: string
  subject: string
  status: string
  createdAt: string
}

export interface AuditLogEntry {
  id: string
  action: string
  actorName: string
  branchId: string | null
  entityType: string
  entityId: string
  reason: string
  createdAt: string
}

export interface ReadinessItem {
  id: string
  category: string
  code: string
  title: string
  status: string
  updatedAt: string
}
