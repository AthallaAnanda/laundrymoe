import { useState, type CSSProperties } from 'react'
import { ArrowUpRight, Check, Search, ShieldCheck } from 'lucide-react'
import { rupiah, type Order } from '@laundrymoe/domain/data'
import { can, useAccessContext, usePrototype } from '@laundrymoe/domain/prototype'
import { branches } from '@laundrymoe/domain/store'
import { inScope } from './accessPolicy'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from './WorkspacePageHeader'
import TableDetail, { TableCell, TableStatus } from './TableDetail'
import CaseControls, { emptyCaseFilters, type CaseFilters, type CaseSort } from './CaseControls'
import { compareWorkValues, GroupedWorkList } from './WorkSurface'
import ClaimCaseDialog from './ClaimCaseDialog'
import CaseDemoButton from './CaseDemoButton'
import { caseBranch, caseDay, caseStamp, claimActions, claimClosed, claimCreated, claimNextStep, claimRefundPhase, claimStates, claimUpdated, lastCaseAuthor, refundStates } from './caseView'
import type { Run } from './Workspace'
import './cases.css'

type View='active'|'refunds'|'history'
export default function ClaimsWorkspace({branchId,run,onSelect}:{branchId:string;owner?:boolean;run:Run;onSelect?:(id:string)=>void}){
  const state=usePrototype(value=>value)
  useAccessContext()
  const [tab,setTab]=useState<View>('active'),[filters,setFilters]=useState<CaseFilters>({...emptyCaseFilters}),[sort,setSort]=useState<CaseSort>('updated'),[direction,setDirection]=useState<'asc'|'desc'>('desc'),[grouped,setGrouped]=useState(false),[selectedId,setSelectedId]=useState<string>()
  const scope=state.orders.filter(order=>inScope(branchId,order.branchId)&&can('claims.read',order.branchId)&&!!order.claim)
  const refundAllowed=branches.some(branch=>inScope(branchId,branch.id)&&can('claims.read',branch.id)&&can('refunds.read',branch.id))
  const view=tab==='refunds'&&!refundAllowed?'active':tab
  const matchesView=(order:Order,view:View)=>view==='history'?claimClosed(order):view==='refunds'?can('refunds.read',order.branchId)&&(order.claim!.status==='refunded'||order.claim!.status==='approved'&&!!order.claim!.refund):!claimClosed(order)
  const views=[{id:'active',label:'Klaim aktif'},...(refundAllowed?[{id:'refunds',label:'Refund'}]:[]),{id:'history',label:'Riwayat'}]
  const selected=scope.find(order=>order.id===selectedId),candidates=scope.filter(order=>matchesView(order,view))
  const phase=(order:Order)=>view==='refunds'?claimRefundPhase(order):order.claim!.status
  const statuses=view==='refunds'?refundStates:claimStates.filter(status=>view==='history'?['rejected','refunded'].includes(status.id):!['rejected','refunded'].includes(status.id))
  const statusCounts=Object.fromEntries([['all',candidates.length],...statuses.map(status=>[status.id,candidates.filter(order=>phase(order)===status.id).length])]) as Record<string,number>
  const rows=candidates.filter(order=>{
    const claim=order.claim!,day=caseDay(claimCreated(order)),query=filters.query.trim().toLocaleLowerCase('id-ID')
    return (!query||[order.code,order.customerName,claim.type,claim.note,caseBranch(order.branchId)].join(' ').toLocaleLowerCase('id-ID').includes(query))&&(!filters.status||phase(order)===filters.status)&&(!filters.category||claim.type===filters.category)&&(!filters.flag||(filters.flag==='escalated'?!!claim.escalation:!claim.escalation))&&(!filters.from||!!day&&day>=filters.from)&&(!filters.to||!!day&&day<=filters.to)
  }).sort((a,b)=>{const value=(order:Order)=>sort==='subject'?order.claim!.type:sort==='order'?order.code:sort==='created'?claimCreated(order):claimUpdated(order);return compareWorkValues(value(a),value(b),direction)})
  const financial=candidates.some(order=>can('refunds.read',order.branchId))
  const columns=[{label:'Klaim / pesanan',width:'220px'},{label:'Jenis masalah',width:'205px'},{label:'Status',width:'225px'},{label:'Langkah berikutnya',width:'180px'},{label:'Aktivitas terakhir',width:'145px'},...(financial?[{label:'Refund',width:'150px'}]:[]),{label:'Tindakan',width:'130px'}]
  const groups=grouped?statuses.map(status=>({...status,items:rows.filter(order=>phase(order)===status.id)})):[{id:'all',label:'Klaim',color:'#a5aab5',items:rows}]
  const hasFilters=Object.values(filters).some(Boolean)
  function renderRow(order:Order){
    const claim=order.claim!,status=claimStates.find(status=>status.id===claim.status)!,refundStatus=refundStates.find(status=>status.id===claimRefundPhase(order))!,actions=claimActions(order)
    return <tr key={order.id} data-claim-id={order.id} data-case-status={claim.status} data-selected={selectedId===order.id} onClick={()=>setSelectedId(order.id)}>
      <td><button type="button" className="ws-list-task case-identity" aria-label={`Buka klaim ${order.code}`} onClick={event=>{event.stopPropagation();setSelectedId(order.id)}}><span className={`ws-check-outline ${claimClosed(order)?'is-done':''}`}>{claimClosed(order)&&<Check size={11}/>}</span><span className="ws-list-task-text"><strong>{order.code}</strong><small>{order.customerName??'Pelanggan'}</small>{branchId==='all'&&<small>{caseBranch(order.branchId)}</small>}</span></button></td>
      <td><span className="ws-list-cell-stack"><span className="case-claim-topic">{claim.type}</span><small className="case-muted">{claim.evidence?.length??0} foto bukti</small></span></td>
      <td><TableCell detail={claim.escalation&&<TableDetail title="Eskalasi klaim" label={order.code} notes={['Eskalasi tercatat. Klaim memerlukan peninjauan sesuai kewenangan.']}/>}><TableStatus tone={claim.status==='reviewing'?'blue':claim.status==='need_info'?'amber':claim.status==='approved'?'violet':claim.status==='refunded'?'green':'neutral'}>{status.label}</TableStatus></TableCell></td>
      <td><span className="case-date">{view==='refunds'?refundStatus.label:claimNextStep(order)}</span></td>
      <td><span className="ws-list-cell-stack"><span className="case-date">{caseStamp(claimUpdated(order))??'Waktu belum tercatat'}</span><small className="case-muted">{lastCaseAuthor(claim.history??[])}</small></span></td>
      {financial&&<td>{can('refunds.read',order.branchId)?<TableCell detail={claim.refundApproved&&<TableDetail title="Persetujuan refund" label={order.code} tone="neutral" notes={[`Nominal disetujui oleh ${claim.refundApproved.by}.`]}/>}><span className="case-refund-amount">{claim.refund?rupiah(claim.refund):'Belum diusulkan'}</span></TableCell>:<span className="case-muted">—</span>}</td>}
      <td><button className="case-row-action" onClick={event=>{event.stopPropagation();setSelectedId(order.id)}}>{actions.length?'Tinjau klaim':'Lihat klaim'}<ArrowUpRight size={14}/></button></td>
    </tr>
  }
  return <section className="ws-workspace ws-cases-workspace ws-claims-workspace" style={{'--case-table-width':`${columns.reduce((sum,column)=>sum+parseInt(column.width),0)}px`} as CSSProperties}>
    <WorkspacePageHeader title="Klaim & refund" subtitle={`${scope.filter(order=>!claimClosed(order)).length} klaim aktif, ${scope.filter(order=>!claimClosed(order)&&order.claim?.escalation).length} eskalasi tercatat`} icon={ShieldCheck}/>
    <div className="ws-project-viewbar"><div className="case-view-tabs" role="group" aria-label="Tampilan klaim dan refund">{views.map(item=><button key={item.id} aria-label={item.label} aria-pressed={view===item.id} onClick={()=>{setTab(item.id as View);setFilters(value=>({...value,status:'',flag:''}))}}>{item.label}<span aria-hidden="true">{scope.filter(order=>matchesView(order,item.id as View)).length}</span></button>)}</div></div>
    <CaseControls kind="claims" filters={filters} onChange={setFilters} statuses={statuses} categories={[...new Set(candidates.map(order=>order.claim!.type))].sort()} flags={[{id:'escalated',label:'Eskalasi tercatat'},{id:'regular',label:'Belum dieskalasi'}]} count={rows.length} counts={statusCounts} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection} grouped={grouped} onGroup={()=>setGrouped(!grouped)}/>
    {rows.length?<GroupedWorkList key={`${view}:${grouped}`} label="Daftar klaim dan refund" columns={columns} groups={groups} grouped={grouped} renderRow={renderRow}/>:<div className="case-empty"><Search size={27}/><h2>{hasFilters?'Tidak ada klaim yang cocok':'Belum ada klaim pada tampilan ini'}</h2><p>{hasFilters?'Sesuaikan pencarian, jenis masalah, eskalasi, atau periode pengajuan.':view==='refunds'?'Klaim disetujui dengan usulan nominal dan refund tercatat tampil di sini.':'Klaim yang diajukan pelanggan tampil sesuai cakupan cabang dan izin Anda.'}</p>{hasFilters&&<Action secondary onClick={()=>setFilters({...emptyCaseFilters})}>Reset filter</Action>}</div>}
    <footer className="case-footer"><span>{rows.length} dari {candidates.length} klaim</span><CaseDemoButton kind="claims" branchId={branchId} run={run}/></footer>
    <ModalPresence>{selected&&<ClaimCaseDialog key={selected.id} order={selected} run={run} onClose={()=>setSelectedId(undefined)} onSelect={onSelect&&can('orders.read',selected.branchId)?()=>{setSelectedId(undefined);onSelect(selected.id)}:undefined}/>}</ModalPresence>
  </section>
}
