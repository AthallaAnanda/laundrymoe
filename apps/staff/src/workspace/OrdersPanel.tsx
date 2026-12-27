import { useRef, useState, type CSSProperties } from 'react'
import { Check, ChevronDown, Layers3, List, Minus, Rows3, Search, ShoppingBag, UserRound } from 'lucide-react'
import { estimateIncomplete, rupiah, services, type Order } from '@laundrymoe/domain/data'
import { can, orderTotal, usePrototype, type Role } from '@laundrymoe/domain/prototype'
import { custodyLabel } from '@laundrymoe/domain/operations'
import { branches } from '@laundrymoe/domain/store'
import { readableOrders } from './accessPolicy'
import WorkFilters,{matchWorkFilters,useWorkFilters} from './WorkFilters'
import { orderAttention,pipelineOf,pipelineColumns } from './OperationsBoard'
import type { Run } from './Workspace'
import WorkspacePageHeader from './WorkspacePageHeader'
import WorkspacePopover from './WorkspacePopover'
import { StaffAvatar } from './TaskMetadata'
import TableDetail, { TableCell, TableStatus } from './TableDetail'
import { compareWorkOrders, GroupedWorkList, type WorkSort, type WorkSortDirection } from './WorkSurface'
import './orders.css'

type View='all'|'active'|'completed'|'cancelled'
type Grouping='none'|'stage'|'assignee'
const views=[{id:'all',label:'Semua'},{id:'active',label:'Aktif'},{id:'completed',label:'Selesai'},{id:'cancelled',label:'Dibatalkan'}] as const
const groupOptions=[{id:'none',label:'Tanpa pengelompokan',icon:List},{id:'stage',label:'Tahap pesanan',icon:Layers3},{id:'assignee',label:'Penanggung jawab',icon:UserRound}] as const
const isCompleted=(order:Order)=>!order.cancelled&&(order.stage>=9||!!order.rejectedPrice&&order.disposition==='returned')
function matchesView(order:Order,view:View){
  if(view==='all')return true
  if(view==='cancelled')return !!order.cancelled
  if(view==='completed')return isCompleted(order)
  return !order.cancelled&&!isCompleted(order)
}
export function registryStage(order:Order){
  if(order.cancelled)return{id:'cancelled',label:'Dibatalkan',color:'#a1a5ae'}
  if(order.rejectedPrice)return{id:'returned',label:order.disposition==='returned'?'Dikembalikan':'Pengembalian',color:'#c78e55'}
  return pipelineColumns.find(column=>column.id===pipelineOf(order))!
}

