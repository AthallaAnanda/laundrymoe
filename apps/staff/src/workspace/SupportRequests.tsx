import { useState, type CSSProperties } from 'react'
import { ArrowUpRight, Check, LifeBuoy, Paperclip, Search } from 'lucide-react'
import { can, useAccessContext, usePrototype } from '@laundrymoe/domain/prototype'
import type { SupportRequest } from '@laundrymoe/domain/data'
import { inScope } from './accessPolicy'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from './WorkspacePageHeader'
import { TableStatus } from './TableDetail'
import CaseControls, { emptyCaseFilters, type CaseFilters, type CaseSort } from './CaseControls'
import { compareWorkValues, GroupedWorkList } from './WorkSurface'
import { caseBranch, caseDay, caseStamp, lastCaseAuthor, supportCode, supportStates } from './caseView'
import SupportCaseDialog from './SupportCaseDialog'
import CaseDemoButton from './CaseDemoButton'
import type { Run } from './Workspace'
import './cases.css'

type View='active'|'waiting'|'closed'
const views=[{id:'active',label:'Perlu ditangani'},{id:'waiting',label:'Menunggu pelanggan'},{id:'closed',label:'Selesai'}] as const
const phase=(request:SupportRequest):View=>request.status==='resolved'?'closed':request.status==='need_info'?'waiting':'active'
export default function SupportRequestsPanel({branchId,run,onSelect}:{branchId:string;owner?:boolean;run:Run;onSelect?:(id:string)=>void}){
  const state=usePrototype(value=>value)
  useAccessContext()
  const [view,setView]=useState<View>('active'),[filters,setFilters]=useState<CaseFilters>({...emptyCaseFilters}),[sort,setSort]=useState<CaseSort>('updated'),[direction,setDirection]=useState<'asc'|'desc'>('desc'),[grouped,setGrouped]=useState(false),[selectedId,setSelectedId]=useState<string>()
  const scope=(state.supportRequests??[]).filter(request=>(request.branchId?inScope(branchId,request.branchId):can('support.read','*'))&&can('support.read',request.branchId??'*'))
  const selected=scope.find(request=>request.id===selectedId),candidates=scope.filter(request=>phase(request)===view)
  const statuses=supportStates.filter(status=>view==='active'?['submitted','reviewing'].includes(status.id):view==='waiting'?status.id==='need_info':status.id==='resolved')
  const statusCounts=Object.fromEntries([['all',candidates.length],...statuses.map(status=>[status.id,candidates.filter(request=>request.status===status.id).length])]) as Record<string,number>
  const rows=candidates.filter(request=>{
    const day=caseDay(request.createdAt),query=filters.query.trim().toLocaleLowerCase('id-ID')
    return (!query||[request.id,supportCode(request),request.type,request.note,request.orderCode,caseBranch(request.branchId)].join(' ').toLocaleLowerCase('id-ID').includes(query))&&(!filters.status||request.status===filters.status)&&(!filters.category||request.type===filters.category)&&(!filters.flag||(filters.flag==='unassigned'?!request.branchId:!!request.orderId))&&(!filters.from||!!day&&day>=filters.from)&&(!filters.to||!!day&&day<=filters.to)
  }).sort((a,b)=>{const value=(request:SupportRequest)=>sort==='subject'?request.type:sort==='order'?request.orderCode:sort==='created'?request.createdAt:request.updatedAt;return compareWorkValues(value(a),value(b),direction)})
  const columns=[{label:'Laporan / topik',width:'280px'},{label:'Pesanan / cakupan',width:'205px'},{label:'Status',width:'160px'},{label:'Aktivitas terakhir',width:'210px'},{label:'Lampiran',width:'100px'},{label:'Tindakan',width:'145px'}]
  const counts=Object.fromEntries(views.map(item=>[item.id,scope.filter(request=>phase(request)===item.id).length]))
  const groups=grouped?statuses.map(status=>({...status,items:rows.filter(request=>request.status===status.id)})):[{id:'all',label:'Laporan',color:'#a5aab5',items:rows}]
  const hasFilters=Object.values(filters).some(Boolean)
  function renderRow(request:SupportRequest){
    const status=supportStates.find(status=>status.id===request.status)!
    return <tr key={request.id} data-support-id={request.id} data-case-status={request.status} data-selected={selectedId===request.id} onClick={()=>setSelectedId(request.id)}>
      <td><button type="button" className="ws-list-task case-identity" aria-label={`Buka laporan ${supportCode(request)}`} onClick={event=>{event.stopPropagation();setSelectedId(request.id)}}><span className={`ws-check-outline ${request.status==='resolved'?'is-done':''}`}>{request.status==='resolved'&&<Check size={11}/>}</span><span className="ws-list-task-text"><strong className="case-subject" title={request.type}>{request.type}</strong><small>{supportCode(request)}</small></span></button></td>
      <td><span className="ws-list-cell-stack"><span>{request.orderCode??'Tanpa pesanan'}</span><small className="case-muted">{caseBranch(request.branchId)}</small></span></td>
      <td><TableStatus tone={request.status==='reviewing'?'blue':request.status==='need_info'?'amber':request.status==='resolved'?'green':'neutral'}>{status.label}</TableStatus></td>
      <td><span className="ws-list-cell-stack"><span className="case-date">{caseStamp(request.updatedAt)??'Waktu belum tercatat'}</span><small className="case-muted">{lastCaseAuthor(request.history)}</small></span></td>
      <td><span className="case-attachment-count"><Paperclip size={13}/>{request.evidence?.length??0} foto</span></td>
      <td><button className="case-row-action" onClick={event=>{event.stopPropagation();setSelectedId(request.id)}}>{request.status!=='resolved'&&can('support.update',request.branchId??'*')?'Tanggapi':'Lihat laporan'}<ArrowUpRight size={14}/></button></td>
    </tr>
  }
  return <section className="ws-workspace ws-cases-workspace ws-support-workspace" style={{'--case-table-width':`${columns.reduce((sum,column)=>sum+parseInt(column.width),0)}px`} as CSSProperties}>
    <WorkspacePageHeader title="Bantuan & laporan" subtitle={`${counts.active} perlu ditangani, ${counts.waiting} menunggu pelanggan`} icon={LifeBuoy}/>
    <div className="ws-project-viewbar"><div className="case-view-tabs" role="group" aria-label="Tampilan laporan bantuan">{views.map(item=><button key={item.id} aria-label={item.label} aria-pressed={view===item.id} onClick={()=>{setView(item.id);setFilters(value=>({...value,status:''}))}}>{item.label}<span aria-hidden="true">{counts[item.id]}</span></button>)}</div></div>
    <CaseControls kind="support" filters={filters} onChange={setFilters} statuses={statuses} categories={[...new Set(candidates.map(request=>request.type))].sort()} flags={[{id:'order',label:'Terkait pesanan'},...(can('support.read','*')?[{id:'unassigned',label:'Tanpa cabang'}]:[])]} count={rows.length} counts={statusCounts} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection} grouped={grouped} onGroup={()=>setGrouped(!grouped)}/>
    {rows.length?<GroupedWorkList key={`${view}:${grouped}`} label="Daftar laporan bantuan" columns={columns} groups={groups} grouped={grouped} renderRow={renderRow}/>:<div className="case-empty"><Search size={27}/><h2>{hasFilters?'Tidak ada laporan yang cocok':'Belum ada laporan pada tampilan ini'}</h2><p>{hasFilters?'Sesuaikan pencarian, status, jenis masalah, atau periode pengajuan.':'Laporan pelanggan akan tampil sesuai cakupan cabang dan izin Anda.'}</p>{hasFilters&&<Action secondary onClick={()=>setFilters({...emptyCaseFilters})}>Reset filter</Action>}</div>}
    <footer className="case-footer"><span>{rows.length} dari {candidates.length} laporan</span><CaseDemoButton kind="support" branchId={branchId} run={run}/></footer>
    <ModalPresence>{selected&&<SupportCaseDialog key={selected.id} request={selected} run={run} onClose={()=>setSelectedId(undefined)} onSelect={onSelect&&selected.orderId&&can('orders.read',selected.branchId)?()=>{setSelectedId(undefined);onSelect(selected.orderId!)}:undefined}/>}</ModalPresence>
  </section>
}
