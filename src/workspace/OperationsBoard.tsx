import { useState } from 'react'
import { AlertCircle, Check, Package, UserRound } from 'lucide-react'
import { type Order, services } from '../data'
import { can, type Role, usePrototype } from '../prototype'
import { custodyLabel } from '../operations'
import { canScheduleDelivery } from '../paymentPolicy'
import { Badge, Card, Empty, ModalPresence } from './kit'
import { eligibleOwners, readableOrders } from './accessPolicy'
import WorkFilters, { matchWorkFilters, useWorkFilters } from './WorkFilters'
import WorkspacePageHeader from './WorkspacePageHeader'
import { OrderCardFooter, orderSchedule, StaffAvatar } from './TaskMetadata'
import TableDetail, { TableCell } from './TableDetail'
import { compareWorkOrders, GroupedWorkList, WorkBoard, WorkBoardLane, WorkDragCard, WorkViewTabs, type WorkSort, type WorkSortDirection } from './WorkSurface'
import { orderMoves } from './boardMoves'
import { IntakeDialog } from './IntakeWorkspace'
import { DeliveryScheduleDialog } from './DeliveryScheduling'
import type { Run } from './Workspace'

export const pipelineColumns = [
  { id: 'waiting', label: 'Menunggu jemput', color: '#aaa69f' },
  { id: 'pickup', label: 'Penjemputan', color: '#bd8832' },
  { id: 'intake', label: 'Terima & inspeksi', color: '#528cb3' },
  { id: 'care', label: 'Perawatan', color: '#e60023' },
  { id: 'ready', label: 'Siap diserahkan', color: '#9b7bc4' },
  { id: 'delivery', label: 'Pengantaran', color: '#47958b' },
  { id: 'done', label: 'Selesai', color: '#4a9874' },
] as const
export function pipelineOf(order: Order) {
  if (order.stage >= 9) return 'done'
  if (order.stage >= 7) return 'delivery'
  if (order.stage >= 6) return 'ready'
  if (order.stage >= 5) return 'care'
  if (order.stage >= 2) return 'intake'
  if (order.stage === 1) return 'pickup'
  return 'waiting'
}
export function orderAttention(order: Order) {
  if (order.bagDiscrepancy?.status === 'open') return order.stage===2?'Selisih jemput dicatat. Tunggu penyerahan driver.':'Ada selisih kantong yang perlu diputuskan.'
  if (order.pickupFailure) return 'Jemput gagal. Jadwalkan ulang penjemputan.'
  if (order.delivery?.status === 'failed' && order.custody?.holder === 'courier') return 'Antar gagal. Terima kembali paket di cabang.'
  if (order.delivery?.status === 'failed') return 'Antar gagal. Tinjau kendala dan tentukan tindak lanjut.'
  if (order.jobs?.some(job => job.status === 'qc' && job.qc?.passed === false && job.reworks >= 1)) return 'QC gagal berulang. Minta persetujuan perbaikan.'
  if (order.stage === 6 && canScheduleDelivery(order)) return 'Pesanan sudah lunas dan siap. Jadwalkan pengantaran.'
  if (order.stage === 7 && order.custody?.holder === 'branch') return 'Serahkan paket ke kurir sebelum berangkat'
  if (order.stage === 6 && order.payment !== 'paid') return 'Pesanan sudah siap, menunggu pelunasan.'
  return ''
}

