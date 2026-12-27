import type { Order } from '@laundrymoe/domain/data'
import { can, dayLabel, type Batch, type State } from '@laundrymoe/domain/prototype'
import { canScheduleDelivery } from '@laundrymoe/domain/paymentPolicy'
import { routeProgress } from '@laundrymoe/domain/routeHandover'
import { inScope } from './accessPolicy'

export const routeStates={draft:{label:'Draft',color:'#a4a7b1'},locked:{label:'Terkunci',color:'#9c8ab7'},running:{label:'Berjalan',color:'#759cba'},awaiting_branch:{label:'Menunggu penyerahan cabang',color:'#c79b58'},done:{label:'Selesai',color:'#75a795'},cancelled:{label:'Dibatalkan',color:'#c68a96'}}
export type RouteStatus=keyof typeof routeStates
export const routeStateOptions=Object.entries(routeStates).map(([id,value])=>({id,label:value.label}))
export const branchName=(id:string,names:{id:string;name:string}[])=>names.find(branch=>branch.id===id)?.name.replace('LaundryMoe ','')??id
export const routeIsHistory=(state:State,batch:Batch)=>['done','cancelled'].includes(routeProgress(state,batch).status)
export const slotCaption=(slot:{day:string;label:string})=>`${dayLabel(slot.day)}, ${slot.label}`
export const deliveryPhase=(order:Order)=>order.delivery?.status==='failed'?'retry':order.stage===7?'scheduled':'ready'
export const deliveryStates=[{id:'ready',label:'Menunggu jadwal'},{id:'scheduled',label:'Terjadwal, belum masuk rute'},{id:'retry',label:'Pengantaran ulang'}]
export function deliveryQueue(state:State,branchId:string){
  return state.orders.filter(order=>inScope(branchId,order.branchId)&&can('scheduling.read',order.branchId)&&can('orders.read',order.branchId)&&canScheduleDelivery(order)&&order.custody?.holder==='branch'&&(order.stage===6||order.stage===7&&!state.batches.some(batch=>!batch.cancelled&&batch.orderIds.includes(order.id)&&!batch.completedOrderIds?.includes(order.id))))
}
/** Prefer recorded route events: an order may have progressed since this visit. */
export function routeVisitKind(batch:Batch,order:Order){
  if(batch.pickupLoads?.some(load=>load.orderId===order.id)||order.handoffs?.some(event=>event.kind==='pickup'&&event.batchId===batch.id))return 'pickup'
  if(order.handoffs?.some(event=>event.kind==='dispatch'&&event.batchId===batch.id))return 'delivery'
  return order.stage<6||order.pickupFailure?'pickup':'delivery'
}
export const receiptTime=(value:string)=>new Date(value).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB'
