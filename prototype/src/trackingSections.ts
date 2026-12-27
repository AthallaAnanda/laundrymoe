import type { Address, Order } from './data'
import type { TrackingPresentation } from './orderTracking'
import type { Branch } from './store'

export type TrackingSchedule = { label: string; date: string; time?: string; previous?: boolean }
export type TrackingLocation = {
  kind: 'pickup' | 'branch' | 'delivery'
  label: string
  name: string
  line: string
  contact?: string
  notes?: string
  schedule?: TrackingSchedule
  hours?: string
  next?: { label: string; title: string; description?: string }
}

const validDate = (value?: string) => !!value && Number.isFinite(Date.parse(value))
const weekdays: Record<string, string> = { Sen: 'Senin', Sel: 'Selasa', Rab: 'Rabu', Kam: 'Kamis', Jum: 'Jumat', Sab: 'Sabtu', Min: 'Minggu' }

/** Keep recorded slot dates; never infer a new appointment from an old pickup. */
export function trackingSlot(label: string, value: string, previous = false): TrackingSchedule {
  const match = value.match(/^(.*?)[,\s]+(\d{1,2}[.:]\d{2})\s*(?:–|—|-|sampai)\s*(\d{1,2}[.:]\d{2})(?:\s*WIB)?$/)
  if (!match) return { label, date: value, previous }
  const date = match[1].trim().replace(/^(Sen|Sel|Rab|Kam|Jum|Sab|Min)(?=,|\s)/, abbreviation => weekdays[abbreviation])
  return { label, date, time: `${match[2].replace(':', '.')}-${match[3].replace(':', '.')} WIB`, previous }
}

function recordedSchedule(label: string, value?: string): TrackingSchedule | undefined {
  if (!validDate(value)) return undefined
  const date = new Date(value!)
  return { label, date: date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }), time: date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB' }
}

/** Inspection logs and generated demo copy belong to order details, not pickup instructions. */
export function customerTrackingNote(order: Order, address?: Address) {
  // Filter demo annotations only for managed demo records; retain customers' own wording.
  const cleaned = (order.note ?? '').split('\n').filter(line => !/^Inspeksi:\s*/i.test(line.trim())
    && !((order.demoCondition || order.demoSequence != null) && /^Data demo(?: tahap \d+:|:)/i.test(line.trim()))).join('\n').trim()
  return [...new Set([address?.note?.trim(), cleaned].filter((note): note is string => !!note))].join('\n\n') || undefined
}

export function trackingLocation(order: Order, presentation: TrackingPresentation, branch: Branch, addresses: Address[]): TrackingLocation {
  const pickup = order.addressSnapshot ?? addresses.find(address => address.id === order.addressId)
  const returning = order.returnAddressSnapshot ?? (order.returnAddressId && order.returnAddressId !== order.addressId ? addresses.find(address => address.id === order.returnAddressId) : pickup)
  const earlyPickup = !!order.cancelled || order.stage <= 1 && !order.rejectedPrice || presentation.state === 'pickup-failed'
  const processing = ['collected', 'inspecting', 'invoiced', 'caring', 'return-pending', 'returned'].includes(presentation.state)
  const branchPickup = presentation.branchReturn && order.stage >= 6
  const awaitingReturn = presentation.state === 'delivery-failed' && order.custody?.holder === 'courier'
  const kind = earlyPickup ? 'pickup' : processing || branchPickup || awaitingReturn ? 'branch' : 'delivery'
  const address = kind === 'pickup' ? pickup : returning
  const result: TrackingLocation = {
    kind,
    label: awaitingReturn ? 'Cabang tujuan pengembalian' : kind === 'pickup' ? 'Alamat penjemputan' : kind === 'branch' ? presentation.state === 'collected' ? 'Cabang tujuan' : branchPickup ? order.stage >= 9 ? 'Diambil di cabang' : 'Lokasi pengambilan' : 'Cabang yang menangani' : order.stage >= 9 ? 'Diserahkan ke' : 'Alamat pengantaran',
    name: kind === 'branch' ? branch.name.replace(/^LaundryMoe\s*/, '') : address?.label ?? 'Alamat pada pesanan',
    line: kind === 'branch' ? branch.address.replace(/\s*·\s*lokasi demo\s*$/i, '') : [address?.line.replace(/\s*[·,]\s*alamat demo\s*$/i, ''), address?.unit ? `Unit ${address.unit}` : '', address?.floor ? `Lantai ${address.floor}` : ''].filter(Boolean).join(' · ') || 'Lihat alamat di detail pesanan',
    contact: kind === 'branch' ? undefined : [address?.recipientName, address?.recipientPhone].filter(Boolean).join(' · ') || address?.contact || undefined,
    notes: kind === 'branch' || order.stage >= 9 || order.cancelled ? undefined : kind === 'pickup' ? customerTrackingNote(order, address) : address?.note?.trim() || undefined,
    hours: kind === 'branch' && order.stage < 9 ? branch.hours : undefined,
  }
  if (kind === 'pickup' && !order.cancelled) result.schedule = trackingSlot(presentation.state === 'pickup-failed' ? 'Jadwal jemput sebelumnya' : 'Jadwal jemput', order.pickupSlot, presentation.state === 'pickup-failed')
  if (kind === 'delivery' && order.delivery && order.stage < 9) result.schedule = trackingSlot(presentation.state === 'delivery-failed' ? 'Jadwal antar sebelumnya' : 'Jadwal antar', order.delivery.slot, presentation.state === 'delivery-failed')
  if (order.stage >= 9 && !order.cancelled) result.schedule = recordedSchedule(branchPickup ? 'Diambil pada' : 'Diserahkan pada', order.handedOverAt)
  if (kind === 'delivery' && order.stage === 6 && !order.delivery) result.next = { label: 'Jadwal antar', title: 'Menunggu jadwal cabang', description: order.payment === 'paid' ? 'Jadwal akan muncul setelah cabang mengatur pengantaran.' : 'Cabang mengatur pengantaran setelah pembayaran lunas.' }
  if (processing && !presentation.exception) result.next = { label: 'Setelah cucian siap', title: presentation.branchReturn ? 'Ambil di cabang' : `Diantar ke ${returning?.label ?? 'alamatmu'}` }
  if (awaitingReturn) result.next = { label: 'Posisi paket', title: 'Dibawa kembali oleh kurir', description: 'Menunggu konfirmasi penerimaan cabang sebelum tindak lanjut.' }
  return result
}

