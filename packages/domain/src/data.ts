import type { Checkout, Invoice, PaymentStatus } from './payments/contracts'
import { DEADLINE_HOURS, readyHours, deliveryLost } from './paymentPolicy'
export { DEADLINE_HOURS, readyHours, deliveryLost } from './paymentPolicy'
export type ServiceCategory = 'kiloan' | 'satuan' | 'khusus'

export type Service = {
  id: string
  name: string
  tagline: string
  category: ServiceCategory
  unit: 'kg' | 'item' | 'pasang'
  price: number
  duration: string
  image: string
  min?: number
  popular?: boolean
}

const img = (id: string) =>
  `https://images.unsplash.com/${id}?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=75&w=600&h=600`

export const services: Service[] = [
  {
    id: 'cks',
    name: 'Cuci Kering Setrika',
    tagline: 'Rapi, wangi, siap pakai',
    category: 'kiloan',
    unit: 'kg',
    price: 10000,
    duration: '2 hari',
    image: img('photo-1635274605638-d44babc08a4f'),
    min: 3,
    popular: true,
  },
  {
    id: 'ckl',
    name: 'Cuci Kering Lipat',
    tagline: 'Hemat untuk harian',
    category: 'kiloan',
    unit: 'kg',
    price: 8000,
    duration: '2 hari',
    image: img('photo-1582735689369-4fe89db7114c'),
    min: 3,
  },
  {
    id: 'str',
    name: 'Setrika Saja',
    tagline: 'Sudah dicuci, tinggal rapi',
    category: 'kiloan',
    unit: 'kg',
    price: 6000,
    duration: '1 hari',
    image: img('photo-1714321960831-c8753b534400'),
    min: 3,
  },
  {
    id: 'bed',
    name: 'Bed Cover',
    tagline: 'Single hingga king size',
    category: 'satuan',
    unit: 'item',
    price: 35000,
    duration: '3 hari',
    image: img('photo-1542728929-2b5d9a0c8d48'),
  },
  {
    id: 'jeans',
    name: 'Denim & Jaket',
    tagline: 'Perawatan untuk denim favoritmu',
    category: 'satuan',
    unit: 'item',
    price: 18000,
    duration: '3 hari',
    image: img('photo-1604176354204-9268737828e4'),
  },
  {
    id: 'shoe',
    name: 'Deep Clean Sepatu',
    tagline: 'Sol, bagian atas, dan tali',
    category: 'khusus',
    unit: 'pasang',
    price: 45000,
    duration: '4 hari',
    image: img('photo-1626379625260-7111605463e8'),
    popular: true,
  },
]

export const heroImage = img('photo-1604335398980-ededcadcc37d')

export const PICKUP_FEE = 5000

export type Address = {
  id: string
  label: string
  line: string
  note: string
  contact: string
  unit?: string
  floor?: string
  kind?: 'apartment' | 'house' | 'office'
  building?: string
  street?: string
  recipientName?: string
  recipientPhone?: string
  lat?: number
  lng?: number
  verify?: 'pending'
}

export const addresses: Address[] = [
  {
    id: 'home',
    label: 'Rumah',
    line: 'Area Tegalsari, Surabaya · alamat demo',
    note: 'Pagar hitam, sebelah warung Bu Sri',
    contact: 'Rina, 0812-3456-7890',
  },
  {
    id: 'office',
    label: 'Kantor',
    line: 'Area Darmo, Surabaya · alamat demo',
    note: 'Titip di resepsionis lantai 1',
    contact: 'Rina, 0812-3456-7890',
  },
]

export const branch = {
  name: 'LaundryMoe Surabaya Pusat',
  hours: '08.00–20.00 WIB',
  distance: '1,2 km',
}

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id-ID')

export type PriceLine = { label: string; qty: number; unit: string; price: number }

