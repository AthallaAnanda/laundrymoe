import { CalendarDays, Package } from 'lucide-react'
import type { Order } from '@laundrymoe/domain/data'
import { custodyLabel } from '@laundrymoe/domain/operations'

export function StaffAvatar({name}:{name?:string}) {
  return <span className={`ws-task-avatar ${name?'':'unassigned'}`} title={name??'Belum ditugaskan'}>{name?name.split(' ').map(n=>n[0]).slice(0,2).join(''):'–'}</span>
}
export function orderSchedule(order:Order) {
  const schedule=order.stage>=7?order.delivery?.slot:order.stage<=1?order.pickupSlot:undefined
  const date=order.pickupAt&&order.stage<=1?new Date(order.pickupAt).toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'}):schedule?.split(',').slice(0,2).join(',')
  return {date,schedule}
}
export function OrderCardFooter({order,owner}:{order:Order;owner?:string}) {
  const {date,schedule}=orderSchedule(order)
  return <span className="ws-card-footer"><StaffAvatar name={owner}/><span className="ws-card-owner">{owner?.split(' ')[0]??'Belum ditugaskan'}</span>{date&&<span className="ws-card-date" title={schedule}><CalendarDays size={12}/>{date}</span>}<span className="ws-card-custody" title={`Barang pada ${custodyLabel(order)}`}><Package size={12}/>{order.stage>=6?order.packageCount??order.bags:order.bags}<span>{order.stage>=6?'paket':'kantong'}, posisi: {custodyLabel(order)}</span></span></span>
}
