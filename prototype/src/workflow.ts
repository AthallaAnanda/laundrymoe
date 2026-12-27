import type { Order, Claim, Address } from './data'
import type { State, Batch, Role } from './prototype'
import { canDispatchDelivery } from './paymentPolicy'
import { validateContainerCount } from './operations'
import { accessCan } from './access/rbac'

export const inBranch = (branchId: string, record: { branchId?: string }) => branchId === 'all' || record.branchId === branchId
export const loadUnits = (order: Order) => (order.stage >= 6 ? order.packageCount ?? order.bags : order.bags) + order.serviceIds.filter(id => id === 'bed').length
export function visitAddress(order: Order, addresses: Address[]) {
  return order.stage >= 6
    ? order.returnAddressSnapshot ?? (order.returnAddressId && order.returnAddressId !== order.addressId ? addresses.find(address => address.id === order.returnAddressId) : order.addressSnapshot) ?? addresses.find(address => address.id === order.addressId)
    : order.addressSnapshot ?? addresses.find(address => address.id === order.addressId)
}
export function validateBatch(state: State, batch: Batch, slotLabel: string) {
  if (batch.cancelled) throw new Error('Batch yang dibatalkan tidak dapat dijalankan kembali.')
  const slot = state.slots.find(slot => slot.id === batch.slotId && slot.branchId === batch.branchId)
  if (!slot || slot.closed) throw new Error('Periksa kelayakan slot aktif pada cabang yang sama.')
  if (!accessCan(state.access,batch.courier,'visits.execute',batch.branchId)) throw new Error('Pilih pengguna aktif dengan izin visits.execute pada cabang ini.')
  if (Date.parse(`${slot.day}T${String(slot.start + 2).padStart(2, '0')}:00:00+07:00`) <= Date.now()) throw new Error('Slot kunjungan sudah lewat. Jadwalkan ulang sebelum dispatch.')
  if (!batch.orderIds.length || new Set(batch.orderIds).size !== batch.orderIds.length) throw new Error('Batch harus berisi kunjungan unik.')
  const activeIds = batch.orderIds.filter(id => !batch.completedOrderIds?.includes(id))
  if (!activeIds.length) throw new Error('Batch tidak memiliki kunjungan aktif untuk dijalankan.')
  const orders = activeIds.map(id => state.orders.find(order => order.id === id))
  if (orders.some(order => !order || order.branchId !== batch.branchId || order.cancelled || order.rejectedPrice || order.pickupFailure || !([0, 1].includes(order.stage) || order.stage === 7 && canDispatchDelivery(order)))) throw new Error('Periksa kelayakan seluruh kunjungan sebelum menyimpan atau berangkat.')
  const visits = orders as Order[]
  const normalizeDash = (value?: string) => value?.replace(/\s*[–—]\s*/g, '-') ?? ''
  if (visits.some(order => normalizeDash(order.stage <= 1 ? order.pickupSlot : order.delivery?.slot) !== normalizeDash(slotLabel))) throw new Error('Jadwal kunjungan harus sesuai slot batch.')
  if (visits.length > Math.min(8, slot.maxStops) || visits.reduce((sum, order) => sum + loadUnits(order), 0) > Math.min(12, slot.maxUnits)) throw new Error('Muatan melebihi kapasitas slot atau kendaraan (8 titik / 12 unit).')
  if (state.batches.some(other => other.id !== batch.id && !other.cancelled && other.orderIds.some(id => activeIds.includes(id) && !other.completedOrderIds?.includes(id)))) throw new Error('Kunjungan sudah digunakan batch lain.')
  if (state.batches.some(other => other.id !== batch.id && !other.cancelled && other.courier === batch.courier && other.slotId === batch.slotId && other.orderIds.some(id => !other.completedOrderIds?.includes(id)))) throw new Error('Kurir sudah memiliki rute aktif pada slot ini.')
}
export function courierVisits(state: State, branchId: string, courierId: string) {
  return state.batches.filter(batch => !batch.cancelled && batch.branchId === branchId && batch.courier === courierId && batch.locked).flatMap(batch => batch.orderIds.filter(id => !batch.completedOrderIds?.includes(id)).flatMap(id => {
    const order = state.orders.find(order => order.id === id)
    return order && order.branchId === branchId && order.assignedCourier === courierId && !order.cancelled && !order.rejectedPrice && !order.pickupFailure && order.delivery?.status !== 'failed' && ([0, 1].includes(order.stage) || [7, 8].includes(order.stage) && canDispatchDelivery(order)) ? [order] : []
  }))
}
export function validateClaim(previous: Order, next: Order, role: Role, permission?: (id:string)=>boolean) {
  const before = previous.claim; const after = next.claim
  if (JSON.stringify(before) === JSON.stringify(after)) return
  if (!after) throw new Error('Riwayat klaim tidak boleh dihapus.')
  if (JSON.stringify(before?.history)!==JSON.stringify(after.history)) throw new Error('Riwayat permintaan dicatat oleh sistem, bukan diubah langsung.')
  if (!before) {
    if (permission || role !== 'customer' || previous.stage !== 9 || previous.cancelled || after.status !== 'submitted' || !after.type.trim() || !after.note.trim()) throw new Error('Klaim baru hanya dapat diajukan pelanggan setelah penyerahan.')
    const late = previous.handedOverAt ? Date.now() - Date.parse(previous.handedOverAt) > 48 * 3600000 : (previous.deliveredDaysAgo ?? 0) > 2
    if (late && !after.escalation) throw new Error('Klaim setelah 48 jam harus diajukan sebagai eskalasi.')
   if (after.refund || after.decision || after.refundProof || after.refundApproved) throw new Error('Keputusan klaim ditetapkan oleh staf.')
    return
  }
  const transitions: Record<Claim['status'], Claim['status'][]> = { submitted: ['reviewing', 'need_info'], need_info: ['reviewing'], reviewing: ['reviewing', 'need_info', 'approved', 'rejected'], approved: ['approved','refunded'], rejected: [], refunded: [] }
  if (!transitions[before.status].includes(after.status)) throw new Error('Transisi status klaim tidak diizinkan.')
  if (role === 'customer' && !permission) {
    if (before.status !== 'need_info' || after.status !== 'reviewing' || after.type !== before.type || after.note !== before.note || JSON.stringify(after.affectedServices) !== JSON.stringify(before.affectedServices) || JSON.stringify(after.evidence) !== JSON.stringify(before.evidence) || after.refund !== before.refund || after.decision !== before.decision || after.escalation !== before.escalation || JSON.stringify(after.refundApproved)!==JSON.stringify(before.refundApproved) || JSON.stringify(after.extra) === JSON.stringify(before.extra)) throw new Error('Pelanggan hanya dapat menambahkan informasi yang diminta.')
    return
  }
  if (!after.decision?.trim()) throw new Error('Lengkapi catatan investigasi atau alasan keputusan.')
  if (permission) {
    const require = (id:string) => { if (!permission(id)) throw new Error(`Izin ${id} diperlukan.`) }
    const approvingRefund=JSON.stringify(after.refundApproved)!==JSON.stringify(before.refundApproved)
    if(approvingRefund) {
      require('refunds.approve')
      if(before.refundApproved||before.status!=='approved'||after.status!=='approved'||!after.refundApproved||after.refundApproved.amount!==before.refund||after.refund!==before.refund)throw new Error('Persetujuan refund harus sesuai usulan pada klaim disetujui dan tidak dapat diubah.')
    }
    if (after.type !== before.type || after.note !== before.note || JSON.stringify(after.affectedServices) !== JSON.stringify(before.affectedServices) || JSON.stringify(after.evidence) !== JSON.stringify(before.evidence)) throw new Error('Identitas dan bukti pengajuan klaim tidak dapat diubah staf.')
    if (JSON.stringify(after.extra) !== JSON.stringify(before.extra)) {
      require('refunds.record')
      if (after.status !== 'refunded' || !after.extra || !after.extra.length || (before.extra??[]).some((text,index) => after.extra![index] !== text)) throw new Error('Informasi refund hanya dapat ditambahkan saat pencatatan bukti.')
    }
    if (after.escalation !== before.escalation) {
      require('claims.escalate')
      if (before.escalation || !after.escalation) throw new Error('Riwayat eskalasi tidak dapat dicabut.')
    }
    if (['approved','rejected'].includes(after.status) && after.status !== before.status) require('claims.decide')
    else if (!approvingRefund && after.status !== 'refunded' && (after.status !== before.status || after.decision !== before.decision && after.escalation === before.escalation && after.refund === before.refund)) require('claims.investigate')
    if (after.refund !== before.refund) require('refunds.propose')
    if (after.status === 'refunded' || after.refundProof !== before.refundProof) require('refunds.record')
  } else {
    if (!['admin','owner'].includes(role)) throw new Error('Penanganan klaim memerlukan staf berwenang.')
    if (['approved','rejected','refunded'].includes(after.status) && role !== 'owner') throw new Error('Keputusan akhir memerlukan Owner.')
  }
  if (['approved','rejected','refunded'].includes(after.status) && !before.escalation) throw new Error('Keputusan akhir memerlukan eskalasi.')
  if (after.refund != null && (!Number.isInteger(after.refund) || after.refund < 0 || previous.payment !== 'paid' || after.refund > (previous.paidVia?.amount ?? previous.invoice?.total ?? 0))) throw new Error('Nominal refund harus valid dan tidak melebihi pembayaran.')
  if (after.status==='refunded' && !(after.refund && after.refund > 0)) throw new Error('Isi nominal refund yang lebih dari nol.')
  if (permission && after.status==='refunded' && (!before.refundApproved||before.refundApproved.amount!==before.refund))throw new Error('Persetujuan nominal refund diperlukan sebelum mencatat pelaksanaan.')
  if (after.status === 'refunded' && (!after.refundProof?.trim() || after.refund !== before.refund)) throw new Error('Refund simulasi memerlukan bukti dan nominal yang telah disahkan.')
}
export function validateJobs(previous: Order, next: Order, commanded = false) {
  const changed = JSON.stringify(previous.jobs) !== JSON.stringify(next.jobs)
  const inspection = [3, 4].includes(previous.stage) && next.stage === 5 && previous.pricing === 'estimated' && next.pricing === 'finalized'
  if (changed && !inspection && !commanded) throw new Error('Gunakan perintah produksi untuk perubahan pekerjaan dan QC.')
  if (next.jobs && (new Set(next.jobs.map(job => job.serviceId)).size !== next.jobs.length || next.jobs.length !== next.serviceIds.length || next.jobs.some(job => !next.serviceIds.includes(job.serviceId) || !Number.isInteger(job.reworks) || job.reworks < 0))) throw new Error('Identitas pekerjaan layanan tidak valid.')
   if (inspection && (!next.jobs?.length || next.jobs.some(job => job.status !== 'queued' || job.reworks !== 0 || job.qc || job.assignedTo))) throw new Error('Inspeksi harus memulai pekerjaan baru tanpa QC atau penugasan sebelumnya.')
  if (next.jobs?.some(job => job.status === 'packed' && !job.qc?.passed)) throw new Error('Setiap paket harus memiliki hasil QC lulus.')
  if (next.stage >= 6 && !next.cancelled && !next.rejectedPrice && (!next.jobs?.length || !next.serviceIds.every(id => next.jobs?.some(job => job.serviceId === id && job.status === 'packed')))) throw new Error('Seluruh layanan harus lolos QC dan dikemas.')
  if (next.stage >= 3 && next.bagDiscrepancy?.status === 'open' && (next.stage >= 5 || next.pricing === 'finalized')) throw new Error('Selesaikan selisih kantong melalui Admin sebelum inspeksi diterbitkan.')
}