export type Order = {
  /** Presentation order for the complete customer demo journey. */
  demoSequence?: number
  demoCondition?: string
  branchId?: string
  customerId?: string
  returnAddressSnapshot?: Address
  bagDiscrepancy?: { expected: number; actual: number; reason: string; reporter: string; status: 'open' | 'resolved'; decision?: string }
  addressSnapshot?: Address
  customerName?: string
  assignedCourier?: string
  handover?: 'direct' | 'deposit' | 'unattended'
  handoverPhoto?: string
  priceVersion?: number
  rejectedPrice?: boolean
  disposition?: 'return_pending' | 'returned'
  jobs?: { serviceId: string; status: 'queued' | 'working' | 'qc' | 'rework' | 'packed'; reworks: number; qc?: { passed: boolean; at: string; by: string; note?: string }; assignedTo?: string; updatedAt?: string }[]
  packageCount?: number
  storageLocation?: string
  containers?: { id: string; code: string; kind: 'bag' | 'package'; sequence: number }[]
  custody?: { holder: 'customer' | 'courier' | 'branch' | 'recipient'; at: string; by: string }
  handoffs?: { id: string; at: string; by: string; kind: 'pickup' | 'intake' | 'dispatch' | 'failed_return' | 'delivery' | 'branch_handover'; count: number; note?: string; batchId?:string; driverId?:string; recipientName?:string; routeHandoverId?:string }[]
  proofName?: string
  pickupProof?: string
  handoverProof?: string
  pickupFailure?: string
  readyAt?: string
  handedOverAt?: string
  deliveryEligibilityLost?: boolean
  posReference?: string
  reconciliation?: 'pending' | 'matched' | 'discrepancy'
  reconciliationRecord?: { amount:number; invoiceId:string; invoiceTotal:number; at:string; by:string; staffId:string }
  paymentRecordedBy?: string
  paymentReference?: string
  paymentAmount?: number
  paymentEvidence?: string
  id: string
  code: string
  createdAt: string
  serviceIds: string[]
  addressId: string
  pickupSlot: string
  /** Canonical pickup-slot start in ISO format, derived from the selected slot (+07:00). */
  pickupAt?: string
  bags: number
  returnMethod: 'delivery' | 'branch'
  /** index into TIMELINE */
  stage: number
  pricing: 'estimated' | 'finalized'
  payment: PaymentStatus
  invoice?: Invoice
  paymentSource?: 'doku' | 'legacy' | 'demo'
  demoPaymentMethod?: 'qris' | 'bca-va' | 'mandiri-va'
  paidAt?: string
  deliveryPaymentDeadline?: string
  legacyPayment?: { status: string; reference?: string; evidence?: string; recordedBy?: string }
  estimate: PriceLine[]
  final?: PriceLine[]
  eta: string
  cancelled?: { reason: string; at?: string; by?: 'customer' | 'staff'; pickupAt?: string; deadline?: string }
  promo?: { code: string; amount: number }
  repeat?: 'weekly' | 'biweekly' | 'monthly'
  repeatSchedule?: { day: string; start: number; lastDay?: string }
  repeatParentId?: string
  note?: string
  claim?: Claim
  /** Legacy demo age; migrated to readyAt for the 24-hour deadline. */
  readyHoursAgo?: number
  /** hari sejak diserahkan (masa klaim 3 hari) */
  deliveredDaysAgo?: number
  delivery?: { slot: string; status: 'scheduled' | 'on_the_way' | 'failed' | 'delivered'; failReason?: string }
  pickupCode?: string
  paidVia?: { method: string; at: string; amount: number; receiptNo: string }
  checkout?: Checkout
  outletProof?: 'pending' | 'rejected'
  repeatPaused?: boolean
  returnAddressId?: string
  suggestedPromo?: string
}