export default function OperationsBoard({ branchId, onSelect, selected, run }: { branchId: string; role: Role; onSelect: (id: string) => void; selected?:string|null; run:Run }) {
  const state = usePrototype(s => s)
  const [view, setView] = useState<'board' | 'list'>('board')
  const [sort, setSort] = useState<WorkSort>('default')
  const [direction, setDirection] = useState<WorkSortDirection>('asc')
  const {filters,setFilters,reset}=useWorkFilters()
  const [showDone, setShowDone] = useState(false)
  const [pending, setPending] = useState<{id:string;target:'care'|'delivery'}>()
  const scope = readableOrders(state,branchId).filter(order=>!order.cancelled&&!order.rejectedPrice)
  const pendingOrder = scope.find(order => order.id === pending?.id && orderMoves(order, permission => can(permission,order.branchId)).some(target => target === pending.target))
  const includeDone = showDone || filters.status === 'done'
  const orders = scope.filter(order=>(includeDone||order.stage<9)&&matchWorkFilters(order,filters,pipelineOf(order),!!orderAttention(order)||!eligibleOwners(state,order).length)).sort(compareWorkOrders(sort,direction,owner))
  const financial = orders.some(order => can('payments.read', order.branchId))
  const serviceName = (order:Order) => order.serviceIds.map(id=>services.find(service=>service.id===id)?.name??id).join(' + ')
  function owner(order:Order) {
    const id = order.stage === 5 ? order.jobs?.find(job=>job.status!=='packed'&&job.assignedTo)?.assignedTo : [0,1,7,8].includes(order.stage) ? order.assignedCourier : undefined
    return state.access.users.find(user=>user.id===id)?.name
  }
  const payment = (order:Order) => can('payments.read',order.branchId)&&order.pricing==='finalized'
    ? <Badge tone={order.payment==='paid'?'green':'amber'}>{order.payment==='paid'?'Lunas':order.payment==='pending'?'Pending':'Belum lunas'}</Badge> : null
  function task(order: Order) {
    const jobsDone = order.jobs?.filter(job => job.status === 'packed').length ?? 0
    const owners=eligibleOwners(state,order)
    const attention = orderAttention(order)
    const moves = orderMoves(order, permission => can(permission,order.branchId)).map(target => ({
      id: target, label: pipelineColumns.find(column => column.id === target)!.label,
      run: () => target === 'done' ? onSelect(order.id) : setPending({id:order.id,target}),
    }))
    return <WorkDragCard key={order.id} id={order.id} label={order.code} moves={moves}><button type="button" className="ws-task ws-order-task" data-selected={selected===order.id} onClick={() => onSelect(order.id)} aria-label={`Buka ${order.code}`}>
      <span className="ws-card-reference"><span className="ws-task-code">{order.code}</span>{attention&&<span className="ws-card-attention-tag">Perlu tindakan</span>}</span>
      <span className={`ws-task-heading ${order.stage===9?'is-done':''}`}><span className={`ws-check-outline ${order.stage===9?'is-done':''}`}>{order.stage===9&&<Check size={11}/>}</span><span className="ws-task-title">{serviceName(order)}</span></span>
      <span className="ws-card-customer-line"><UserRound size={13}/>{order.customerName??'Pelanggan'}</span>
      {(can('payments.read',order.branchId)&&order.pricing==='finalized'||order.stage===5)&&<span className="ws-card-tags">{payment(order)}{order.stage===5&&<span className="ws-card-progress-label">{jobsDone}/{order.jobs?.length??0} layanan dikemas</span>}</span>}
      {order.stage===5&&<span className="ws-card-progress"><span style={{scale:`${jobsDone/(order.jobs?.length||1)} 1`}}/></span>}
      <OrderCardFooter order={order} owner={owner(order)}/>
      {(attention||!owners.length&&order.stage<9)&&<span className="ws-work-alert"><AlertCircle size={13}/>{attention||'Belum ada staf berizin untuk langkah berikutnya'}</span>}
    </button></WorkDragCard>
  }
  function listRow(order:Order) {
    const assignee = owner(order)
    const {date,schedule} = orderSchedule(order)
    const attention = orderAttention(order)
    return <tr key={order.id} data-selected={selected===order.id}>
      <td><TableCell detail={<TableDetail title="Tindak lanjut pesanan" label={order.code} notes={[attention]}/>}><button type="button" className="ws-list-task" aria-label={`Buka ${order.code}`} onClick={()=>onSelect(order.id)}><span className={`ws-check-outline ${order.stage===9?'is-done':''}`}>{order.stage===9&&<Check size={11}/>}</span><span className="ws-list-task-text"><strong>{serviceName(order)}</strong><small>{order.code}</small></span></button></TableCell></td>
      <td>{order.customerName??'Pelanggan'}</td>
      <td><span className="ws-list-assignee"><StaffAvatar name={assignee}/><span>{assignee??'Belum ditugaskan'}</span></span></td>
      <td><span title={schedule}>{date??'—'}</span></td>
      <td><span>{custodyLabel(order)}</span></td>
      {financial&&<td>{payment(order)??<span className="text-ink/35">—</span>}</td>}
    </tr>
  }
  return <section className="ws-workspace ws-journey-workspace">
    <WorkspacePageHeader title="Perjalanan pesanan" subtitle={`${scope.filter(o=>o.stage<9).length} pesanan aktif, dari penjemputan sampai serah terima`} icon={Package}/>
    <WorkViewTabs view={view} onChange={setView} label="Tampilan perjalanan pesanan" grouping="Dikelompokkan menurut tahap"/>
    <WorkFilters value={filters} onChange={setFilters} onReset={reset} statuses={pipelineColumns.map(c=>({id:c.id,label:c.label}))} count={orders.length} branchId={branchId} completion={{checked:showDone,onChange:setShowDone}} sort={{value:sort,onChange:setSort,direction,onDirectionChange:setDirection}}/>
    {!orders.length ? <Card><Empty title="Tidak ada pesanan pada tampilan ini" detail="Periksa cabang, pencarian, atau filter perhatian." /></Card>
      : view === 'list' ? <GroupedWorkList label="Daftar perjalanan pesanan" columns={[
        {label:'Pesanan / layanan',width:'29%'},{label:'Pelanggan',width:'14%'},{label:'Penanggung jawab',width:'16%'},{label:'Jadwal aktif',width:'12%'},{label:'Posisi barang',width:financial?'19%':'29%'},...(financial?[{label:'Pembayaran',width:'10%'}]:[]),
      ]} groups={pipelineColumns.map(column=>({...column,items:orders.filter(order=>pipelineOf(order)===column.id)}))} renderRow={listRow}/>
        : <WorkBoard label="Papan perjalanan pesanan, geser untuk melihat semua tahap">{pipelineColumns.map(column => <WorkBoardLane key={column.id} id={column.id} visible={includeDone || column.id !== 'done'} title={column.label} color={column.color} count={orders.filter(order=>pipelineOf(order)===column.id).length} empty="Belum ada pesanan pada tahap ini">{orders.filter(order=>pipelineOf(order)===column.id).map(task)}</WorkBoardLane>)}</WorkBoard>}
    <ModalPresence>{pendingOrder && (pending?.target === 'care'
      ? <IntakeDialog key={pendingOrder.id} order={pendingOrder} run={run} onClose={()=>setPending(undefined)}/>
      : <DeliveryScheduleDialog key={pendingOrder.id} order={pendingOrder} run={run} onClose={()=>setPending(undefined)}/>)}</ModalPresence>
  </section>
}
