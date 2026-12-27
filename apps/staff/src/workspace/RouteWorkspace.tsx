import { useState } from 'react'
import { AlertCircle, ArrowUpRight, Bike, Check, History, List, Plus, Route, Truck } from 'lucide-react'
import { branches } from '@laundrymoe/domain/store'
import { can, canForUser, useAccessContext, usePrototype, type Batch } from '@laundrymoe/domain/prototype'
import { routeProgress } from '@laundrymoe/domain/routeHandover'
import { inScope, userName } from './accessPolicy'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from './WorkspacePageHeader'
import TableDetail, { TableCell, TableStatus } from './TableDetail'
import DispatchControls, { emptyDispatchFilters, type DispatchFilters, type DispatchSort } from './DispatchControls'
import { compareWorkValues, GroupedWorkList } from './WorkSurface'
import DeliveryScheduling from './DeliveryScheduling'
import { NewRouteDialog, RouteDetail } from './RouteDialogs'
import { branchName, deliveryQueue, routeIsHistory, routeStateOptions, routeStates, slotCaption } from './dispatchView'
import type { Run } from './Workspace'
import './dispatch.css'

type RouteView='active'|'delivery'|'history'
export default function RouteWorkspace({branchId,run,onSelect}:{branchId:string;run:Run;onSelect:(id:string)=>void}){
  const state=usePrototype(value=>value)
  useAccessContext()
  const dispatch=branches.some(branch=>inScope(branchId,branch.id)&&can('dispatch.read',branch.id))
  const scheduling=branches.some(branch=>inScope(branchId,branch.id)&&can('scheduling.read',branch.id))
  const [tab,setTab]=useState<RouteView>(dispatch?'active':'delivery')
  const [creating,setCreating]=useState(false)
  const scope=state.batches.filter(batch=>inScope(branchId,batch.branchId)&&can('dispatch.read',batch.branchId))
  const active=scope.filter(batch=>!routeIsHistory(state,batch)),history=scope.filter(batch=>routeIsHistory(state,batch))
  const waiting=deliveryQueue(state,branchId)
  const view=dispatch?(tab==='delivery'&&!scheduling?'active':tab):'delivery'
  const tabs=[...(dispatch?[{id:'active',label:'Rute aktif',count:active.length,icon:List}]:[]),...(scheduling?[{id:'delivery',label:'Jadwal pengantaran',count:waiting.length,icon:Truck}]:[]),...(dispatch?[{id:'history',label:'Riwayat rute',count:history.length,icon:History}]:[])]
  const canCreate=branchId!=='all'&&can('dispatch.create',branchId)
  return <section className="ws-workspace ws-dispatch-workspace">
    <WorkspacePageHeader title="Rute & pengantaran" subtitle={`${active.length} rute aktif, ${active.filter(batch=>routeProgress(state,batch).status==='awaiting_branch').length} menunggu penyerahan, ${waiting.length} pengantaran belum masuk rute`} icon={Route}/>
    <div className="ws-project-viewbar"><div className="dispatch-tabs" role="group" aria-label="Tampilan rute dan pengantaran">{tabs.map(({id,label,count,icon:Icon})=><button type="button" key={id} aria-label={label} aria-pressed={view===id} onClick={()=>setTab(id as RouteView)}><Icon size={15}/>{label}<span aria-hidden="true">{count}</span></button>)}</div>{canCreate?<Action className="dispatch-create-action" onClick={()=>setCreating(true)}><Plus size={15}/>Rute baru</Action>:<span className="dispatch-view-caption">Jadwalkan → tugaskan → serahkan</span>}</div>
    {view==='delivery'?<DeliveryScheduling key="delivery" branchId={branchId} run={run} onSelect={onSelect} onRoutes={()=>setTab('active')} canViewRoutes={dispatch}/>:<BatchesPanel key={view} branchId={branchId} run={run} onSelect={onSelect} history={view==='history'} onCreate={canCreate?()=>setCreating(true):undefined} onDelivery={scheduling?()=>setTab('delivery'):undefined}/>}
    <ModalPresence>{creating&&canCreate&&<NewRouteDialog branchId={branchId} run={run} onClose={()=>setCreating(false)} onCreated={()=>{setCreating(false);setTab('active')}}/>}</ModalPresence>
  </section>
}