export type RequestEvent = { id: string; at?: string; author: string; side: 'customer' | 'staff'; status: 'submitted' | 'need_info' | 'reviewing' | 'approved' | 'rejected' | 'refunded' | 'resolved'; text: string }
export type SupportRequest = {
  id: string
  customerId: string
  orderId?: string
  orderCode?: string
  branchId?: string
  stageSnapshot?: number
  type: string
  note: string
  status: 'submitted' | 'reviewing' | 'need_info' | 'resolved'
  createdAt: string
  updatedAt: string
  evidence?: Claim['evidence']
  history: RequestEvent[]
  decision?: string
  extra?: never
  refund?: never
  refundProof?: never
  escalation?: never
}
export type Claim = {
  type: string
  note: string
  status: 'submitted' | 'need_info' | 'reviewing' | 'approved' | 'rejected' | 'refunded'
  escalation?: boolean
  extra?: string[]
  decision?: string
  refundProof?: string
  refund?: number
  refundApproved?: { amount:number; at:string; by:string }
  affectedServices?: string[]
  evidence?: { name: string; dataUrl: string }[]
  history?: RequestEvent[]
}

export const claimExpired = (o: Order) => o.handedOverAt ? Date.now() - new Date(o.handedOverAt).getTime() > 48 * 3600000 : (o.deliveredDaysAgo ?? 0) > 2

export const TIMELINE = [
  'Pesanan diterima',
  'Kurir menuju alamat jemput',
  'Cucian dijemput',
  'Tiba di cabang',
  'Harga final & tagihan tersedia',
  'Cucian dirawat',
  'Siap & dikemas',
  'Pengantaran dijadwalkan',
  'Dalam pengantaran',
  'Diserahkan',
]

export const initialOrders: Order[] = [
  {
    id: 'o1',
    code: 'LM-240612-0183',
    createdAt: 'Rab, 12 Jun, 08.14 WIB',
    serviceIds: ['cks', 'bed'],
    addressId: 'home',
    pickupSlot: 'Rab, 12 Jun, 10.00–12.00',
    bags: 2,
    returnMethod: 'delivery',
    stage: 5,
    pricing: 'finalized',
    payment: 'unpaid',
    estimate: [
      { label: 'Cuci Kering Setrika', qty: 5, unit: 'kg', price: 10000 },
      { label: 'Bed Cover', qty: 1, unit: 'item', price: 35000 },
      { label: 'Biaya jemput-antar', qty: 1, unit: '', price: PICKUP_FEE },
    ],
    final: [
      { label: 'Cuci Kering Setrika', qty: 6.4, unit: 'kg', price: 10000 },
      { label: 'Bed Cover (king)', qty: 1, unit: 'item', price: 35000 },
      { label: 'Biaya jemput-antar', qty: 1, unit: '', price: PICKUP_FEE },
    ],
    eta: 'Jum, 14 Jun, 16.00 WIB',
  },
  {
    id: 'o2',
    code: 'LM-240610-0171',
    createdAt: 'Sen, 10 Jun, 19.40 WIB',
    serviceIds: ['shoe'],
    addressId: 'office',
    pickupSlot: 'Sel, 11 Jun, 08.00–10.00',
    bags: 1,
    returnMethod: 'branch',
    stage: 5,
    pricing: 'finalized',
    payment: 'unpaid',
    estimate: [
      { label: 'Deep Clean Sepatu', qty: 2, unit: 'pasang', price: 45000 },
      { label: 'Biaya jemput', qty: 1, unit: '', price: PICKUP_FEE },
    ],
    eta: 'Sab, 15 Jun, 12.00 WIB',
  },
  {
    id: 'o3',
    code: 'LM-240601-0122',
    createdAt: 'Sab, 1 Jun, 09.02 WIB',
    serviceIds: ['ckl'],
    addressId: 'home',
    pickupSlot: 'Sab, 1 Jun, 10.00–12.00',
    bags: 1,
    returnMethod: 'delivery',
    stage: 9,
    pricing: 'finalized',
    payment: 'paid',
    estimate: [
      { label: 'Cuci Kering Lipat', qty: 4.2, unit: 'kg', price: 8000 },
      { label: 'Biaya jemput-antar', qty: 1, unit: '', price: PICKUP_FEE },
    ],
    eta: 'Diserahkan Sen, 3 Jun',
    deliveredDaysAgo: 9,
    claim: { type: 'Barang rusak', note: 'Kancing kemeja biru lepas 2 buah', status: 'submitted', extra: ['1 foto'] },
    paidVia: { method: 'QRIS', at: 'Sab, 1 Jun, 14.20 WIB', amount: 38600, receiptNo: 'RCP-240601-0122' },
  },
  {
    id: 'o4',
    code: 'LM-240609-0165',
    createdAt: 'Min, 9 Jun, 10.12 WIB',
    serviceIds: ['ckl'],
    addressId: 'home',
    pickupSlot: 'Min, 9 Jun, 13.00–15.00',
    bags: 1,
    returnMethod: 'delivery',
    stage: 6,
    readyHoursAgo: 26,
    pricing: 'finalized',
    payment: 'unpaid',
    estimate: [
      { label: 'Cuci Kering Lipat', qty: 5, unit: 'kg', price: 8000 },
      { label: 'Biaya jemput-antar', qty: 1, unit: '', price: PICKUP_FEE },
    ],
    eta: 'Siap sejak Sen, 10 Jun',
  },
  {
    id: 'o5',
    code: 'LM-240608-0158',
    createdAt: 'Sab, 8 Jun, 08.30 WIB',
    serviceIds: ['jeans'],
    addressId: 'office',
    pickupSlot: 'Sab, 8 Jun, 10.00–12.00',
    bags: 1,
    returnMethod: 'delivery',
    stage: 8,
    pricing: 'finalized',
    payment: 'paid',
    paidVia: { method: 'Virtual Account BCA', at: 'Sen, 10 Jun, 09.10 WIB', amount: 59000, receiptNo: 'RCP-240610-0158' },
    delivery: { slot: 'Hari ini, 13.00–15.00', status: 'on_the_way' },
    estimate: [
      { label: 'Denim & Jaket', qty: 3, unit: 'item', price: 18000 },
      { label: 'Biaya jemput-antar', qty: 1, unit: '', price: PICKUP_FEE },
    ],
    eta: 'Hari ini, 13.00–15.00',
  },
]

