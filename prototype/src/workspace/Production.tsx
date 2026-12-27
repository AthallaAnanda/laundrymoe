import { useState } from 'react'
import { AlertCircle, Bike, Check, ClipboardCheck, MapPin, Navigation, Package, Phone, Play, UserRound } from 'lucide-react'
import { displayText } from '../displayText'
import { branches, customerAddresses } from '../store'
import { services, type Address, type Order } from '../data'
import {
  activeStaff, can, canForUser, completeCourierDelivery, completeCourierPickup, correctProductionJob, departBatch, failCourierVisit, reassignProductionJob, useAccessContext,
   moveProductionJob, startCourierVisit, usePrototype,
} from '../prototype'
import { custodyLabel, getOrderContainers, productionCorrection, productionLabels } from '../operations'
import { courierVisits, visitAddress } from '../workflow'
import { customerTrackingNote } from '../trackingSections'
import CourierLocationSharing from '../components/CourierLocationSharing'
import OrderTicket from './OrderTicket'
import { Action, Badge, Card, Empty, Field, inputClass, Modal, ModalPresence, Section } from './kit'
import type { Run } from './Workspace'
import './production-driver.css'
import { inScope, userName } from './accessPolicy'
import WorkFilters, { matchWorkFilters, useWorkFilters } from './WorkFilters'
import WorkspacePageHeader from './WorkspacePageHeader'
import TableDetail, { TableCell, TableStatus } from './TableDetail'
import { StaffAvatar } from './TaskMetadata'
import { compareWorkOrders, compareWorkValues, GroupedWorkList, WorkBoard, WorkBoardLane, WorkDragCard, WorkViewTabs, type WorkSort, type WorkSortDirection } from './WorkSurface'
import { pendingReworkApproval, productionMoves } from './boardMoves'
import EvidenceField from './EvidenceField'
import { routeProgress } from '../routeHandover'
import RouteBranchHandover from './RouteBranchHandover'

type Job = NonNullable<Order['jobs']>[number]
type Task = { order: Order; job: Job }
type VisitRecord = { id: string; order: Order; kind: 'pickup' | 'delivery'; failed: boolean; at?: string; note?: string }
const jobStatuses: Job['status'][] = ['queued', 'working', 'qc', 'rework', 'packed']
const boardLabels = { ...productionLabels, queued: 'Antrean', qc: 'QC', rework: 'Perlu diperbaiki', packed: 'Lulus QC & kemas' }
const statusColors: Record<Job['status'], string> = { queued: '#aaa69f', working: '#e60023', qc: '#9b7bc4', rework: '#d8952c', packed: '#4a9874' }
const statusTones = { queued: 'neutral', working: 'red', qc: 'blue', rework: 'amber', packed: 'green' } as const
const validCount = (value: number) => Number.isInteger(value) && value >= 1 && value <= 50

function actualLine(order: Order, serviceId: string) {
  const service = services.find(item => item.id === serviceId)
  const lines = (order.final ?? []).filter(line => line.unit)
  return lines.find(line => line.label === service?.name || line.label.startsWith(`${service?.name} (`))
    ?? lines[order.serviceIds.indexOf(serviceId)]
}

function quantityLabel(order: Order, serviceId: string) {
  const line = actualLine(order, serviceId)
  return line ? `${line.qty.toLocaleString('id-ID')} ${line.unit} aktual` : 'Kuantitas aktual belum tercatat'
}

