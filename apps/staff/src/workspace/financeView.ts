import type { Order } from '@laundrymoe/domain/data'
import { can } from '@laundrymoe/domain/prototype'
import { branches } from '@laundrymoe/domain/store'
import { DEMO_PAYMENT_METHODS } from '@laundrymoe/domain/payments/demo'

export type FinanceView='invoice'|'payment'|'pos'
export const financeTabs=[{id:'invoice',label:'Invoice',permission:'invoices.read'},{id:'payment',label:'Pembayaran',permission:'payments.read'},{id:'pos',label:'Rekonsiliasi',permission:'reconciliation.read'}] as const
export const paymentStates=[{id:'unpaid',label:'Belum lunas',color:'#c69b62'},{id:'pending',label:'Pending',color:'#819fbc'},{id:'paid',label:'Lunas',color:'#80ac98'}]
export const reconciliationStates=[{id:'pending',label:'Belum cocok',color:'#a3aaba'},{id:'discrepancy',label:'Selisih',color:'#c79562'},{id:'matched',label:'Cocok',color:'#80ac98'}]
export const paymentSources=[{id:'demo',label:'Prototype'},{id:'doku',label:'DOKU'},{id:'legacy',label:'Arsip lama'},{id:'none',label:'Belum tercatat'}]
export const financeBranch=(id?:string)=>branches.find(branch=>branch.id===id)?.name.replace('LaundryMoe ','')??id??'Cabang belum tercatat'
export const reconciliationPhase=(order:Order)=>order.reconciliation??'pending'
export const paymentSource=(order:Order)=>paymentSources.find(source=>source.id===(order.paymentSource??'none'))!.label
export const paymentMethod=(order:Order)=>order.paidVia?.method??DEMO_PAYMENT_METHODS.find(method=>method.id===order.demoPaymentMethod)?.label??'Metode belum tercatat'
export const financeStamp=(value?:string)=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':undefined
export const invoiceDay=(order:Order)=>order.invoice?.issuedAt&&Number.isFinite(Date.parse(order.invoice.issuedAt))?new Date(order.invoice.issuedAt).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'}):undefined
export const financePhase=(order:Order,view:FinanceView)=>view==='pos'?reconciliationPhase(order):view==='payment'?order.payment:'final'
export function financeSearch(order:Order){return[order.code,order.customerName,order.invoice?.number,financeBranch(order.branchId),...(can('payments.read',order.branchId)?[order.paidVia?.receiptNo,paymentMethod(order),paymentSource(order)]:[]),...(can('reconciliation.read',order.branchId)?[order.posReference]:[])].join(' ').toLocaleLowerCase('id-ID')}
