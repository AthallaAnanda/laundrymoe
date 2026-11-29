import { deliveryLost, type Order } from '../data'
import { canScheduleDelivery } from '../paymentPolicy'

type PermissionCheck = (permission: string) => boolean
type Job = NonNullable<Order['jobs']>[number]

export const pendingReworkApproval = (job: Job) => job.status === 'qc' && job.reworks >= 1 && job.qc?.passed === false

export function productionMoves(job: Job, can: PermissionCheck): Job['status'][] {
  if (job.status === 'queued' || job.status === 'rework') return can('production.start') ? ['working'] : []
  if (job.status === 'working') return can('production.complete') ? ['qc'] : []
  if (job.status !== 'qc') return []
  if (pendingReworkApproval(job)) return can('qc.rework') && can('qc.approve_rework') ? ['rework'] : []
  const moves: Job['status'][] = []
  if (can('packing.confirm') && (job.qc?.passed || can('qc.inspect'))) moves.push('packed')
  if (job.reworks < 1 && can('qc.rework') && (job.qc?.passed === false || can('qc.inspect'))) moves.push('rework')
  return moves
}

export function orderMoves(order: Order, can: PermissionCheck): ('care' | 'delivery' | 'done')[] {
  if (order.cancelled || order.rejectedPrice || order.custody?.holder !== 'branch' || order.bagDiscrepancy?.status === 'open') return []
  if ([3,4].includes(order.stage) && order.pricing === 'estimated' && can('inspection.finalize') && (can('intake.read') || can('inspection.read'))) return ['care']
  if (order.stage !== 6 || order.payment !== 'paid') return []
  if (canScheduleDelivery(order) && can('scheduling.read') && can('scheduling.delivery')) return ['delivery']
  if ((order.returnMethod === 'branch' || deliveryLost(order)) && can('handover.branch')) return ['done']
  return []
}
