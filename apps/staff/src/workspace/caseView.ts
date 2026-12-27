import type { Order, RequestEvent, SupportRequest } from '@laundrymoe/domain/data'
import { can } from '@laundrymoe/domain/prototype'
import { branches } from '@laundrymoe/domain/store'
import { requestHistory } from '@laundrymoe/domain/requestTracking'

export const supportStates=[{id:'submitted',label:'Baru',color:'#a5aab5'},{id:'reviewing',label:'Ditinjau',color:'#819fbb'},{id:'need_info',label:'Menunggu pelanggan',color:'#c7a06a'},{id:'resolved',label:'Selesai',color:'#82ac9b'}]
export const claimStates=[{id:'submitted',label:'Baru',color:'#a5aab5'},{id:'reviewing',label:'Investigasi',color:'#819fbb'},{id:'need_info',label:'Menunggu pelanggan',color:'#c7a06a'},{id:'approved',label:'Klaim disetujui',color:'#9d91b6'},{id:'rejected',label:'Ditolak',color:'#bc929c'},{id:'refunded',label:'Refund tercatat',color:'#82ac9b'}]
export const refundStates=[{id:'approval',label:'Menunggu persetujuan nominal',color:'#c7a06a'},{id:'ready',label:'Siap dicatat',color:'#819fbb'},{id:'refunded',label:'Refund tercatat',color:'#82ac9b'}]
export const caseBranch=(id?:string)=>branches.find(branch=>branch.id===id)?.name.replace('LaundryMoe ','')??id??'Tanpa cabang'
export const caseStamp=(value?:string)=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':undefined
export const caseDay=(value?:string)=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'}):undefined
export const supportCode=(request:SupportRequest)=>`LAP-${request.id.slice(0,8).toUpperCase()}`
export const claimClosed=(order:Order)=>!!order.claim&&['rejected','refunded'].includes(order.claim.status)
export const claimCreated=(order:Order)=>order.claim?.history?.find(event=>event.side==='customer'&&event.status==='submitted')?.at
export const claimUpdated=(order:Order)=>order.claim?.history?.slice().reverse().find(event=>event.at&&Number.isFinite(Date.parse(event.at)))?.at
export const lastCaseAuthor=(events:RequestEvent[])=>{const event=events.at(-1);return event?.side==='customer'?'Pelanggan':event?.author??'Belum ada aktivitas tercatat'}
export const claimRefundPhase=(order:Order)=>order.claim?.status==='refunded'?'refunded':order.claim?.refundApproved&&order.claim.refundApproved.amount===order.claim.refund?'ready':'approval'
export function claimNextStep(order:Order){
  const claim=order.claim!
  if(claim.status==='submitted')return 'Mulai investigasi'
  if(claim.status==='need_info')return 'Menunggu informasi pelanggan'
  if(claim.status==='reviewing')return claim.escalation?'Keputusan klaim':'Investigasi / eskalasi'
  if(claim.status==='approved')return claim.refund?claim.refundApproved?'Pelaksanaan refund':'Persetujuan nominal refund':'Keputusan klaim tersimpan'
  return claim.status==='refunded'?'Bukti pelaksanaan tersimpan':'Keputusan tersimpan'
}
export function visibleClaimHistory(order:Order){return requestHistory(order.claim!).flatMap(event=>/^Bukti refund:/i.test(event.text)?can('refunds.read',order.branchId)?[{...event,text:'Bukti pelaksanaan refund tersimpan.'}]:[]:[event])}
export type ClaimAction='review'|'info'|'escalate'|'approve'|'reject'|'proposal'|'approve_refund'|'record_refund'
export function claimActions(order:Order):{id:ClaimAction;label:string;blocked?:string}[]{
  const claim=order.claim!,actions:{id:ClaimAction;label:string;blocked?:string}[]=[]
  if(claimClosed(order))return actions
  if(['submitted','reviewing','need_info'].includes(claim.status)&&can('claims.investigate',order.branchId)){
    actions.push({id:'review',label:'Catat investigasi'})
    if(claim.status!=='need_info')actions.push({id:'info',label:'Minta informasi'})
  }
  if(claim.status==='reviewing'&&!claim.escalation&&can('claims.escalate',order.branchId))actions.push({id:'escalate',label:'Eskalasi klaim'})
  if(claim.status==='reviewing'&&claim.escalation&&can('claims.decide',order.branchId))actions.push({id:'approve',label:'Setujui klaim'},{id:'reject',label:'Tolak klaim'})
  if(claim.status==='approved'&&!claim.refundApproved&&can('refunds.propose',order.branchId)&&can('claims.investigate',order.branchId))actions.push({id:'proposal',label:'Simpan usulan refund'})
  if(claim.status==='approved'&&!!claim.refund&&!claim.refundApproved&&can('refunds.approve',order.branchId))actions.push({id:'approve_refund',label:'Setujui nominal refund'})
  if(claim.status==='approved'&&!!claim.refund&&can('refunds.record',order.branchId))actions.push({id:'record_refund',label:'Catat pelaksanaan demo',...(!claim.refundApproved||claim.refundApproved.amount!==claim.refund||!claim.escalation?{blocked:'Persetujuan nominal refund diperlukan sebelum mencatat pelaksanaan.'}:{})})
  return actions
}