export default function OrdersPanel({branchId,onSelect,selected}:{branchId:string;selected:string|null;onSelect:(id:string|null)=>void;role:Role;run:Run}) {
  const state=usePrototype(s=>s)
  const {filters,setFilters,reset}=useWorkFilters()
  const [view,setView]=useState<View>('all')
  const [grouping,setGrouping]=useState<Grouping>('none')
  const [groupOpen,setGroupOpen]=useState(false)
  const [sort,setSort]=useState<WorkSort>('default')
  const [direction,setDirection]=useState<WorkSortDirection>('asc')
  const groupAnchor=useRef<HTMLButtonElement>(null)
  const scope=readableOrders(state,branchId)
  function assignee(order:Order){
    if(order.cancelled||isCompleted(order))return undefined
    const id=order.stage===5?order.jobs?.find(job=>job.status!=='packed'&&job.assignedTo)?.assignedTo:[0,1,7,8].includes(order.stage)?order.assignedCourier:undefined
    return state.access.users.find(user=>user.id===id)
  }
  const attention=(order:Order)=>order.cancelled||isCompleted(order)?'':order.rejectedPrice?'Tindak lanjut pengembalian cucian':orderAttention(order)
  const rows=scope.filter(order=>matchesView(order,view)&&matchWorkFilters(order,filters,registryStage(order).id,!!attention(order))).sort(compareWorkOrders(sort,direction,order=>assignee(order)?.name))
  const financial=scope.some(order=>can('invoices.read',order.branchId))
  const payments=scope.some(order=>can('payments.read',order.branchId))
  const counts=Object.fromEntries(views.map(item=>[item.id,scope.filter(order=>matchesView(order,item.id)).length])) as Record<View,number>
  const resetFilters=()=>{reset();setView('all')}
  const columns=[
    {label:'Pesanan / pelanggan',width:'240px'},{label:'Layanan',width:'190px'},{label:'Penanggung jawab',width:'190px'},{label:'Jadwal jemput',width:'155px'},{label:'Status pesanan',width:'165px'},{label:'Posisi barang',width:'140px'},
    ...(payments?[{label:'Pembayaran',width:'155px'}]:[]),...(financial?[{label:'Tagihan',width:'130px'}]:[]),
  ]
  const stageGroups=[...pipelineColumns,{id:'returned',label:'Pengembalian',color:'#c78e55'},{id:'cancelled',label:'Dibatalkan',color:'#a1a5ae'}]
  const assigneeIds=[...new Set(rows.map(order=>assignee(order)?.id??'unassigned'))].sort((a,b)=>a==='unassigned'?1:b==='unassigned'?-1:(state.access.users.find(user=>user.id===a)?.name??'').localeCompare(state.access.users.find(user=>user.id===b)?.name??'','id-ID'))
  const groups=grouping==='stage'?stageGroups.map(stage=>({...stage,items:rows.filter(order=>registryStage(order).id===stage.id)})):grouping==='assignee'?assigneeIds.map(id=>({id,label:state.access.users.find(user=>user.id===id)?.name??'Belum ditugaskan',color:'#d2728c',items:rows.filter(order=>(assignee(order)?.id??'unassigned')===id)})):[{id:'all',label:'Semua pesanan',color:'#e60023',items:rows}]
  function renderRow(order:Order){
    const person=assignee(order),stage=registryStage(order),note=attention(order)
    const names=order.serviceIds.map(id=>services.find(service=>service.id===id)?.name??id).join(', ')
    const date=order.pickupAt&&Number.isFinite(Date.parse(order.pickupAt))?new Date(order.pickupAt).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'}):order.pickupSlot.split(',').slice(0,2).join(',')
    const time=order.pickupSlot.match(/\d{1,2}[.:]\d{2}\s*[–-]\s*\d{1,2}[.:]\d{2}/)?.[0]
    return <tr key={order.id} data-selected={selected===order.id} data-order-state={stage.id} onClick={()=>onSelect(order.id)}>
      <td><TableCell detail={<TableDetail title="Tindak lanjut pesanan" label={order.code} notes={[note,order.rejectedPrice&&'Harga ditolak pelanggan.']}/>}><button type="button" className="ws-list-task ws-orders-identity" aria-label={`Buka ${order.code}`} onClick={event=>{event.stopPropagation();onSelect(order.id)}}><span className={`ws-check-outline ${isCompleted(order)?'is-done':''}`}>{isCompleted(order)?<Check size={11}/>:order.cancelled?<Minus size={11}/>:null}</span><span className="ws-list-task-text"><strong>{order.code}</strong><small>{order.customerName??'Pelanggan'}</small>{branchId==='all'&&<small>{branches.find(branch=>branch.id===order.branchId)?.name.replace('LaundryMoe ','')??order.branchId}</small>}</span></button></TableCell></td>
      <td><span className="ws-orders-service" title={names}>{names}</span></td>
      <td><span className="ws-list-assignee"><StaffAvatar name={person?.name}/><span title={person?.name}>{person?.name??(order.cancelled||isCompleted(order)?'—':'Belum ditugaskan')}</span></span></td>
      <td><span className="ws-list-cell-stack" title={order.pickupSlot}><span>{date||'Belum dijadwalkan'}</span>{time&&<small className="ws-orders-subtle">{time} WIB</small>}</span></td>
      <td><TableStatus tone={stage.id==='pickup'||stage.id==='returned'?'amber':stage.id==='intake'||stage.id==='delivery'?'blue':stage.id==='care'?'rose':stage.id==='ready'?'violet':stage.id==='done'?'green':'neutral'}>{stage.label}</TableStatus></td>
      <td><span>{custodyLabel(order)}</span></td>
      {payments&&<td>{can('payments.read',order.branchId)?order.pricing==='finalized'||order.payment!=='unpaid'?<TableStatus tone={order.payment==='paid'?'green':order.payment==='pending'?'blue':'amber'}>{order.payment==='paid'?'Lunas':order.payment==='pending'?'Pending':'Belum lunas'}</TableStatus>:<TableStatus>Belum ditagihkan</TableStatus>:<span className="ws-orders-subtle">—</span>}</td>}
      {financial&&<td>{can('invoices.read',order.branchId)?<span className="ws-list-cell-stack"><span className="ws-orders-amount">{estimateIncomplete(order)?'Belum ditimbang':rupiah(orderTotal(order))}</span>{!estimateIncomplete(order)&&<small className="ws-orders-subtle">{order.pricing==='finalized'?'Final':'Estimasi'}</small>}</span>:<span className="ws-orders-subtle">—</span>}</td>}
    </tr>
  }
  return <section className="ws-workspace ws-orders-workspace" style={{'--orders-table-width':`${columns.reduce((sum,column)=>sum+parseInt(column.width),0)}px`} as CSSProperties}>
    <WorkspacePageHeader title="Semua pesanan" subtitle={`${scope.length} pesanan tercatat, ${counts.active} masih aktif${branchId==='all'?'. Mencakup seluruh cabang dalam akses Anda.':''}`} icon={ShoppingBag}/>
    <div className="ws-project-viewbar ws-orders-viewbar"><div className="ws-orders-tabs" role="group" aria-label="Tampilan semua pesanan">{views.map(item=><button type="button" key={item.id} aria-label={item.label} aria-pressed={view===item.id} onClick={()=>setView(item.id)}>{item.label}<span aria-hidden="true">{counts[item.id]}</span></button>)}</div>
      <button ref={groupAnchor} type="button" className="ws-orders-group-button" aria-label="Kelompokkan pesanan" aria-haspopup="menu" aria-expanded={groupOpen} data-active={grouping!=='none'} onClick={()=>setGroupOpen(!groupOpen)}><Rows3 size={14}/><span>{grouping==='none'?'Kelompokkan':groupOptions.find(option=>option.id===grouping)?.label}</span><ChevronDown size={12}/></button>
    </div>
    <WorkspacePopover open={groupOpen} onClose={()=>setGroupOpen(false)} anchor={groupAnchor} title="Kelompokkan pesanan" role="menu" width={260}><div className="ws-popover-caption">Kelompokkan berdasarkan</div><div className="ws-sort-options">{groupOptions.map(({id,label,icon:Icon})=><button type="button" role="menuitemradio" aria-checked={grouping===id} className="ws-sort-option" key={id} onClick={()=>{setGrouping(id);setGroupOpen(false)}}><Icon size={15}/><span>{label}</span>{grouping===id&&<Check size={14} className="ws-sort-check"/>}</button>)}</div></WorkspacePopover>
    <WorkFilters value={filters} onChange={setFilters} onReset={resetFilters} statuses={[...pipelineColumns.map(column=>({id:column.id,label:column.label})),{id:'returned',label:'Pengembalian'},{id:'cancelled',label:'Dibatalkan'}]} count={rows.length} branchId={branchId} sort={{value:sort,direction,onChange:setSort,onDirectionChange:setDirection,hint:grouping==='none'?'Berlaku untuk seluruh hasil.':grouping==='assignee'?'Berlaku di setiap kelompok penanggung jawab.':'Berlaku di setiap kelompok status.'}}/>
    {rows.length?<GroupedWorkList key={grouping} label="Daftar semua pesanan" columns={columns} groups={groups} renderRow={renderRow} grouped={grouping!=='none'}/>:<div className="ws-orders-empty"><Search size={26}/><h2>{scope.length?'Tidak ada pesanan yang cocok':'Belum ada pesanan di cabang ini'}</h2><p>{scope.length?'Coba kata pencarian lain atau sesuaikan tampilan dan filter.':'Pesanan akan tampil di sini sesuai akses cabang Anda.'}</p>{scope.length>0&&<button type="button" className="ws-filter-button" onClick={resetFilters}>Reset tampilan & filter</button>}</div>}
    <footer className="ws-orders-footer" aria-live="polite"><span>{rows.length} dari {scope.length} pesanan</span><span>{grouping==='none'?'Daftar pesanan':`Dikelompokkan: ${groupOptions.find(option=>option.id===grouping)?.label.toLocaleLowerCase('id-ID')}`}</span></footer>
  </section>
}
