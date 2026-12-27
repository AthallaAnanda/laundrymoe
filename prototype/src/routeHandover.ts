import type { Order } from './data'
import type { Batch, State } from './prototype'

export type RoutePickupLoad = { orderId:string; pickupHandoffId:string; count:number }
export type RouteBranchReceipt = {
  id:string; at:string; driverId:string; driverName:string; recipientName:string; proof:string
  items:{orderId:string; pickupHandoffId:string; count:number; note?:string}[]
}
export type RouteBranchDraft = {recipientName:string; proof:string; items:{orderId:string; count:number; note?:string}[]}

export function latestPickup(order:Order) { return order.handoffs?.filter(event=>event.kind==='pickup').slice(-1)[0] }

/** Older real pickup events can be associated only when the owning route is unambiguous. */
export function routePickupLoads(state:Pick<State,'orders'|'batches'|'access'>, batch:Batch):RoutePickupLoad[] {
  if(batch.pickupLoads)return batch.pickupLoads
  return batch.orderIds.flatMap(orderId=>{
    const order=state.orders.find(item=>item.id===orderId),pickup=order&&latestPickup(order)
    if(!order||!pickup||order.stage!==2||order.custody?.holder!=='courier'||order.assignedCourier!==batch.courier||order.branchId!==batch.branchId)return []
    const driver=state.access.users.find(user=>user.id===batch.courier)
    if(pickup.driverId?pickup.driverId!==batch.courier:![batch.courier,driver?.name].includes(pickup.by))return []
    const candidates=state.batches.filter(candidate=>!candidate.cancelled&&candidate.locked&&candidate.departed&&candidate.branchId===order.branchId&&candidate.courier===batch.courier&&candidate.orderIds.includes(orderId)&&candidate.completedOrderIds?.includes(orderId))
    if(pickup.batchId?pickup.batchId!==batch.id:candidates.length!==1||candidates[0].id!==batch.id)return []
    return [{orderId,pickupHandoffId:pickup.id,count:pickup.count}]
  })
}
export function pendingRoutePickups(state:Pick<State,'orders'|'batches'|'access'>, batch:Batch) {
  if(batch.branchHandover)return []
  return routePickupLoads(state,batch).flatMap(load=>{
    const order=state.orders.find(item=>item.id===load.orderId)
    return order&&order.stage===2&&order.custody?.holder==='courier'&&order.branchId===batch.branchId&&latestPickup(order)?.id===load.pickupHandoffId?[{...load,order}]:[]
  })
}
export function pendingRoutePackages(state:Pick<State,'orders'|'batches'|'access'>,batch:Batch) {
  return state.orders.filter(order=>batch.orderIds.includes(order.id)&&batch.completedOrderIds?.includes(order.id)&&order.branchId===batch.branchId&&order.assignedCourier===batch.courier&&order.delivery?.status==='failed'&&order.custody?.holder==='courier'&&order.handoffs?.filter(event=>event.kind==='dispatch').slice(-1).some(event=>event.batchId?event.batchId===batch.id:state.batches.filter(candidate=>candidate.departed&&!candidate.cancelled&&candidate.courier===batch.courier&&candidate.orderIds.includes(order.id)).length===1))
}
export function routeProgress(state:Pick<State,'orders'|'batches'|'access'>,batch:Batch) {
  const pendingStops=batch.orderIds.filter(id=>!batch.completedOrderIds?.includes(id)).length
  const pickups=pendingRoutePickups(state,batch),packages=pendingRoutePackages(state,batch)
  const status=batch.cancelled?'cancelled':!batch.locked?'draft':!batch.departed?'locked':pendingStops?'running':pickups.length||packages.length?'awaiting_branch':'done'
  return {status,pendingStops,pickups,packages} as const
}