export type TrackingContext = { title: string; description: string; art: 'truck' | 'folded' | 'washer' | 'clock' | 'pin' | 'sparkle'; tone: 'soft' | 'neutral' | 'success'; timestamp?: TrackingSchedule }
export function trackingContext(order: Order, presentation: TrackingPresentation): TrackingContext | undefined {
  const base: TrackingContext = { title: '', description: '', art: 'folded', tone: 'soft' }
  switch (presentation.state) {
    case 'scheduled': return { ...base, title: 'Siapkan cucianmu', description: order.handover === 'deposit' ? 'Kemas dalam kantong tertutup dan titipkan kepada penyerah yang kamu pilih.' : order.handover === 'unattended' ? 'Kemas dalam kantong tertutup dan letakkan sesuai catatan penjemputanmu.' : 'Kemas dalam kantong tertutup sebelum kurir tiba.', art: 'truck' }
    case 'collected': return { ...base, title: 'Kami bawa ke cabang', description: 'Kantong cucian akan diperiksa saat tiba di cabang.' }
    case 'inspecting': return { ...base, title: 'Diperiksa sebelum dirawat', description: 'Kami cek kondisi, berat, dan jumlah cucian untuk menentukan harga final.', art: 'washer' }
    case 'invoiced': return { ...base, title: 'Selanjutnya, cucian dirawat', description: 'Pemeriksaan selesai. Perawatan berjalan tanpa menunggu pembayaran.', art: 'washer' }
    case 'ready': return { ...base, title: 'Rapi, dikemas, siap kembali', description: 'Seluruh layanan sudah selesai dan kantong cucian siap diserahkan.', timestamp: recordedSchedule('Siap sejak', order.readyAt) }
    case 'branch-pickup': return { ...base, title: 'Tersimpan di cabang', description: order.payment === 'paid' ? 'Bawa nomor pesanan dan tunjukkan kode ambil kepada petugas.' : 'Cucian siap diambil setelah tagihan lunas.', art: 'pin', timestamp: recordedSchedule('Siap sejak', order.readyAt) }
    case 'delivery-scheduled': return { ...base, title: 'Siapkan penerima, ya', description: 'Pastikan ada yang menerima cucian pada jadwal antar dari cabang.', art: 'truck' }
    case 'complete': return { ...base, title: 'Serah terima selesai', description: presentation.branchReturn ? 'Cucian sudah diambil di cabang. Terima kasih sudah memakai LaundryMoe.' : 'Cucian sudah diterima di alamat tujuan. Terima kasih sudah memakai LaundryMoe.', art: 'sparkle', tone: 'success' }
    case 'pickup-failed': return { ...base, title: 'Atur waktu jemput kembali', description: 'Periksa alamat dan catatan penjemputan sebelum memilih jadwal baru.', art: 'clock', tone: 'neutral' }
    case 'delivery-failed': return { ...base, title: order.custody?.holder === 'courier' ? 'Paket dibawa kembali ke cabang' : 'Cabang menindaklanjuti', description: order.custody?.holder === 'courier' ? 'Kurir masih membawa paket. Cabang menindaklanjuti setelah penerimaan kembali dikonfirmasi.' : presentation.branchReturn ? 'Layanan antar tidak tersedia. Paket dapat diambil di cabang setelah tagihan lunas.' : 'Cabang akan mengatur pengantaran ulang. Hubungi tim kami jika ada perubahan alamat atau penerima.', art: 'clock', tone: 'neutral' }
    case 'return-pending': return { ...base, title: 'Tim cabang menghubungimu', description: 'Pengembalian cucian akan ditindaklanjuti oleh cabang yang menangani.', art: 'pin', tone: 'neutral' }
    case 'returned': return { ...base, title: 'Pengembalian selesai', description: 'Lihat rincian perjalanan untuk riwayat pengembalian cucian.', tone: 'neutral' }
    default: return undefined
  }
}
