import { deliveryLost, TIMELINE, type Order } from './data'

export const TRACKING_PHASES = [
  { id: 'pickup', title: 'Penjemputan', short: 'Jemput' },
  { id: 'care', title: 'Diproses', short: 'Diproses' },
  { id: 'ready', title: 'Siap', short: 'Siap' },
  { id: 'delivery', title: 'Diantar', short: 'Diantar' },
  { id: 'complete', title: 'Selesai', short: 'Selesai' },
] as const

export type OrderTrackingPhase = typeof TRACKING_PHASES[number]['id']
export type TrackingLeg = 'pickup' | 'delivery'
export type TrackingAction = 'pay' | 'pickup' | 'reorder' | 'reschedule' | 'help'
export type TrackingState = 'scheduled' | 'collecting' | 'collected' | 'inspecting' | 'invoiced' | 'caring' | 'ready' | 'delivery-scheduled' | 'delivering' | 'branch-pickup' | 'complete' | 'cancelled' | 'return-pending' | 'returned' | 'pickup-failed' | 'delivery-failed'
export type TrackingPresentation = {
  phase: OrderTrackingPhase
  phaseIndex: number
  state: TrackingState
  title: string
  description: string
  exception: boolean
  branchReturn: boolean
  mapLeg?: TrackingLeg
  payment: 'hidden' | 'unpaid' | 'pending' | 'paid'
  primary?: { action: TrackingAction; label: string }
}

/** Only expose information relevant to the current phase. */
export function getOrderTrackingState(order: Order): TrackingPresentation {
  const phaseIndex = order.stage >= 9 ? 4 : order.stage >= 7 ? 3 : order.stage >= 6 ? 2 : order.stage >= 3 ? 1 : 0
  const branchReturn = order.returnMethod === 'branch' || deliveryLost(order)
  const payment: TrackingPresentation['payment'] = order.pricing !== 'finalized' || order.stage < 4 || phaseIndex === 4
    ? 'hidden' : order.payment === 'paid' ? 'paid' : order.payment === 'pending' ? 'pending' : 'unpaid'
  const base: TrackingPresentation = { phase: TRACKING_PHASES[phaseIndex].id, phaseIndex, state: 'scheduled', title: '', description: '', exception: false, branchReturn, payment }
  const exception = (state: TrackingState, title: string, description: string, primary?: TrackingPresentation['primary']): TrackingPresentation => ({ ...base, state, title, description, exception: true, payment: 'hidden', primary })

  if (order.rejectedPrice && order.disposition === 'returned') return exception('returned', 'Cucian sudah dikembalikan', 'Cucian dikembalikan setelah perubahan harga ditolak.', { action: 'reorder', label: 'Pesan lagi' })
  if (order.cancelled) return exception('cancelled', 'Pesanan dibatalkan', order.cancelled.reason, { action: 'reorder', label: 'Pesan lagi' })
  if (order.rejectedPrice) return exception('return-pending', 'Pengembalian sedang diatur', 'Harga final ditolak. Cabang akan menindaklanjuti pengembalian cucianmu.', { action: 'help', label: 'Bantuan pesanan' })
  if (order.pickupFailure && order.stage <= 1) return exception('pickup-failed', 'Penjemputan terkendala', order.pickupFailure, { action: 'reschedule', label: 'Atur ulang penjemputan' })
  if (order.delivery?.status === 'failed' && order.stage < 9) {
    const awaitingReturn = order.custody?.holder === 'courier'
    const description = [order.delivery.failReason, awaitingReturn ? 'Paket masih dibawa kurir untuk dikembalikan ke cabang. Tindak lanjut dilakukan setelah cabang menerima kembali paket.' : branchReturn ? 'Paket sudah di cabang. Layanan antar tidak tersedia; ambil setelah tagihan lunas.' : 'Cabang menindaklanjuti penjadwalan ulang.'].filter(Boolean).join(' ')
    return { ...exception('delivery-failed', 'Pengantaran terkendala', description), payment,
      primary: payment === 'unpaid' || payment === 'pending' ? { action: 'pay', label: 'Bayar tagihan' } : branchReturn && !awaitingReturn ? { action: 'pickup', label: 'Lihat kode ambil' } : { action: 'help', label: 'Hubungi cabang' } }
  }

  if (order.stage >= 9) return { ...base, state: 'complete', title: 'Cucianmu sudah kembali', description: 'Terima kasih sudah memakai LaundryMoe.', primary: { action: 'reorder', label: 'Pesan lagi' } }
  if (order.stage === 0) return { ...base, state: 'scheduled', title: 'Jadwal jemput sudah dibuat', description: 'Siapkan cucian dalam kantong tertutup sebelum kurir tiba.' }
  if (order.stage === 1) return { ...base, state: 'collecting', mapLeg: 'pickup', title: 'Kurir menuju alamatmu', description: 'Siapkan cucian sesuai cara serah terima yang kamu pilih.' }
  if (order.stage === 2) return { ...base, state: 'collected', title: 'Cucian sudah dijemput', description: 'Cucianmu sedang dibawa ke cabang untuk diperiksa.' }
  if (order.stage <= 3 || order.stage === 4 && order.pricing !== 'finalized') return { ...base, state: 'inspecting', title: 'Cucianmu sedang diperiksa', description: 'Kami cek kondisi, berat, dan jumlahnya. Harga final dan tagihan tersedia setelah pemeriksaan.' }

  const paymentAction: TrackingPresentation['primary'] = payment === 'unpaid' || payment === 'pending' ? { action: 'pay', label: payment === 'pending' ? 'Cek pembayaran' : 'Bayar tagihan' } : undefined
  if (order.stage === 4) return { ...base, state: 'invoiced', title: 'Pemeriksaan selesai', description: 'Harga final dan tagihan sudah tersedia. Cucian akan masuk perawatan.', primary: paymentAction }
  if (order.stage === 5) return { ...base, state: 'caring', title: 'Cucianmu sedang dirawat', description: 'Cek progres tiap layanan di bawah ini. Pembaruan tersedia di Notifikasi.', primary: paymentAction }
  if (branchReturn) return { ...base, state: 'branch-pickup', title: deliveryLost(order) ? 'Cucian perlu diambil di cabang' : 'Cucianmu siap diambil', description: deliveryLost(order) ? payment === 'paid' ? 'Layanan antar tidak lagi tersedia untuk pesanan ini. Tagihan sudah lunas; ambil cucian di cabang.' : 'Batas pembayaran 24 jam sejak seluruh cucian siap sudah lewat. Layanan antar tidak lagi tersedia. Lunasi tagihan, lalu ambil di cabang.' : payment === 'paid' ? 'Tunjukkan kode ambil kepada tim cabang.' : payment === 'pending' ? 'Pembayaran belum terkonfirmasi. Cek status pembayaran sebelum mengambil cucian.' : 'Lunasi tagihan sebelum mengambil cucian di cabang.', primary: paymentAction ?? (payment === 'paid' ? { action: 'pickup', label: 'Lihat kode ambil' } : undefined) }
  if (order.stage === 8 && payment === 'paid') return { ...base, state: 'delivering', mapLeg: 'delivery', title: 'Cucian menuju alamatmu', description: 'Kurir sedang mengantarkan cucianmu.' }
  if (order.stage === 7 && order.delivery) return { ...base, state: 'delivery-scheduled', title: 'Jadwal antar sudah dibuat', description: `Cabang menjadwalkan pengantaran ${order.delivery.slot}. Siapkan penerima di alamat tujuan.`, primary: paymentAction }
  return { ...base, state: 'ready', title: payment === 'paid' ? 'Siap diantar kembali' : 'Cucianmu sudah siap', description: payment === 'paid' ? 'Pembayaran sudah lunas. Cabang sedang mengatur pengantaranmu. Jadwal akan muncul di pesanan dan Notifikasi.' : payment === 'pending' ? 'Pembayaran belum terkonfirmasi. Cek status dan batas pembayaran agar cucian tetap bisa diantar.' : 'Lunasi tagihan agar cabang bisa mengatur pengantaran cucianmu.', primary: paymentAction }
}