export const estimateIncomplete = (o: Order) => o.pricing === 'estimated' && o.serviceIds.some((id) => !o.estimate.some((line) => line.label === services.find((s) => s.id === id)?.name))

export const lineTotal = (lines: PriceLine[]) =>
  lines.reduce((s, l) => s + Math.round(l.qty * l.price), 0)

export const orderDiscount = (order: Order) => Math.max(0, Math.min(order.promo?.amount ?? 0, lineTotal(order.final ?? order.estimate)))

export type StatusInfo = {
  label: string
  tone: 'brand' | 'amber' | 'green' | 'neutral'
  hint: string
  action?: 'pay' | 'reorder' | 'track' | 'pickup' | 'help' | 'reschedule'
  actionLabel?: string
}

export function statusOf(o: Order): StatusInfo {
  if (o.rejectedPrice && o.disposition === 'returned') return { label: 'Selesai', tone: 'neutral', hint: 'Cucian sudah dikembalikan.', action: 'reorder', actionLabel: 'Pesan lagi' }
  if (o.rejectedPrice) return { label: 'Diproses', tone: 'green', hint: 'Cabang sedang mengatur pengembalian cucianmu.', action: 'help', actionLabel: 'Hubungi cabang' }
  if (o.cancelled)
    return { label: 'Dibatalkan', tone: 'neutral', hint: `Pesanan dibatalkan: ${o.cancelled.reason}.`, action: 'reorder', actionLabel: 'Pesan lagi' }
  if (o.stage >= 9)
    return {
      label: 'Selesai',
      tone: 'neutral',
      hint: 'Cucianmu sudah diserahkan. Terima kasih!',
      action: 'reorder',
      actionLabel: 'Pesan lagi',
    }
  const base: StatusInfo = { label: o.stage >= 7 ? 'Diantar' : o.stage >= 6 ? 'Siap' : o.stage >= 3 ? 'Diproses' : 'Penjemputan', tone: o.stage <= 2 ? 'amber' : 'green', hint: '', action: 'track', actionLabel: 'Lacak pesanan' }
  if (o.pickupFailure && o.stage <= 1)
    return { ...base, hint: `Penjemputan terkendala: ${o.pickupFailure}`, action: 'reschedule', actionLabel: 'Atur ulang jemput' }
  if (o.delivery?.status === 'failed')
    return { ...base, hint: `Pengantaran terkendala${o.delivery.failReason ? `: ${o.delivery.failReason}` : ''}. Cabang akan mengatur pengantaran ulang.`, action: 'help', actionLabel: 'Hubungi cabang' }
  if (o.stage >= 7 && o.payment === 'paid' && !deliveryLost(o))
    return { ...base, hint: o.delivery?.status === 'on_the_way' ? 'Kurir menuju alamatmu.' : `Jadwal antar: ${o.delivery?.slot ?? 'menunggu pembaruan cabang'}.` }
  if (o.stage >= 6 && o.payment !== 'paid') {
    if (deliveryLost(o))
      return { ...base, hint: 'Batas pembayaran sudah lewat. Lunasi lalu ambil di cabang.', action: 'pay', actionLabel: o.payment === 'pending' ? 'Cek pembayaran' : 'Bayar tagihan' }
    return { ...base, hint: o.payment === 'pending' ? 'Pembayaran belum terkonfirmasi.' : o.returnMethod === 'delivery' ? `Lunasi dalam ${Math.max(0, Math.ceil(DEADLINE_HOURS - readyHours(o)))} jam agar cucian bisa diantar.` : 'Lunasi lalu ambil di cabang.', action: 'pay', actionLabel: o.payment === 'pending' ? 'Cek pembayaran' : 'Bayar tagihan' }
  }
  if (o.stage >= 6 && o.payment === 'paid' && (o.returnMethod === 'branch' || deliveryLost(o)))
    return { ...base, hint: 'Cucian siap diambil di cabang. Pembayaran sudah lunas.', action: 'pickup', actionLabel: 'Lihat kode ambil' }
  if (o.stage >= 6 && o.payment === 'paid' && !o.delivery)
    return { ...base, hint: 'Pembayaran sudah lunas. Cabang sedang mengatur pengantaranmu.' }
  if (o.payment === 'pending')
    return { ...base, hint: 'Pembayaran belum terkonfirmasi. Cucian tetap dirawat.', action: 'pay', actionLabel: 'Cek pembayaran' }
  if (o.stage >= 4 && o.pricing === 'finalized' && o.payment === 'unpaid')
    return {
      ...base,
      hint: o.stage === 4 ? 'Pemeriksaan selesai. Tagihan final tersedia.' : 'Cucian sedang dirawat. Tagihan tersedia.',
      action: 'pay',
      actionLabel: 'Bayar tagihan',
    }
  const hints: Record<number, string> = { 0: `Jadwal jemput: ${o.pickupSlot}.`, 1: 'Kurir menuju alamat jemput.', 2: 'Cucian sudah dijemput dan dibawa ke cabang.', 3: 'Cucian sedang diperiksa di cabang.', 4: 'Pemeriksaan selesai. Tagihan final tersedia.', 5: 'Cucian sedang dirawat. Pembayaran sudah lunas.' }
  return { ...base, hint: hints[o.stage] ?? 'Cek perkembangan cucianmu di detail pesanan.' }
}

export const toneClass: Record<StatusInfo['tone'], string> = {
  brand: 'bg-brand text-white',
  amber: 'bg-amber-100 text-amber-800',
  green: 'bg-emerald-100 text-emerald-800',
  neutral: 'bg-neutral-100 text-neutral-600',
}