export function validateBagDiscrepancy(previous: Order, next: Order, role: Role, permission?: (id:string)=>boolean) {
  const before = previous.bagDiscrepancy; const after = next.bagDiscrepancy
  if (JSON.stringify(before) === JSON.stringify(after)) return
  if (!after) throw new Error('Riwayat selisih kantong tidak boleh dihapus.')
  validateContainerCount(after.actual)
  validateContainerCount(after.expected)
  if (!after.reason.trim() || !after.reporter.trim()) throw new Error('Isi jumlah kantong, alasan, dan pelapor yang valid.')
  if (!before || before.status === 'resolved' && after.status === 'open' || before.status === 'open' && after.status === 'open' && previous.stage === 2 && next.stage === 3) {
    const physicalReport = (permission ? permission('visits.execute') : role === 'courier') && previous.stage === 1 && next.stage === 2 || (permission ? permission('intake.receive') : role === 'operator') && [2, 3].includes(previous.stage) && next.stage === 3
    if (!physicalReport || after.status !== 'open' || after.expected !== previous.bags) throw new Error('Selisih kantong dilaporkan oleh Kurir atau Operator saat serah terima.')
    return
  }
  if (!(permission ? permission('intake.resolve') : role === 'admin') || before.status !== 'open' || after.status !== 'resolved' || !after.decision?.trim() || after.expected !== before.expected || after.actual !== before.actual || after.reporter !== before.reporter || after.reason !== before.reason || next.bags !== after.actual) throw new Error('Penyelesaian selisih kantong memerlukan izin intake.resolve dan keputusan sesuai laporan.')
}