export function getTrackingHistory(order: Order) {
  const presentation = getOrderTrackingState(order)
  return TIMELINE.flatMap((title, stage) => {
    if (stage > order.stage || stage === 4 && !order.final || presentation.branchReturn && [7, 8].includes(stage)) return []
    if (stage === order.stage && presentation.exception) return []
    return [{ stage, title: stage === 1 ? 'Kurir menuju alamat jemput' : stage === 7 ? 'Pengantaran dijadwalkan' : stage === 9 && presentation.branchReturn ? 'Diambil di cabang' : title,
      current: stage === order.stage && stage < 9, at: stage === 9 ? order.handedOverAt : stage === 4 ? order.invoice?.issuedAt : undefined }]
  })
}

export type JourneyStep = { id: string; title: string; state: 'done' | 'current' | 'upcoming'; at?: string }

/** Full journey for the detail sheet; upcoming steps are never reported as completed. */
export function getTrackingJourney(order: Order): JourneyStep[] {
  const presentation = getOrderTrackingState(order)
  if (presentation.exception) return [
    ...getTrackingHistory(order).map(item => ({ id: String(item.stage), title: item.title, state: 'done' as const, at: item.at })),
    { id: 'exception', title: presentation.title, state: 'current' },
  ]
  const invoiceIssued = !!order.invoice || !!order.final
  const actualStage = order.stage === 4 && !invoiceIssued ? 3 : order.stage
  return TIMELINE.flatMap((title, stage) => {
    if (presentation.branchReturn && [7, 8].includes(stage)) return []
    if (stage === 4 && order.stage > 4 && !invoiceIssued) return []
    const label = stage === 1 ? 'Kurir menuju alamat jemput' : stage === 4 ? 'Diperiksa & tagihan terbit' : stage === 5 ? 'Cucian dirawat' : stage === 7 ? 'Pengantaran dijadwalkan' : stage === 9 && presentation.branchReturn ? 'Diambil di cabang' : title
    const reached = stage <= actualStage
    const at = !reached ? undefined : stage === 0 ? order.createdAt : stage === 4 ? order.invoice?.issuedAt : stage === 6 ? order.readyAt : stage === 9 ? order.handedOverAt : undefined
    return [{ id: String(stage), title: label, state: stage < actualStage || actualStage >= 9 ? 'done' as const : stage === actualStage ? 'current' as const : 'upcoming' as const, at }]
  })
}
