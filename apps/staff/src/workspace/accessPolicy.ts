import { activeStaff, can, canForUser, type State } from '@laundrymoe/domain/prototype'
import type { Order } from '@laundrymoe/domain/data'
import { deliveryLost } from '@laundrymoe/domain/data'

export const inScope = (selected:string,branch?:string) => !!branch && (selected==='all'||selected===branch)
export function readableOrders(state:State,branchId:string) {
  return state.orders.filter(order=>inScope(branchId,order.branchId)&&can('orders.read',order.branchId))
}
export function userName(state:State,id?:string) { return state.access.users.find(user=>user.id===id)?.name ?? 'Belum ditugaskan' }
export function isMyOrder(order:Order,userId=activeStaff()?.id) {
  return !!userId&&(order.assignedCourier===userId||order.jobs?.some(job=>job.assignedTo===userId&&job.status!=='packed'))
}
export function nextPermission(order:Order):string {
  if(order.stage===9||order.cancelled)return ''
  if(order.stage===2)return 'visits.execute'
  if(order.bagDiscrepancy?.status==='open')return 'intake.resolve'
  if(order.pickupFailure)return 'scheduling.pickup'
  if(order.delivery?.status==='failed'&&order.custody?.holder==='courier')return 'handover.return'
  if(order.stage===0)return order.assignedCourier?'visits.execute':'dispatch.create'
  if(order.stage===1||order.stage===8)return 'visits.execute'
  if(order.stage<5)return 'inspection.finalize'
  if(order.stage===5) {
    const jobs=order.jobs??[]
    if(jobs.some(job=>job.status==='qc'&&job.reworks>=1&&job.qc?.passed===false))return 'qc.approve_rework'
    if(jobs.some(job=>job.status==='qc'&&!job.qc?.passed))return 'qc.inspect'
    if(jobs.some(job=>job.status==='qc'&&job.qc?.passed))return 'packing.confirm'
    if(jobs.some(job=>job.status==='working'))return 'production.complete'
    return 'production.start'
  }
  if(order.stage===7)return order.custody?.holder==='courier'?'visits.execute':'handover.release'
  return order.returnMethod==='branch'||deliveryLost(order)?'handover.branch':'scheduling.delivery'
}
export function eligibleOwners(state:State,order:Order) {
  const permission=nextPermission(order)
  return state.access.users.filter(user=>permission&&canForUser(user.id,permission,order.branchId??'')&&(permission!=='visits.execute'||!order.assignedCourier||user.id===order.assignedCourier))
}