export function OperatorPanel({ branchId, run }: { branchId: string; run: Run }) {
  const state = usePrototype(s => s)
  useAccessContext()
  const orders = state.orders.filter(order => inScope(branchId,order.branchId) && can('orders.read',order.branchId) && !order.cancelled && !order.rejectedPrice)
  const staff=activeStaff()
  const [view, setView] = useState<'board' | 'list'>('board')
  const [sort, setSort] = useState<WorkSort>('default')
  const [direction, setDirection] = useState<WorkSortDirection>('asc')
  const [showPacked, setShowPacked] = useState(false)
  const {filters,setFilters,reset}=useWorkFilters()
  const [selectedJob, setSelectedJob] = useState<{ orderId: string; serviceId: string; target?: Job['status'] } | null>(null)
  const [correction, setCorrection] = useState<{ order: Order; job: Job; to: 'queued' | 'working' } | null>(null)
  const [correctionReason, setCorrectionReason] = useState('')
  const [qcResult, setQcResult] = useState<'pass' | 'fail'>('pass')
  const [reworkReason, setReworkReason] = useState('')
  const [packageCount, setPackageCount] = useState(1)
  const [storageLocation, setStorageLocation] = useState('')
  const [assignTo,setAssignTo]=useState('')
  // Do not filter out stage 6+ orders: their packed service cards are part of this board.
  const tasks: Task[] = orders.filter(order => order.stage >= 5 && order.pricing === 'finalized')
    .flatMap(order => (order.jobs ?? []).filter(job=>can(job.status==='qc'?'qc.read':job.status==='packed'?'packing.read':'production.read',order.branchId)).map(job => ({ order, job })))
  const query=filters.query
  const includePacked = showPacked || filters.status === 'packed'
  const visibleTasks=tasks.filter(({order,job})=>(includePacked||job.status!=='packed')&&matchWorkFilters(order,filters,job.status,job.status==='rework'||job.qc?.passed===false||!!job.assignedTo&&!canForUser(job.assignedTo,job.status==='qc'?'qc.inspect':'production.start',order.branchId??''),job.assignedTo)&&(!filters.service||job.serviceId===filters.service)).sort((a,b)=>sort==='assignee'?compareWorkValues(state.access.users.find(user=>user.id===a.job.assignedTo)?.name,state.access.users.find(user=>user.id===b.job.assignedTo)?.name,direction):compareWorkOrders(sort,direction)(a.order,b.order))
  const selectedOrder = tasks.find(task=>task.order.id===selectedJob?.orderId&&task.job.serviceId===selectedJob?.serviceId)?.order
  const job = selectedOrder?.jobs?.find(item => item.serviceId === selectedJob?.serviceId)
  const pendingApproval = pendingReworkApproval
  const finalJob = !!selectedOrder && !!job && selectedOrder.jobs!.every(item => item.serviceId === job.serviceId || item.status === 'packed')
  const maxPackages = selectedOrder?.returnMethod === 'delivery' ? 12 - selectedOrder.serviceIds.filter(id => id === 'bed').length : 50
  const assignee = (item: Job) => userName(state,item.assignedTo)


  function openJob(order: Order, item: Job, target?: Job['status']) {
    setSelectedJob({ orderId: order.id, serviceId: item.serviceId, target })
    setQcResult(target === 'rework' ? 'fail' : 'pass')
    setReworkReason('')
    setPackageCount(order.packageCount ?? getOrderContainers(order, 'bag').length)
    setStorageLocation(order.storageLocation ?? '')
    setAssignTo(item.assignedTo??'')
  }

  function nextAction(order: Order, item: Job) {
    if (item.status === 'queued' || item.status === 'rework') {
      run(() => moveProductionJob(order.id, item.serviceId, 'working'))
    } else if (item.status === 'working') {
      run(() => moveProductionJob(order.id, item.serviceId, 'qc'))
    } else openJob(order, item)
  }
  const actionAllowed=(order:Order,item:Job)=>can(item.status==='queued'||item.status==='rework'?'production.start':item.status==='working'?'production.complete':item.status==='qc'?'qc.read':'packing.read',order.branchId)

  const nextLabel = (order:Order,item: Job) => pendingApproval(item) ? 'Lihat QC (menunggu persetujuan)'
    : item.status==='qc'?can('packing.confirm',order.branchId)?can('qc.inspect',order.branchId)?'Periksa & kemas':'Kemas layanan':can('qc.inspect',order.branchId)?'Periksa QC':'Lihat QC'
    : ({ queued: 'Mulai kerjakan', working: 'Kirim ke QC', qc: 'Periksa QC', rework: 'Kerjakan ulang', packed: 'Lihat hasil' })[item.status]

  const serviceName = (item:Job) => services.find(service=>service.id===item.serviceId)?.name??item.serviceId
  function taskWarning(order:Order,item:Job) {
    if (item.assignedTo&&item.status!=='packed'&&!canForUser(item.assignedTo,item.status==='qc'?item.qc?.passed?'packing.confirm':'qc.inspect':item.status==='working'?'production.complete':'production.start',order.branchId??'')) return 'Penanggung jawab perlu dialihkan ke staf berizin.'
    if (pendingApproval(item)) return 'Perbaikan berulang menunggu persetujuan Admin.'
    if (item.status==='rework') return `Perbaikan ke-${item.reworks}. Periksa kembali hasil sebelum dikemas.`
    return ''
  }
  function taskActions(order:Order,item:Job) {
    return <div className="pd-task-actions" data-board-control>{actionAllowed(order,item)?<Action secondary={item.status === 'packed' || pendingApproval(item)} disabled={!staff} onClick={() => nextAction(order, item)}>{nextLabel(order,item)}</Action>:<Action secondary onClick={()=>openJob(order,item)}>Lihat pekerjaan</Action>}
      {item.status === 'packed' && can('labels.read',order.branchId) && <OrderTicket order={order} run={run} compact />}</div>
  }
  function taskCard({ order, job: item }: Task) {
    const warning = taskWarning(order,item)
    const id = `${order.id}:${item.serviceId}`
    const editable = staff && order.stage === 5 && order.invoice && order.custody?.holder === 'branch' && order.bagDiscrepancy?.status !== 'open'
    const moves = editable
      ? productionMoves(item, permission => can(permission, order.branchId)).map(target => ({
        id: target, label: boardLabels[target],
        run: () => item.status === 'qc' ? openJob(order, item, target) : nextAction(order, item),
      })) : []
    const backward = productionCorrection(item)
    if (editable && backward && can('production.read', order.branchId) && can(backward.permission, order.branchId)) {
      moves.push({ id: backward.to, label: `${boardLabels[backward.to]} (koreksi)`, run: () => {
        setCorrectionReason('')
        setCorrection({order, job:item, to:backward.to})
      } })
    }
    return <WorkDragCard key={id} id={id} label={`${order.code}, ${serviceName(item)}`} moves={moves}><article className="ws-task pd-production-task" onClick={event=>{
      if(event.target instanceof Element && !event.target.closest('button, [data-board-control]')) openJob(order,item)
    }}>
      <div className="ws-card-reference"><span className="ws-task-code">{order.code}</span>{item.reworks>0&&<span className="ws-card-attention-tag">Perbaikan {item.reworks}</span>}</div>
      <button type="button" className={`ws-task-heading ws-task-open ${item.status==='packed'?'is-done':''}`} onClick={()=>openJob(order,item)} aria-label={`Buka pekerjaan ${order.code}, ${serviceName(item)}`}><span className={`ws-check-outline ${item.status==='packed'?'is-done':''}`}>{item.status==='packed'&&<Check size={11}/>}</span><span className="ws-task-title">{serviceName(item)}</span></button>
      <div className="ws-card-customer-line"><UserRound size={13}/>{order.customerName??'Pelanggan'}</div>
      <div className="ws-card-tags"><span className="ws-card-quantity">{quantityLabel(order,item.serviceId)}</span>{item.qc&&can('qc.read',order.branchId)&&<Badge tone={item.qc.passed?'green':'amber'}>{item.qc.passed?'QC lulus':'QC gagal'}</Badge>}</div>
      <div className="ws-card-footer"><StaffAvatar name={state.access.users.find(u=>u.id===item.assignedTo)?.name}/><span className="ws-card-owner">{assignee(item)}</span></div>
      {item.qc?.note&&can('qc.read',order.branchId)&&<p className="ws-task-meta">{item.qc.note}</p>}
      {warning&&<p className="ws-work-alert"><AlertCircle size={13}/>{warning}</p>}
      {item.status === 'packed' && <p className="ws-task-meta"><Package size={13} aria-hidden="true" />{order.stage < 6 ? 'Menunggu layanan lain selesai' : `${order.packageCount ?? getOrderContainers(order, 'package').length} paket${order.storageLocation ? ` di ${order.storageLocation}` : ''}`}</p>}
      {taskActions(order,item)}
      {!staff && <p className="pd-warning">Pilih akun operator aktif untuk melanjutkan.</p>}
    </article></WorkDragCard>
  }
  function taskRow({order,job:item}:Task) {
    const warning = taskWarning(order,item)
    const ownerName = state.access.users.find(user=>user.id===item.assignedTo)?.name
    return <tr key={`${order.id}:${item.serviceId}`}>
      <td><button type="button" className="ws-list-task" aria-label={`Buka pekerjaan ${order.code}, ${serviceName(item)}`} onClick={()=>openJob(order,item)}><span className={`ws-check-outline ${item.status==='packed'?'is-done':''}`}>{item.status==='packed'&&<Check size={11}/>}</span><span className="ws-list-task-text"><strong>{serviceName(item)}</strong><small>{order.code}</small></span></button></td>
      <td>{order.customerName??'Pelanggan'}</td>
      <td><span className="ws-list-assignee"><StaffAvatar name={ownerName}/><span>{assignee(item)}</span></span></td>
      <td>{quantityLabel(order,item.serviceId)}</td>
      <td><TableCell detail={<TableDetail title="Catatan produksi & QC" label={`${order.code}, ${serviceName(item)}`} tone={warning||item.qc?.passed===false?'warning':'neutral'} notes={[warning,can('qc.read',order.branchId)&&item.qc?.note]}/>}>
        {item.qc&&can('qc.read',order.branchId)?<TableStatus tone={item.qc.passed?'green':'amber'}>{item.qc.passed?'QC lulus':'QC gagal'}</TableStatus>:<span>{item.status==='qc'?'Menunggu pemeriksaan':'—'}</span>}
      </TableCell></td>
      <td>{taskActions(order,item)}</td>
    </tr>
  }

  const qcReady = qcResult === 'fail' ? !!reworkReason.trim()
    : !finalJob || validCount(packageCount) && packageCount <= maxPackages && !!storageLocation.trim()

  function saveQuality() {
    if(!selectedOrder||!job)return
    run(()=>{
      const pack=qcResult==='pass'&&can('packing.confirm',selectedOrder.branchId)
      const rework=qcResult==='fail'&&job.reworks<1&&can('qc.rework',selectedOrder.branchId)
      moveProductionJob(selectedOrder.id,job.serviceId,pack?'packed':rework?'rework':'qc',qcResult==='pass'
        ? {...(can('qc.inspect',selectedOrder.branchId)?{qcPassed:true}:{}),...(pack&&finalJob?{packageCount,storageLocation:storageLocation.trim()}:{})}
        : {...(can('qc.inspect',selectedOrder.branchId)?{qcPassed:false}:{}),reason:reworkReason.trim()})
      if(pack&&selectedJob?.target==='packed')setShowPacked(true)
      setSelectedJob(null);setReworkReason('')
    })
  }
  function jobFooter() {
    if(!selectedOrder||!job)return null
    const close=<Action secondary onClick={()=>setSelectedJob(null)}>{job.status==='packed'?'Tutup hasil':'Batal'}</Action>
    if(job.status==='packed')return close
    if(pendingApproval(job))return <>{close}{can('qc.approve_rework',selectedOrder.branchId)&&can('qc.rework',selectedOrder.branchId)&&<Action disabled={!reworkReason.trim()} onClick={()=>run(()=>{moveProductionJob(selectedOrder.id,job.serviceId,'rework',{reason:reworkReason.trim()});setSelectedJob(null)})}>Setujui perbaikan berulang</Action>}</>
    if(job.status==='qc')return <>{close}{(can('qc.inspect',selectedOrder.branchId)||can('packing.confirm',selectedOrder.branchId)&&job.qc?.passed||qcResult==='fail'&&job.qc?.passed===false&&can('qc.rework',selectedOrder.branchId))&&<Action disabled={qcResult==='fail'?!reworkReason.trim():can('packing.confirm',selectedOrder.branchId)?!qcReady:false} onClick={saveQuality}>{qcResult==='pass'?can('packing.confirm',selectedOrder.branchId)?can('qc.inspect',selectedOrder.branchId)?'Lulus QC & kemas':'Kemas layanan':'Simpan QC lulus':job.reworks>=1?'Catat QC gagal & minta persetujuan':'Catat QC gagal / perbaikan'}</Action>}</>
    return <>{close}{actionAllowed(selectedOrder,job)&&<Action disabled={!staff} onClick={()=>nextAction(selectedOrder,job)}>{nextLabel(selectedOrder,job)}</Action>}</>
  }

  return <div className="pd-production ws-workspace ws-production-workspace">
    <WorkspacePageHeader title="Produksi & QC" subtitle={`${tasks.filter(t=>t.job.status!=='packed').length} layanan aktif, ${tasks.filter(t=>t.job.status==='packed').length} sudah dikemas`} icon={ClipboardCheck}/>
        <WorkViewTabs view={view} onChange={setView} label="Tampilan produksi" grouping="Dikelompokkan menurut status layanan"/>
        <WorkFilters value={filters} onChange={setFilters} onReset={reset} statuses={jobStatuses.map(id=>({id,label:boardLabels[id]}))} count={visibleTasks.length} branchId={branchId} production completion={{checked:showPacked,onChange:setShowPacked,label:'Layanan dikemas'}} sort={{value:sort,onChange:setSort,direction,onDirectionChange:setDirection}}/>
        {!visibleTasks.length ? <Card><Empty title="Tidak ada layanan pada tampilan ini" detail="Periksa izin, cabang, atau filter pekerjaan." />{query && <Action secondary onClick={reset}>Reset filter</Action>}</Card>
          : view === 'board' ? <WorkBoard label="Papan produksi, geser untuk melihat semua status">
            {jobStatuses.map(status => {
              const laneTasks=visibleTasks.filter(task=>task.job.status===status)
              const hidden=status==='packed'&&!includePacked
              return <WorkBoardLane key={status} id={status} title={boardLabels[status]} color={statusColors[status]} count={hidden?undefined:laneTasks.length}
                empty={hidden?'Seret kartu dari QC ke sini untuk mengemas. Layanan yang sudah dikemas bisa ditampilkan lewat filter.':'Belum ada layanan pada tahap ini'}>
                {laneTasks.map(taskCard)}
              </WorkBoardLane>
            })}
          </WorkBoard> : <GroupedWorkList label="Daftar layanan produksi" columns={[
            {label:'Layanan / pesanan',width:'26%'},{label:'Pelanggan',width:'13%'},{label:'Penanggung jawab',width:'15%'},{label:'Kuantitas aktual',width:'12%'},{label:'Hasil QC / catatan',width:'16%'},{label:'Langkah berikutnya',width:'18%'},
          ]} groups={jobStatuses.map(status=>({id:status,label:boardLabels[status],color:statusColors[status],items:visibleTasks.filter(task=>task.job.status===status)}))} renderRow={taskRow}/>}

    <ModalPresence>{correction && <Modal title="Koreksi status" onClose={()=>setCorrection(null)} footer={<>
      <Action secondary onClick={()=>setCorrection(null)}>Batal</Action>
      <Action disabled={!correctionReason.trim()} onClick={()=>run(()=>{
        correctProductionJob(correction.order.id, correction.job, correctionReason)
        setCorrection(null)
      },'Koreksi status tersimpan di riwayat aktivitas.')}>Simpan koreksi</Action>
    </>}>
      <div className="space-y-4">
        <p><strong>{serviceName(correction.job)}</strong> · {correction.order.code}</p>
        <p>Ubah status dari <strong>{boardLabels[correction.job.status]}</strong> ke <strong>{boardLabels[correction.to]}</strong>.</p>
        <Field label="Alasan koreksi" hint="Wajib diisi. Alasan dan nama Anda dicatat di riwayat aktivitas.">
          <textarea className={inputClass} required maxLength={300} rows={3} value={correctionReason} onChange={event=>setCorrectionReason(event.target.value)}/>
        </Field>
      </div>
    </Modal>}</ModalPresence>

    <ModalPresence>{selectedOrder && job && <Modal title={`${job.status === 'packed' ? 'Hasil produksi' : 'QC & pengemasan'} · ${selectedOrder.code}`} onClose={() => setSelectedJob(null)} footer={jobFooter()}>
      <div className="space-y-5"><div><h3 className="ws-job-title">{services.find(service => service.id === job.serviceId)?.name ?? job.serviceId}</h3><p className="ws-job-context">Perawatan layanan · {selectedOrder.code}</p></div>
        <dl className="ws-job-properties"><dt>Status layanan</dt><dd><Badge tone={statusTones[job.status]}>{boardLabels[job.status]}</Badge></dd><dt>Pelanggan</dt><dd>{selectedOrder.customerName}</dd><dt>Kuantitas aktual</dt><dd>{quantityLabel(selectedOrder,job.serviceId)}</dd><dt>Penanggung jawab</dt><dd><StaffAvatar name={state.access.users.find(user=>user.id===job.assignedTo)?.name}/>{assignee(job)}</dd></dl>
        {job.qc&&can('qc.read',selectedOrder.branchId) && <div className="pd-info"><p className="font-semibold">QC {job.qc.passed ? 'lulus' : 'gagal'}</p><p>{job.qc.by} · {new Date(job.qc.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB</p>{job.qc.note && <p>{job.qc.note}</p>}</div>}
        {can('production.assign',selectedOrder.branchId)&&job.status!=='packed'&&<div className="ws-job-assignment"><Field label="Alihkan penanggung jawab"><select className={inputClass} value={assignTo} onChange={e=>setAssignTo(e.target.value)}><option value="">Pilih staf berizin</option>{state.access.users.filter(u=>canForUser(u.id,job.status==='qc'?job.qc?.passed?'packing.confirm':'qc.inspect':job.status==='working'?'production.complete':'production.start',selectedOrder.branchId??'')).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></Field><Action secondary disabled={!assignTo} onClick={()=>run(()=>reassignProductionJob(selectedOrder.id,job.serviceId,assignTo))}>Simpan penugasan</Action></div>}
        {job.status === 'packed' ? <><p className="text-sm">{selectedOrder.stage < 6 ? 'Layanan dikemas; menunggu layanan lain.' : `${selectedOrder.packageCount} paket · ${selectedOrder.storageLocation}`}</p><p className="text-xs text-ink/60">{custodyLabel(selectedOrder)}</p>{can('labels.read',selectedOrder.branchId)&&<OrderTicket order={selectedOrder} run={run} />}</>
          : pendingApproval(job) ? <><p className="pd-info">Hasil QC gagal berulang. Persetujuan perbaikan diperlukan.</p>{can('qc.approve_rework',selectedOrder.branchId)&&can('qc.rework',selectedOrder.branchId)&&<Field label="Alasan persetujuan"><textarea className={inputClass} value={reworkReason} onChange={e=>setReworkReason(e.target.value)}/></Field>}</>
          : job.status === 'qc' ? <>
            {can('qc.inspect',selectedOrder.branchId)&&<div className="pd-qc-choice" role="group" aria-label="Hasil pemeriksaan QC"><button type="button" aria-pressed={qcResult === 'pass'} onClick={() => setQcResult('pass')}><Check size={16} />Lulus QC</button><button type="button" aria-pressed={qcResult === 'fail'} onClick={() => setQcResult('fail')}>Perlu diperbaiki</button></div>}
            {qcResult === 'fail' ? <><Field label="Alasan perlu diperbaiki"><textarea className={inputClass} rows={3} value={reworkReason} onChange={event => setReworkReason(event.target.value)} placeholder="Contoh: noda masih terlihat pada kerah" /></Field>{job.reworks >= 1 && <p className="pd-warning">Perbaikan berulang memerlukan persetujuan Admin. Hubungi Admin untuk mencatat keputusan sebelum melanjutkan.</p>}</>
              : finalJob && can('packing.confirm',selectedOrder.branchId) ? <><p className="pd-info">Ini layanan terakhir. Hitung seluruh paket pesanan dan catat lokasi simpan.{selectedOrder.returnMethod === 'delivery' ? ` Batas rute antar ${maxPackages} paket.` : ''}</p><Field label="Jumlah paket akhir (seluruh pesanan)"><input className={inputClass} type="number" inputMode="numeric" min={1} max={maxPackages} step={1} value={packageCount || ''} onChange={event => setPackageCount(Number(event.target.value))} /></Field><Field label="Lokasi penyimpanan"><input className={inputClass} value={storageLocation} onChange={event => setStorageLocation(event.target.value)} placeholder="Contoh: Rak A · tingkat 2" /></Field></>
                : <p className="pd-info">Konfirmasi hasil QC dan kemas layanan ini. Pesanan siap setelah seluruh layanan dikemas.</p>}
            {!qcReady && <p className="pd-warning">{qcResult === 'fail' ? 'Isi alasan perbaikan terlebih dahulu.' : `Isi jumlah paket 1–${maxPackages} dan lokasi penyimpanan.`}</p>}
          </> : <p className="pd-info">{job.status==='working'?'Selesaikan perawatan layanan ini, lalu lanjutkan ke pemeriksaan QC.':job.status==='rework'?'Kerjakan ulang sesuai catatan pemeriksaan sebelum melanjutkan ke QC.':'Layanan menunggu giliran untuk dikerjakan.'}</p>}
      </div>
    </Modal>}</ModalPresence>
  </div>
}

function handoverImageSource(value: string) {
  const source = value.trim()
  if (/^data:image\/[a-z0-9.+-]+(?:;[a-z0-9=.+-]+)*,[\s\S]+$/i.test(source)) return source
  if (/^https?:\/\//i.test(source)) {
    try { const url = new URL(source); return ['http:', 'https:'].includes(url.protocol) ? source : undefined } catch { return undefined }
  }
  if (/^(?:\/(?![\\/])|\.\.?\/)/.test(source)) return source
  return undefined
}

function HandoverPhoto({ value }: { value: string }) {
  const [failedSource, setFailedSource] = useState<string>()
  const source = handoverImageSource(value)
  return source && source !== failedSource
    ? <img className="pd-handover-photo" src={source} alt="Foto petunjuk lokasi serah terima pelanggan" loading="lazy" onError={() => setFailedSource(source)} />
    : <p className="pd-photo-reference">{value.trim().startsWith('data:') ? 'Foto petunjuk tidak dapat dimuat. Minta referensi lokasi dari pelanggan.' : <>Referensi bukti lokasi: {value}</>}</p>
}

function VisitDetails({ order, address }: { order: Order; address: Address | undefined }) {
  const phone = address?.recipientPhone ?? address?.contact.match(/\+?\d[\d\s()-]{7,}\d/)?.[0]
  const target = address?.lat != null && address.lng != null ? `${address.lat},${address.lng}` : address?.line
  const handover = { direct: 'Serah terima langsung', deposit: 'Titip ke penerima / resepsionis', unattended: 'Letakkan di lokasi yang disepakati' }
  const delivery = order.stage >= 6
  const pickup = order.addressSnapshot ?? customerAddresses(order.customerId).find(item => item.id === order.addressId)
  const differentDestination = delivery && (order.returnAddressId && order.returnAddressId !== order.addressId
    || address && pickup && (['id', 'line', 'unit', 'floor', 'building', 'lat', 'lng'] as const).some(key => address[key] !== pickup[key])
    || !pickup && !!order.returnAddressSnapshot)
  // Order-level placement instructions/photo/mode describe pickup, not a different return destination.
  const notes = customerTrackingNote(delivery ? { ...order, note: undefined } : order, address)
  const mode = differentDestination ? 'direct' : order.handover ?? 'direct'
  return <div className="pd-visit-details">
    <p className="pd-address"><MapPin size={18} aria-hidden="true" /><span>{address?.line ? displayText(address.line) : 'Alamat belum tersedia. Hubungi cabang.'}</span></p>
    {[address?.building, address?.unit && `Unit ${address.unit}`, address?.floor && `Lantai ${address.floor}`, address?.street].filter(Boolean).length > 0 && <p className="pd-unit">{[address?.building, address?.unit && `Unit ${address.unit}`, address?.floor && `Lantai ${address.floor}`, address?.street].filter(Boolean).join(' · ')}</p>}
    <p className="pd-contact"><UserRound size={16} aria-hidden="true" />{address?.recipientName ?? order.customerName ?? 'Pelanggan'}{address?.contact ? ` · ${address.contact}` : address?.recipientPhone ? ` · ${address.recipientPhone}` : ' · Kontak belum tersedia'}</p>
    <div className="pd-info"><p className="font-semibold">{handover[mode]}</p>{notes && <p className="whitespace-pre-line">{notes}</p>}</div>
    {!differentDestination && order.handoverPhoto && <HandoverPhoto key={order.id} value={order.handoverPhoto} />}
    <div className="pd-contact-actions">{target ? <a className="pd-link-action" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`}><Navigation size={16} />Navigasi</a> : <span className="pd-link-action" aria-disabled="true">Alamat belum tersedia</span>}
      {phone ? <a className="pd-link-action" href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Phone size={16} />Hubungi</a> : <span className="pd-link-action" aria-disabled="true">Kontak belum tersedia</span>}</div>
  </div>
}

export function CourierPanel({ page, branchId, courierId, run }: { page: string; branchId: string; courierId: string; run: Run }) {
  const state = usePrototype(s => s)
  const [selected, setSelected] = useState<string | null>(null)
  const [proof, setProof] = useState('')
  const [evidenceBusy, setEvidenceBusy] = useState(false)
  const [recipient, setRecipient] = useState('')
  const [reason, setReason] = useState('')
  const [bags, setBags] = useState(1)
  const [mode, setMode] = useState<'success' | 'fail'>('success')
  const [tab, setTab] = useState<'active' | 'history'>('active')
  const [returnBatchId,setReturnBatchId]=useState<string|null>(null)
  const courier = state.access.users.find(person => person.id === courierId && person.active && canForUser(person.id,'visits.read',branchId))
  const batches = state.batches.filter(batch => batch.branchId === branchId && batch.courier === courierId && batch.locked && !batch.cancelled)
  const assigned = courierVisits(state, branchId, courierId)
  const trackingVisits = assigned.filter(order => [1, 8].includes(order.stage)).map(order => `${order.id}:${order.stage === 1 ? 'pickup' : 'delivery'}`)
  const batchFor = (id: string) => batches.find(batch => batch.orderIds.includes(id) && !batch.completedOrderIds?.includes(id))
  const activeBatches = batches.filter(batch => !['done','cancelled'].includes(routeProgress(state,batch).status))
  const returnBatches=batches.filter(batch=>routeProgress(state,batch).status==='awaiting_branch')
  const receiptHistory=batches.filter(batch=>!!batch.branchHandover)
  const historyIds = new Set(batches.flatMap(batch => batch.completedOrderIds ?? []))
  // Audit-backed entries keep a failed visit visible after the order is rebooked.
  const history: VisitRecord[] = state.audit.filter(event => event.branchId === branchId && event.actor === courier?.name
    && /^(Menerima \d+ kantong dari |Menyerahkan \d+ paket kepada |Kunjungan gagal:)/.test(event.action)).flatMap(event => {
    const item = state.orders.find(candidate => candidate.code === event.target)
    if (!item) return []
    const failed = event.action.startsWith('Kunjungan gagal:')
    const dispatches = item.handoffs?.filter(handoff => handoff.kind === 'dispatch') ?? []
    const delivery = event.action.startsWith('Menyerahkan ') || failed && (dispatches.some(handoff => handoff.at <= event.at)
      || !dispatches.length && item.delivery?.status === 'failed' && !item.pickupFailure)
    return [{ id: event.id, order: item, kind: delivery ? 'delivery' as const : 'pickup' as const, failed, at: event.at, note: event.action }]
  })
  const recordedIds = new Set(history.map(visit => visit.order.id))
  state.orders.filter(item => item.branchId === branchId && !recordedIds.has(item.id) && (historyIds.has(item.id)
    || item.assignedCourier === courierId && (item.pickupFailure || item.delivery?.status === 'failed' || item.stage === 9))).forEach(item => {
    const handoff = [...item.handoffs ?? []].reverse().find(event => ['pickup', 'delivery'].includes(event.kind) && [courierId, courier?.name].includes(event.by))
    const delivery = item.delivery?.status === 'failed' || handoff?.kind === 'delivery' || !handoff && item.stage >= 6
    history.push({ id: `legacy:${item.id}`, order: item, kind: delivery ? 'delivery' : 'pickup', failed: !!item.pickupFailure || item.delivery?.status === 'failed',
      at: handoff?.at, note: item.delivery?.status === 'failed' ? item.delivery.failReason : item.pickupFailure ?? handoff?.note })
  })
  const order = assigned.find(item => item.id === selected)
  const isDelivery = !!order && order.stage >= 6
  const address = order ? visitAddress(order, customerAddresses(order.customerId)) : undefined
  const expectedCount = order ? getOrderContainers(order, isDelivery ? 'package' : 'bag').length : 1
  const released = (item: Order) => item.custody?.holder === 'courier' && !!item.handoffs?.some(handoff => handoff.kind === 'dispatch')
  const waitingRelease = (id: string) => {
    const batch = batches.find(item => item.id === id)
    return state.orders.filter(item => batch?.orderIds.includes(item.id) && !batch.completedOrderIds?.includes(item.id) && item.stage >= 6 && !released(item))
  }

  function openStop(item: Order) {
    setSelected(item.id)
    setProof('')
    setRecipient('')
    setReason('')
    setBags(getOrderContainers(item, item.stage >= 6 ? 'package' : 'bag').length)
    setMode('success')
  }

  function startStop(item: Order) {
    run(() => { startCourierVisit(item.id); openStop(item) })
  }

  if (!courier) return <Card><Empty title="Belum ada akun kurir aktif" detail="Pilih kurir aktif pada cabang ini agar tugas dan rute dapat ditampilkan." /></Card>
  if (page === 'account') return <div className="pd-driver"><Section title="Akun kurir" sub="Profil dan lokasi untuk menjalankan rute." />
    <CourierLocationSharing courierId={courierId} visitIds={trackingVisits} /><Card><div className="flex items-center gap-4"><span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Bike size={28} /></span><div><h2 className="text-lg font-semibold">{courier.name}</h2><p className="mt-1 text-sm text-ink/60">{displayText(branches.find(branch => branch.id === branchId)?.name)}</p>{courier.phone && <p className="mt-1 text-sm">{courier.phone}</p>}</div></div>
      <div className="mt-5 space-y-3 text-sm"><p>Kapasitas rute: maksimal 8 titik / 12 unit kantong.</p><p className="pd-info">Kurir tidak membuka kantong atau paket. Kondisi dan isi diperiksa operator di cabang.</p></div></Card></div>

  const started = !!order && [1, 8].includes(order.stage)
  const departed = !!order && !!batchFor(order.id)?.departed
  const successReady = !evidenceBusy && validCount(bags) && !!recipient.trim() && !!proof.trim() && (!isDelivery || bags === expectedCount)
  return <div className="pd-driver"><Section title={`Tugas ${courier.name.split(' ')[0]}`} sub={`${assigned.length} kunjungan aktif · ${returnBatches.length} rute menunggu penyerahan ke cabang`} />
    <details className="pd-location"><summary><MapPin size={16} aria-hidden="true" />Bagikan lokasi perjalanan</summary><CourierLocationSharing courierId={courierId} visitIds={trackingVisits} /></details>
    <div className="pd-driver-tabs" role="group" aria-label="Tampilan tugas kurir"><button type="button" aria-pressed={tab === 'active'} onClick={() => setTab('active')}>Tugas aktif <span>{assigned.length+returnBatches.length}</span></button><button type="button" aria-pressed={tab === 'history'} onClick={() => setTab('history')}>Riwayat <span>{history.length+receiptHistory.length}</span></button></div>
    {tab === 'active' ? <>
      <div className="space-y-3 mb-4">{activeBatches.map(batch => {
        const blocked = waitingRelease(batch.id)
        const remaining = batch.orderIds.filter(id => !batch.completedOrderIds?.includes(id)).length
        const progress=routeProgress(state,batch)
        return <Card key={batch.id}><div className="flex flex-wrap items-center justify-between gap-2"><Badge tone={progress.status==='awaiting_branch'?'amber':batch.departed ? 'green' : 'amber'}>{progress.status==='awaiting_branch'?'Menunggu penyerahan ke cabang':batch.departed ? 'Rute berjalan' : 'Siap berangkat?'}</Badge><span className="ws-task-code">{batch.id}</span></div><p className="my-3 text-sm">{remaining} kunjungan tersisa{batch.vehicle ? ` · ${batch.vehicle}` : ''}</p>
            {progress.pickups.length>0&&<div className="pd-return-route-info"><span>{progress.pickups.length} pesanan jemput · {progress.pickups.reduce((total,item)=>total+item.count,0)} kantong masih dibawa</span><small>Cabang tujuan: {branches.find(branch=>branch.id===batch.branchId)?.name}</small>{!remaining&&can('visits.execute',branchId)&&<Action onClick={()=>setReturnBatchId(batch.id)}>Serahkan kantong ke cabang</Action>}{remaining>0&&<small>Konfirmasi penyerahan tersedia setelah seluruh titik rute ditutup.</small>}</div>}
            {progress.packages.length>0&&<p className="pd-warning">{progress.packages.length} pesanan gagal antar masih dibawa. Kembalikan paket dan minta petugas cabang mencatat penerimaan kembali.</p>}
           {!batch.departed && can('visits.execute',branchId) && <><Action className="w-full" disabled={blocked.length > 0} disabledReason="Tunggu cabang menyerahkan paket pengantaran." onClick={() => run(() => departBatch(batch.id))}><Play size={16} />Mulai perjalanan</Action>
            {blocked.length > 0 && <p className="pd-warning mt-2">Tunggu penyerahan paket oleh cabang: {blocked.map(item => item.code).join(', ')}.</p>}</>}
        </Card>
      })}</div>
      <div className="space-y-4">{assigned.map((item, index) => {
        const delivery = item.stage >= 6
        const batch = batchFor(item.id)
        const inProgress = [1, 8].includes(item.stage)
        const releasePending = delivery && !inProgress && !released(item)
        const disabledReason = releasePending ? 'Paket belum diserahkan cabang. Tunggu konfirmasi petugas.' : !batch?.departed ? 'Mulai perjalanan rute terlebih dahulu.' : ''
        return <Card key={item.id} className={index === 0 ? 'pd-next-stop' : ''}>
          {index === 0 && <p className="pd-next-stop-label"><Navigation size={14} />Tujuan berikutnya</p>}
          <div className="flex flex-wrap items-center justify-between gap-2"><Badge tone={delivery ? 'green' : 'red'}>{delivery ? 'Antar · delivery' : 'Jemput · pickup'}</Badge><span className="ws-task-code">Titik {index + 1}</span></div>
          <h3 className="mt-4 text-base font-semibold">{item.customerName ?? 'Pelanggan'}</h3><p className="mt-1 text-xs text-ink/60">{item.code} · {getOrderContainers(item, delivery ? 'package' : 'bag').length} {delivery ? 'paket' : 'kantong'} · {delivery ? item.delivery?.slot : item.pickupSlot}</p>
          <VisitDetails order={item} address={visitAddress(item, customerAddresses(item.customerId))} />
          {delivery && <p className={releasePending ? 'pd-warning mb-3' : 'pd-release mb-3'}>{releasePending ? 'Belum diserahkan cabang. Paket harus diterima kurir sebelum berangkat.' : released(item) ? 'Penyerahan cabang tercatat · paket dalam tanggung jawab kurir.' : 'Dalam perjalanan · catatan penyerahan cabang belum tersedia.'}</p>}
           {can('visits.execute',branchId)&&<Action className="w-full" disabled={!!disabledReason} disabledReason={disabledReason} onClick={() => inProgress ? openStop(item) : startStop(item)}>{inProgress ? 'Konfirmasi serah terima' : delivery ? 'Mulai pengantaran' : 'Mulai penjemputan'}</Action>}
          {disabledReason && <p className="pd-warning mt-2">{disabledReason}</p>}
        </Card>
       })}{!assigned.length&&!activeBatches.length && <Card><Empty title="Semua tugas aktif sudah beres" detail="Rute baru akan muncul setelah ditugaskan oleh cabang. Kunjungan dan penyerahan cabang tersimpan di Riwayat." /></Card>}</div>
      <p className="pd-no-open">Kurir tidak membuka kantong atau paket.</p>
    </> : <div className="space-y-3">{receiptHistory.map(batch=><Card key={`receipt-${batch.id}`}><Badge tone="green">Diterima cabang</Badge><h3 className="mt-3 font-semibold">{batch.id}</h3><p className="mt-2 text-sm">{batch.branchHandover!.items.length} pesanan · {batch.branchHandover!.items.reduce((total,item)=>total+item.count,0)} kantong</p><p className="mt-1 text-xs text-ink/60">Penerima: {batch.branchHandover!.recipientName}</p><div className="mt-3"><Action secondary onClick={()=>setReturnBatchId(batch.id)}>Lihat penyerahan</Action></div></Card>)}{history.map(visit => {
      const item = visit.order
      const failedDelivery = visit.failed && visit.kind === 'delivery'
      return <Card key={visit.id}><div className="flex flex-wrap items-center justify-between gap-2"><Badge tone={visit.failed ? 'amber' : 'green'}>{visit.failed ? 'Kunjungan gagal' : 'Selesai'}</Badge><span className="ws-task-code">{item.code}</span></div><h3 className="mt-3 font-semibold">{item.customerName ?? 'Pelanggan'}</h3>
        <p className="mt-2 text-sm">{visit.kind === 'delivery' ? 'Pengantaran' : 'Penjemputan'}</p>
        {visit.at && <p className="mt-1 text-xs text-ink/60">{new Date(visit.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB</p>}
        {visit.note && <p className={`${visit.failed ? 'pd-warning' : 'text-xs text-ink/60'} mt-3`}>{visit.note}</p>}
        {failedDelivery && item.delivery?.status === 'failed' && <p className="pd-info mt-3">{item.custody?.holder === 'courier' ? 'Kembalikan seluruh paket ke cabang. Pengembalian belum dikonfirmasi; paket masih tanggung jawab kurir. Jadwal ulang menunggu penerimaan cabang.' : 'Paket sudah diterima kembali oleh cabang. Admin mengatur tindak lanjut.'}</p>}
        {visit.failed && visit.kind === 'pickup' && <p className="pd-info mt-3">Saat kunjungan gagal, kantong tetap pada pelanggan. Admin / pelanggan mengatur jadwal jemput ulang.</p>}
        <p className="mt-3 text-xs text-ink/60">Posisi barang saat ini: {custodyLabel(item)}</p>
      </Card>
    })}{!history.length&&!receiptHistory.length && <Card><Empty title="Belum ada riwayat kunjungan" detail="Konfirmasi serah terima atau catat kegagalan agar kunjungan tersimpan di sini." /></Card>}</div>}

    <ModalPresence>{returnBatchId&&<RouteBranchHandover key={returnBatchId} batchId={returnBatchId} branchId={branchId} courierId={courierId} run={run} onClose={()=>setReturnBatchId(null)}/>}</ModalPresence>

    <ModalPresence>{order && can('visits.execute',branchId) && <Modal title={`${isDelivery ? 'Pengantaran' : 'Penjemputan'} · ${order.code}`} onClose={() => setSelected(null)}>
      <div className="pd-driver-dialog space-y-4"><h3 className="font-semibold">{order.customerName ?? 'Pelanggan'}</h3><VisitDetails order={order} address={address} />
        {!started ? <><p className="pd-info">Mulai kunjungan sebelum mencatat serah terima.</p><Action className="w-full" disabled={!departed || isDelivery && !released(order)} disabledReason="Mulai rute dan tunggu penyerahan paket cabang." onClick={() => run(() => startCourierVisit(order.id))}>Mulai kunjungan</Action>{(!departed || isDelivery && !released(order)) && <p className="pd-warning">Mulai rute dan tunggu penyerahan paket cabang.</p>}</>
          : mode === 'success' ? <>
            <p className="pd-info">{isDelivery ? `Serahkan ${expectedCount} paket tanpa membuka kemasan.` : `Hitung kantong tertutup. Tercatat ${expectedCount} kantong; isi jumlah fisik yang diterima.`}</p>
            <Field label={isDelivery ? 'Jumlah paket diserahkan' : 'Jumlah kantong diterima'}><input className={inputClass} type="number" inputMode="numeric" min={1} max={50} step={1} value={bags || ''} onChange={event => setBags(Number(event.target.value))} /></Field>
            {!isDelivery && bags !== expectedCount && <p className="pd-warning">Jumlah berbeda akan dicatat sebagai selisih. Cabang meninjau sebelum inspeksi.</p>}
            <Field label={isDelivery ? 'Nama penerima' : 'Nama yang menyerahkan kantong'}><input className={inputClass} value={recipient} onChange={event => setRecipient(event.target.value)} placeholder="Nama saat serah terima" autoComplete="name" /></Field>
            <EvidenceField key={order.id} label="Bukti serah terima" value={proof} onChange={setProof} onBusyChange={setEvidenceBusy} />
            <Action className="w-full" disabled={!successReady || !departed} disabledReason="Isi jumlah fisik, nama, dan bukti; jumlah paket antar harus sesuai." onClick={() => run(() => {
              const confirmation = { bags, recipient: recipient.trim(), proof: proof.trim() }
              if (isDelivery) completeCourierDelivery(order.id, confirmation)
              else completeCourierPickup(order.id, confirmation)
              setSelected(null)
              setProof('')
              setRecipient('')
            })}><Check size={16} />{isDelivery ? 'Konfirmasi paket diterima' : 'Konfirmasi kantong dijemput'}</Action>
            {(!successReady || !departed) && <p className="pd-warning">{!departed ? 'Rute belum berangkat.' : isDelivery && bags !== expectedCount ? `Jumlah harus sesuai: ${expectedCount} paket.` : 'Lengkapi jumlah 1–50, nama, dan bukti serah terima.'}</p>}
            {can('visits.fail',branchId)&&<Action secondary className="w-full" onClick={() => setMode('fail')}>Kunjungan gagal / ada kendala</Action>}
          </> : <>
            <p className="pd-warning">{isDelivery ? 'Jika gagal, bawa seluruh paket kembali ke cabang. Cabang harus mengonfirmasi penerimaan sebelum menjadwalkan ulang.' : 'Kantong tetap pada pelanggan. Catat alasan agar cabang dapat menindaklanjuti.'}</p>
            <Field label="Alasan kunjungan gagal"><textarea className={inputClass} rows={3} value={reason} onChange={event => setReason(event.target.value)} placeholder="Contoh: penerima tidak dapat dihubungi" /></Field>
            <Action className="w-full" disabled={!reason.trim() || !departed} disabledReason="Isi alasan kegagalan dan pastikan rute sudah berangkat." onClick={() => run(() => { failCourierVisit(order.id, reason.trim()); setSelected(null); setReason(''); setTab('history') })}>Catat kunjungan gagal</Action>
            {(!reason.trim() || !departed) && <p className="pd-warning">Isi alasan kegagalan dan pastikan rute sudah berangkat.</p>}
            <Action secondary className="w-full" onClick={() => setMode('success')}>Kembali ke serah terima</Action>
          </>}
        <p className="pd-no-open">Jangan membuka kantong atau paket.</p>
      </div>
    </Modal>}</ModalPresence>
  </div>
}