export function BatchesPanel({branchId,run,onSelect,history=false,onCreate,onDelivery}:{branchId:string;run:Run;onSelect:(id:string)=>void;history?:boolean;onCreate?:()=>void;onDelivery?:()=>void}){
  const state=usePrototype(value=>value)
  const [filters,setFilters]=useState<DispatchFilters>({...emptyDispatchFilters}),[sort,setSort]=useState<DispatchSort>('default'),[direction,setDirection]=useState<'asc'|'desc'>('asc')
  const [selectedId,setSelectedId]=useState<string>(),[grouped,setGrouped]=useState(true)
  const scope=state.batches.filter(batch=>inScope(branchId,batch.branchId)&&can('dispatch.read',batch.branchId))
  const candidates=scope.filter(batch=>routeIsHistory(state,batch)===history)
  const selected=scope.find(batch=>batch.id===selectedId)
  const statuses=routeStateOptions.filter(item=>history?['done','cancelled'].includes(item.id):!['done','cancelled'].includes(item.id))
  const drivers=state.access.users.filter(user=>candidates.some(batch=>batch.courier===user.id)).map(user=>({id:user.id,label:user.name}))
  const rows=candidates.slice().reverse().filter(batch=>{
    const slot=state.slots.find(slot=>slot.id===batch.slotId),query=filters.query.trim().toLocaleLowerCase('id-ID')
    const readable=state.orders.filter(order=>batch.orderIds.includes(order.id)&&can('orders.read',order.branchId))
    const haystack=[batch.id,userName(state,batch.courier),branchName(batch.branchId,branches),slot&&slotCaption(slot),...readable.flatMap(order=>[order.code,order.customerName])].join(' ').toLocaleLowerCase('id-ID')
    return (!filters.status||routeProgress(state,batch).status===filters.status)&&(!filters.driver||batch.courier===filters.driver)&&(!filters.day||slot?.day===filters.day)&&(!query||haystack.includes(query))
  }).sort((a,b)=>{
    if(sort==='default')return 0
    const value=(batch:Batch)=>sort==='code'?batch.id:sort==='driver'?userName(state,batch.courier):(()=>{const slot=state.slots.find(slot=>slot.id===batch.slotId);return slot?`${slot.day}T${String(slot.start).padStart(2,'0')}`:undefined})()
    return compareWorkValues(value(a),value(b),direction)
  })
  const hasFilters=Object.values(filters).some(Boolean)
  const columns=[{label:'Rute / cabang',width:'210px'},{label:'Driver',width:'175px'},{label:'Jadwal rute',width:'180px'},{label:'Kunjungan',width:'175px'},{label:'Status & penyerahan',width:'270px'},{label:'Langkah berikutnya',width:'160px'}]
  const groups=grouped?statuses.map(status=>({id:status.id,label:status.label,color:routeStates[status.id as keyof typeof routeStates].color,items:rows.filter(batch=>routeProgress(state,batch).status===status.id)})):[{id:'all',label:'Semua rute',color:'#a4a7b1',items:rows}]
  function renderRow(batch:Batch){
    const progress=routeProgress(state,batch),status=routeStates[progress.status],slot=state.slots.find(slot=>slot.id===batch.slotId),closed=batch.orderIds.length-progress.pendingStops
    const blocked=(!history&&!canForUser(batch.courier,'visits.execute',batch.branchId))
    const caption=progress.status==='draft'?'Tinjau & tugaskan':progress.status==='awaiting_branch'?'Lihat penyerahan':history?'Lihat riwayat':'Lihat rute'
    return <tr key={batch.id} data-route-id={batch.id} data-route-status={progress.status} data-selected={selectedId===batch.id} onClick={()=>setSelectedId(batch.id)}>
      <td><button type="button" className="ws-list-task dispatch-identity" aria-label={`Buka rute ${batch.id}`} onClick={event=>{event.stopPropagation();setSelectedId(batch.id)}}><span className={`ws-check-outline ${progress.status==='done'?'is-done':''}`}>{progress.status==='done'&&<Check size={11}/>}</span><span className="ws-list-task-text"><strong>{batch.id}</strong><small>{branchName(batch.branchId,branches)}</small></span></button></td>
      <td><span className="ws-list-assignee"><span className="dispatch-avatar">{userName(state,batch.courier).split(' ').map(part=>part[0]).slice(0,2).join('')}</span><span className="ws-list-cell-stack"><span>{userName(state,batch.courier)}</span><small className="dispatch-muted">{batch.vehicle}</small></span></span></td>
      <td><span className="ws-list-cell-stack"><span>{slot?slotCaption(slot).split(', ').slice(0,-1).join(', '):'Jadwal belum tercatat'}</span><small className="dispatch-muted">{slot?`${slot.label} WIB`:'—'}</small></span></td>
      <td><span className="ws-list-cell-stack"><span>{batch.cancelled?'Rute dibatalkan':`${closed} / ${batch.orderIds.length} titik ditutup`}</span><span className="dispatch-progress" role="progressbar" aria-label={`Kunjungan ${batch.id}`} aria-valuenow={batch.cancelled?0:closed} aria-valuemin={0} aria-valuemax={batch.orderIds.length}><i style={{width:`${batch.cancelled?0:closed/Math.max(1,batch.orderIds.length)*100}%`}}/></span><small className="dispatch-muted">{batch.cancelled?'Lihat alasan di riwayat':`${progress.pendingStops} titik tersisa`}</small></span></td>
      <td><TableCell detail={<TableDetail title="Catatan rute & penyerahan" label={batch.id} tone={blocked||progress.pickups.length||progress.packages.length?'warning':'neutral'} notes={[blocked&&'Izin kunjungan driver perlu ditinjau.',progress.pickups.length>0&&`${progress.pickups.length} jemputan masih dibawa driver.`,progress.packages.length>0&&`${progress.packages.length} paket gagal antar perlu dikembalikan ke cabang.`,batch.branchHandover&&`Diterima ${batch.branchHandover.recipientName}.`,!batch.departed&&batch.locked&&'Menunggu driver berangkat.']}/>}><TableStatus tone={progress.status==='awaiting_branch'?'amber':progress.status==='running'?'blue':progress.status==='done'?'green':progress.status==='locked'?'violet':'neutral'}>{status.label}</TableStatus></TableCell></td>
      <td><button className="dispatch-row-action" type="button" onClick={event=>{event.stopPropagation();setSelectedId(batch.id)}}>{caption}<ArrowUpRight size={14}/></button></td>
    </tr>
  }
  return <>
    <DispatchControls filters={filters} onChange={setFilters} statuses={statuses} drivers={drivers} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection} count={rows.length}><span className="dispatch-table-label">{history?<History size={15}/>:<Bike size={15}/>} {history?'Riwayat penugasan':'Daftar penugasan'}</span><button className="ws-filter-button" aria-label="Kelompokkan rute berdasarkan status" aria-pressed={grouped} onClick={()=>setGrouped(!grouped)}>Kelompok: {grouped?'Status':'Tidak ada'}</button></DispatchControls>
    {rows.length?<GroupedWorkList label={history?'Riwayat rute':'Daftar rute aktif'} columns={columns} groups={groups} grouped={grouped} renderRow={renderRow}/>:<div className="dispatch-empty"><Route size={28}/><h2>{hasFilters?'Tidak ada rute yang cocok':history?'Belum ada riwayat rute':'Belum ada rute aktif'}</h2><p>{hasFilters?'Coba kata pencarian lain atau sesuaikan filter.':history?'Rute selesai dan dibatalkan tersimpan di sini, termasuk riwayat penyerahannya.':branchId==='all'?'Pilih satu cabang untuk menyusun rute dan menugaskan driver.':'Susun kunjungan pada jadwal yang sama, lalu tugaskan ke driver cabang.'}</p><div>{hasFilters?<Action secondary onClick={()=>setFilters({...emptyDispatchFilters})}>Reset filter</Action>:<>{onCreate&&!history&&<Action onClick={onCreate}><Plus size={15}/>Susun rute pertama</Action>}{onDelivery&&!history&&<Action secondary onClick={onDelivery}>Lihat jadwal pengantaran</Action>}</>}</div></div>}
    <footer className="dispatch-footer"><span>{rows.length} rute ditampilkan{grouped?', dikelompokkan berdasarkan status':''}</span><span><AlertCircle size={13}/>Titik ditutup ≠ barang diterima cabang</span></footer>
    <ModalPresence>{selected&&<RouteDetail key={selected.id} batch={selected} run={run} onClose={()=>setSelectedId(undefined)} onSelect={id=>{setSelectedId(undefined);onSelect(id)}}/>}</ModalPresence>
  </>
}
