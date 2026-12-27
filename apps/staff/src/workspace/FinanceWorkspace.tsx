import { useState, type CSSProperties } from 'react'
import { ArrowUpRight, Check, CreditCard, FileText, ListChecks, Search, Wallet } from 'lucide-react'
import { rupiah, services, type Order } from '@laundrymoe/domain/data'
import { can, orderTotal, useAccessContext, usePrototype } from '@laundrymoe/domain/prototype'
import { branches } from '@laundrymoe/domain/store'
import { inScope } from './accessPolicy'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from './WorkspacePageHeader'
import TableDetail, { TableCell, TableStatus } from './TableDetail'
import { GroupedWorkList } from './WorkSurface'
import FinanceControls, { emptyFinanceFilters, type FinanceFilters, type FinanceSort } from './FinanceControls'
import FinanceDetailDialog from './FinanceDetailDialog'
import { financeBranch, financePhase, financeSearch, financeStamp, financeTabs, invoiceDay, paymentMethod, paymentSource, paymentStates, reconciliationPhase, reconciliationStates, type FinanceView } from './financeView'
import type { Run } from './Workspace'
import './finance.css'

export default function FinanceWorkspace({branchId,run,onSelect}:{branchId:string;run:Run;onSelect?:(id:string)=>void}){
  const state=usePrototype(value=>value)
  useAccessContext()
  const [tab,setTab]=useState<FinanceView>('payment'),[filters,setFilters]=useState<FinanceFilters>({...emptyFinanceFilters}),[sort,setSort]=useState<FinanceSort>('issued'),[direction,setDirection]=useState<'asc'|'desc'>('desc')
  const [grouped,setGrouped]=useState(false),[selectedId,setSelectedId]=useState<string>()
  const tabs=financeTabs.filter(tab=>branches.some(branch=>inScope(branchId,branch.id)&&can(tab.permission,branch.id)))
  const current=tabs.find(item=>item.id===tab)??tabs[0],view=current?.id??'invoice'
  const base=state.orders.filter(order=>inScope(branchId,order.branchId)&&!order.cancelled&&order.pricing==='finalized')
  // Branch-level totals stay independent of the active tab and table filters.
  // Payment amounts require both invoice and payment access on the same branch.
  const invoiceBranches=branches.filter(branch=>inScope(branchId,branch.id)&&can('invoices.read',branch.id))
  const paymentBranches=invoiceBranches.filter(branch=>can('payments.read',branch.id))
  const summary=base.reduce((totals,order)=>{
    if(!invoiceBranches.some(branch=>branch.id===order.branchId))return totals
    const amount=orderTotal(order)
    totals.invoice+=amount
    if(paymentBranches.some(branch=>branch.id===order.branchId)){
      if(order.payment==='paid')totals.paid+=amount
      else totals.unpaid+=amount
    }
    return totals
  },{invoice:0,paid:0,unpaid:0})
  const scope=base.filter(order=>current&&can(current.permission,order.branchId))
  const selected=scope.find(order=>order.id===selectedId)
  const money=scope.some(order=>can('invoices.read',order.branchId)),payments=scope.some(order=>can('payments.read',order.branchId)),reconcile=scope.some(order=>can('reconciliation.read',order.branchId))
  const states=view==='pos'?reconciliationStates:view==='payment'?paymentStates:[{id:'final',label:'Invoice final',color:'#a3aaba'}]
  const counts=Object.fromEntries([['all',scope.length],...states.map(status=>[status.id,scope.filter(order=>financePhase(order,view)===status.id).length])]) as Record<string,number>
  const rows=scope.filter(order=>{
    const day=invoiceDay(order)
    return (!filters.query.trim()||financeSearch(order).includes(filters.query.trim().toLocaleLowerCase('id-ID')))&&(!filters.status||financePhase(order,view)===filters.status)&&(!filters.source||can('payments.read',order.branchId)&&(order.paymentSource??'none')===filters.source)&&(!filters.from||!!day&&day>=filters.from)&&(!filters.to||!!day&&day<=filters.to)
  }).sort((a,b)=>{
    const value=(order:Order)=>sort==='total'?can('invoices.read',order.branchId)?orderTotal(order):undefined:sort==='customer'?order.customerName:sort==='number'?order.invoice?.number:order.invoice?.issuedAt&&Number.isFinite(Date.parse(order.invoice.issuedAt))?order.invoice.issuedAt:undefined
    const left=value(a),right=value(b)
    if(left===undefined||right===undefined)return left===undefined?right===undefined?0:1:-1
    return (typeof left==='number'&&typeof right==='number'?left-right:String(left).localeCompare(String(right),'id-ID',{numeric:true}))*(direction==='desc'?-1:1)
  })
  const columns=view==='invoice'?
    [{label:'Invoice / pelanggan',width:'240px'},{label:'Diterbitkan',width:'155px'},{label:'Layanan',width:'150px'},{label:'Nominal final',width:'135px'},...(payments?[{label:'Pembayaran',width:'135px'}]:[]),...(reconcile?[{label:'Pencocokan',width:'135px'}]:[]),{label:'Tindakan',width:'145px'}]:view==='payment'?
    [{label:'Invoice / pelanggan',width:'240px'},{label:'Pembayaran',width:'160px'},{label:'Metode / sumber',width:'155px'},{label:'Referensi transaksi',width:'175px'},{label:'Waktu pembayaran',width:'160px'},...(money?[{label:'Nominal invoice',width:'130px'}]:[]),{label:'Tindakan',width:'145px'}]:
    [{label:'Invoice / pelanggan',width:'240px'},...(money?[{label:'Nominal invoice',width:'135px'}]:[]),...(payments?[{label:'Pembayaran',width:'135px'}]:[]),{label:'Pencocokan',width:'135px'},{label:'Referensi sumber',width:'170px'},...(money?[{label:'Nominal sumber / selisih',width:'175px'}]:[]),{label:'Dicocokkan',width:'155px'},{label:'Tindakan',width:'145px'}]
  const groups=grouped&&view!=='invoice'?states.map(status=>({...status,items:rows.filter(order=>financePhase(order,view)===status.id)})):[{id:'all',label:current?.label??'Invoice',color:'#a3aaba',items:rows}]
  const stateCell=(order:Order,kind:'payment'|'pos')=>{const allowed=can(kind==='payment'?'payments.read':'reconciliation.read',order.branchId),status=(kind==='payment'?paymentStates:reconciliationStates).find(status=>status.id===(kind==='payment'?order.payment:reconciliationPhase(order)))!;return allowed?<TableStatus tone={status.id==='paid'||status.id==='matched'?'green':status.id==='unpaid'||status.id==='discrepancy'?'amber':kind==='payment'?'blue':'neutral'}>{status.label}</TableStatus>:<span className="finance-muted">—</span>}
  const amountCell=(order:Order)=>can('invoices.read',order.branchId)?<span className="finance-amount">{rupiah(orderTotal(order))}</span>:<span className="finance-muted">—</span>
  function renderRow(order:Order){
    const invoice=order.invoice,record=order.reconciliationRecord,allowedMoney=can('invoices.read',order.branchId),editable=view==='pos'&&can('reconciliation.update',order.branchId)&&!!invoice&&!order.rejectedPrice
    return <tr key={order.id} data-finance-id={order.id} data-finance-phase={financePhase(order,view)} data-selected={selectedId===order.id} onClick={()=>setSelectedId(order.id)}>
      <td><button type="button" className="ws-list-task finance-identity" aria-label={`Buka keuangan ${order.code}`} onClick={event=>{event.stopPropagation();setSelectedId(order.id)}}><span className={`ws-check-outline ${view==='pos'&&order.reconciliation==='matched'?'is-done':''}`}>{view==='pos'&&order.reconciliation==='matched'&&<Check size={11}/>}</span><span className="ws-list-task-text"><strong title={invoice?.number}>{invoice?.number??order.code}</strong><small>{order.customerName??'Pelanggan'}</small>{invoice&&<small>{order.code}</small>}{branchId==='all'&&<small>{financeBranch(order.branchId)}</small>}</span></button></td>
      {view==='invoice'?<>
        <td><span className="finance-date">{financeStamp(invoice?.issuedAt)??'Waktu belum tercatat'}</span></td>
        <td><span className="finance-service">{order.serviceIds.map(id=>services.find(service=>service.id===id)?.name??id).join(', ')}</span></td>
        <td>{amountCell(order)}</td>{payments&&<td>{stateCell(order,'payment')}</td>}{reconcile&&<td>{stateCell(order,'pos')}</td>}
      </>:view==='payment'?<>
        <td><TableCell detail={<TableDetail title="Catatan pembayaran" label={order.code} notes={[order.payment!=='paid'&&order.checkout?.status==='failed'&&'Checkout gagal. Tinjau transaksi sebelum mencoba pembayaran kembali.',order.payment!=='paid'&&order.checkout?.status==='expired'&&'Sesi checkout kedaluwarsa. Buat sesi pembayaran baru.']}/>}>{stateCell(order,'payment')}</TableCell></td>
        <td><span className="ws-list-cell-stack"><span>{paymentMethod(order)}</span><small className="finance-muted">{paymentSource(order)}</small></span></td>
        <td><span className="finance-reference">{order.paidVia?.receiptNo??'Belum ada kuitansi'}</span></td>
        <td><span className="finance-date">{financeStamp(order.paidAt??order.paidVia?.at)??'Belum tercatat'}</span></td>{money&&<td>{amountCell(order)}</td>}
      </>:<>
        {money&&<td>{amountCell(order)}</td>}{payments&&<td>{stateCell(order,'payment')}</td>}<td>{stateCell(order,'pos')}</td>
        <td><span className="finance-reference">{order.posReference??'Belum dicatat'}</span></td>
        {money&&<td>{allowedMoney&&record?<TableCell detail={<TableDetail title="Hasil pencocokan nominal" label={order.code} tone={record.amount===record.invoiceTotal?'neutral':'warning'} notes={[record.amount===record.invoiceTotal?'Nominal sumber sesuai dengan invoice.':`Nominal sumber ${record.amount>record.invoiceTotal?'lebih besar':'lebih kecil'} ${rupiah(Math.abs(record.amount-record.invoiceTotal))} dari invoice.`]}/>}><span>{rupiah(record.amount)}</span></TableCell>:<span className="finance-muted">{allowedMoney?'Belum tercatat':'—'}</span>}</td>}
        <td><span className="ws-list-cell-stack"><span className="finance-date">{financeStamp(record?.at)??'Waktu belum tercatat'}</span>{record&&<small className="finance-muted">{record.by}</small>}</span></td>
      </>}
      <td><button className="finance-row-action" onClick={event=>{event.stopPropagation();setSelectedId(order.id)}}>{editable?order.reconciliationRecord?'Tinjau hasil':'Cocokkan':view==='invoice'?'Lihat invoice':'Lihat detail'}<ArrowUpRight size={14}/></button></td>
    </tr>
  }
  return <section className="ws-workspace ws-finance-workspace" style={{'--finance-table-width':`${columns.reduce((sum,column)=>sum+parseInt(column.width),0)}px`} as CSSProperties}>
    <WorkspacePageHeader title="Pembayaran & rekonsiliasi" subtitle="Invoice final, catatan transaksi, dan pencocokan nominal cabang" icon={Wallet}/>
    <section className="finance-overview" aria-label="Ringkasan nominal cabang dalam akses Anda" tabIndex={0}>
      <dl>
        <div className="finance-summary-card" data-metric="invoice"><dt>Total invoice</dt><dd>{invoiceBranches.length?rupiah(summary.invoice):'—'}</dd></div>
        <div className="finance-summary-card" data-metric="paid"><dt>Sudah dibayar</dt><dd>{paymentBranches.length?rupiah(summary.paid):'—'}</dd></div>
        <div className="finance-summary-card" data-metric="unpaid"><dt>Belum lunas</dt><dd>{paymentBranches.length?rupiah(summary.unpaid):'—'}</dd></div>
      </dl>
    </section>
    <div className="ws-project-viewbar"><div className="finance-tabs" role="group" aria-label="Tampilan pembayaran dan rekonsiliasi">{tabs.map(item=><button key={item.id} aria-label={item.label} aria-pressed={view===item.id} onClick={()=>{setTab(item.id);setFilters(value=>({...value,status:'',source:''}));setSelectedId(undefined)}}>{item.id==='invoice'?<FileText size={15}/>:item.id==='payment'?<CreditCard size={15}/>:<ListChecks size={15}/>} {item.label}</button>)}</div>
    </div>
    <FinanceControls key={view} view={view} filters={filters} onChange={setFilters} count={rows.length} counts={counts} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection} money={money} grouped={grouped} onGroup={()=>setGrouped(!grouped)}/>
    {rows.length?<GroupedWorkList key={`${view}:${grouped}`} label={`Daftar ${current?.label.toLocaleLowerCase('id-ID')??'keuangan'}`} columns={columns} groups={groups} grouped={grouped&&view!=='invoice'} renderRow={renderRow}/>:<div className="finance-empty"><Search size={27}/><h2>{scope.length?'Tidak ada catatan yang cocok':'Belum ada invoice final dalam cakupan'}</h2><p>{scope.length?'Sesuaikan kata pencarian, status, atau periode invoice.':'Invoice muncul setelah pemeriksaan selesai dan harga final diterbitkan.'}</p>{scope.length>0&&<Action secondary onClick={()=>setFilters({...emptyFinanceFilters})}>Reset filter</Action>}</div>}
    <footer className="finance-footer"><span>{rows.length} dari {scope.length} invoice</span></footer>
    <ModalPresence>{selected&&<FinanceDetailDialog key={`${view}:${selected.id}`} order={selected} view={view} run={run} onClose={()=>setSelectedId(undefined)} onSelect={onSelect&&can('orders.read',selected.branchId)?()=>{setSelectedId(undefined);onSelect(selected.id)}:undefined}/>}</ModalPresence>
  </section>
}
