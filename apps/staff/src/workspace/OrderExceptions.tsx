import { displayText } from '@laundrymoe/domain/displayText'
import { useState } from 'react'
import type { Order } from '@laundrymoe/domain/data'
import { can, dayLabel, moveProductionJob, slotAvailable, updateOrder, usePrototype } from '@laundrymoe/domain/prototype'
import { Action, Field, inputClass } from '@laundrymoe/ui/kit'
import type { Run } from './Workspace'

export default function OrderExceptions({ order, run }: { order: Order; run: Run }) {
  const [reason, setReason] = useState('')
  const [slotId, setSlotId] = useState('')
  const slots = usePrototype((s) => s.slots).filter((s) => s.branchId === order.branchId && slotAvailable(s, order.bags))
  const reworks = can('qc.approve_rework',order.branchId) ? order.jobs?.filter((j) => j.status === 'qc' && j.reworks >= 1 && j.qc?.passed === false) ?? [] : []
  if (!(order.pickupFailure&&can('scheduling.pickup',order.branchId)) && !reworks.length && !(order.bagDiscrepancy?.status === 'open'&&can('intake.resolve',order.branchId))) return null
  return <div className="mb-5 space-y-3 rounded-2xl bg-amber-50 p-4">
    <p className="text-xs font-bold text-amber-900">{order.pickupFailure ? `Pickup terkendala: ${order.pickupFailure}` : order.bagDiscrepancy?.status === 'open' ? 'Selisih kantong perlu keputusan Admin' : 'Keputusan rework lanjutan diperlukan'}</p>
    <Field label="Alasan keputusan / tindak lanjut"><textarea rows={2} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    {can('intake.resolve',order.branchId)&&order.bagDiscrepancy?.status === 'open' && <><p className="text-xs">Diharapkan {order.bagDiscrepancy.expected}, aktual {order.bagDiscrepancy.actual}. {order.bagDiscrepancy.reason} · Pelapor: {order.bagDiscrepancy.reporter}</p><Action disabled={!reason.trim()} onClick={() => run(() => updateOrder({ ...order, bags: order.bagDiscrepancy!.actual, bagDiscrepancy: { ...order.bagDiscrepancy!, status: 'resolved', decision: reason.trim() } }, 'Staf', `Menyelesaikan selisih kantong: ${reason}`))}>Terima jumlah aktual & lanjutkan inspeksi</Action></>}
    {order.pickupFailure && <><Field label="Jadwal kunjungan ulang"><select className={inputClass} value={slotId} onChange={(e) => setSlotId(e.target.value)}><option value="">Pilih slot baru</option>{slots.map((s) => <option key={s.id} value={s.id}>{dayLabel(s.day)}, {displayText(s.label)}</option>)}</select></Field><Action disabled={!slotId || !reason.trim()} onClick={() => run(() => { const slot = slots.find((s) => s.id === slotId)!; updateOrder({ ...order, stage: 0, pickupFailure: undefined, assignedCourier: undefined, pickupSlot: `${dayLabel(slot.day)}, ${slot.label}` }, 'Dina Safitri', `Menyetujui kunjungan ulang: ${reason}`) })}>Jadwalkan pickup ulang</Action></>}
    {reworks.map((j) => <Action key={j.serviceId} secondary disabled={!reason.trim()} onClick={() => run(() => { moveProductionJob(order.id, j.serviceId, 'rework', { reason: reason.trim() }); setReason('') })}>Setujui perbaikan {j.serviceId}</Action>)}
  </div>
}
