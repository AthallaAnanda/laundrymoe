import type { PriceLine } from '../data'

export type CheckoutStatus = 'pending' | 'succeeded' | 'failed' | 'expired'
export type PaymentStatus = 'unpaid' | 'pending' | 'paid'
export type Invoice = {
  id: string
  number: string
  issuedAt: string
  currency: 'IDR'
  lines: PriceLine[]
  subtotal: number
  discount: number
  total: number
}
export type Checkout = {
  id: string
  invoiceId: string
  status: CheckoutStatus
  url?: string
  expiresAt: string
}
export type PaymentSnapshot = {
  orderId: string
  invoiceId: string
  payment: PaymentStatus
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
export type InspectionRequest = {
  bags: number
  quantities: { serviceId: string; quantity: number }[]
  condition: string
  evidenceId: string
}
export type BillingSnapshot = {
  orderId: string
  stage: 5 | 6
  pricing: 'finalized'
  invoice: Invoice
  payment: PaymentStatus
  readyAt?: string
  deliveryPaymentDeadline?: string
}
