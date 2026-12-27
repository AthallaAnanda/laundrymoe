import { useState, type CSSProperties } from 'react'
import { AlertCircle, Check, ClipboardCheck, Package } from 'lucide-react'
import { rupiah, services, type Order } from '@laundrymoe/domain/data'
import { branches } from '@laundrymoe/domain/store'
import { activeStaff, can, orderTotal, updateOrder, useAccessContext, usePrototype } from '@laundrymoe/domain/prototype'
import { custodyLabel } from '@laundrymoe/domain/operations'
import { finalizeInspection } from '@laundrymoe/domain/orderBilling'
import { pendingRoutePickups, routeProgress } from '@laundrymoe/domain/routeHandover'
import { inScope, userName } from './accessPolicy'
import { Action, Badge, Field, inputClass, Modal, ModalPresence } from '@laundrymoe/ui/kit'
import WorkFilters, { matchWorkFilters, useWorkFilters } from './WorkFilters'
import WorkspacePageHeader from './WorkspacePageHeader'
import TableDetail, { TableCell, TableStatus } from './TableDetail'
import { compareWorkOrders, GroupedWorkList, type WorkSort, type WorkSortDirection } from './WorkSurface'
import OrderTicket from './OrderTicket'
import OrderExceptions from './OrderExceptions'
import EvidenceField from './EvidenceField'
import { buildInspectionLines, inspectionPreview, validInspectionQuantities } from './inspectionDraft'
import type { Run } from './Workspace'
import './intake.css'

type Phase='waiting'|'ready'|'blocked'|'finalized'
const phases={waiting:{label:'Dibawa driver',color:'#b89b66'},ready:{label:'Siap diperiksa',color:'#769ab7'},blocked:{label:'Tertahan',color:'#ce9757'},finalized:{label:'Harga final tersedia',color:'#8e83b4'}}
const tabs:{id:Phase;label:string}[]=[{id:'waiting',label:'Dibawa driver'},{id:'ready',label:'Siap diperiksa'},{id:'blocked',label:'Tertahan'},{id:'finalized',label:'Harga final'}]
const validCount=(value:number)=>Number.isInteger(value)&&value>=1&&value<=50
const receipt=(order:Order)=>order.handoffs?.filter(event=>event.kind==='intake').slice(-1)[0]
const expectedBags=(order:Order)=>order.bagDiscrepancy?.status==='resolved'?order.bagDiscrepancy.actual:order.bags
const stamp=(value?:string)=>value&&Number.isFinite(Date.parse(value))?new Date(value).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':undefined
export function intakePhase(order:Order):Phase {
  if(order.stage===2)return 'waiting'
  if(order.bagDiscrepancy?.status==='open')return 'blocked'
  if(order.pricing==='finalized')return 'finalized'
  return order.custody?.holder==='branch'?'ready':'blocked'
}

export default function IntakeWorkspace({branchId,run,onNavigate}:{branchId:string;run:Run;onNavigate:(page:string)=>void}) {
  const state=usePrototype(value=>value)
  useAccessContext()
  const scope=state.orders.filter(order=>inScope(branchId,order.branchId)&&!order.cancelled&&!order.rejectedPrice&&can('orders.read',order.branchId)&&(can('intake.read',order.branchId)||can('inspection.read',order.branchId))&&(order.stage===2||[3,4].includes(order.stage)&&order.pricing==='estimated'||order.stage>=5&&order.pricing==='finalized'))
  const [tab,setTab]=useState<Phase>('ready')
  const {filters,setFilters,reset}=useWorkFilters()
  const [sort,setSort]=useState<WorkSort>('default')
  const [direction,setDirection]=useState<WorkSortDirection>('asc')
  const [selectedId,setSelectedId]=useState<string|null>(null)
  const [bags,setBags]=useState(1)
  const [quantities,setQuantities]=useState<Record<string,number>>({})
  const [condition,setCondition]=useState('')
  const [proof,setProof]=useState('')
  const [evidenceBusy,setEvidenceBusy]=useState(false)
  const selected=scope.find(order=>order.id===selectedId)
  const phase=selected?intakePhase(selected):undefined
  const rows=scope.filter(order=>intakePhase(order)===tab&&matchWorkFilters(order,filters,intakePhase(order),order.bagDiscrepancy?.status==='open')).sort(compareWorkOrders(sort,direction))
  const counts=Object.fromEntries(tabs.map(item=>[item.id,scope.filter(order=>intakePhase(order)===item.id).length])) as Record<Phase,number>
  const resetFilters=()=>{reset();setTab('ready')}
  const selectTab=(next:Phase)=>{setTab(next);setFilters(current=>({...current,status:''}))}
  const hasFilters=!!(filters.query||filters.status||filters.service||filters.assignee||filters.from||filters.to||filters.method||filters.payment||filters.quick!=='all')
  const canInspect=!!selected&&phase==='ready'&&[3,4].includes(selected.stage)&&selected.pricing==='estimated'&&selected.custody?.holder==='branch'&&can('inspection.finalize',selected.branchId)
  const inspectionReady=canInspect&&!evidenceBusy&&validCount(bags)&&bags===expectedBags(selected!)&&validInspectionQuantities(selected!,quantities)&&!!condition.trim()&&!!proof.trim()
  const preview=selected&&canInspect?inspectionPreview(selected,quantities):undefined
  const money=!!selected&&can('invoices.read',selected.branchId)
  const financial=scope.some(order=>can('invoices.read',order.branchId))
  const columns=[{label:'Pesanan / pelanggan',width:'220px'},{label:'Layanan',width:'160px'},{label:'Kantong',width:'140px'},{label:'Pemeriksaan',width:'210px'},{label:'Posisi barang',width:'120px'},...(financial?[{label:'Tagihan',width:'110px'}]:[]),{label:'Langkah berikutnya',width:'230px'}]
  const intakeEvent=selected&&receipt(selected)
  const receiptBatch=state.batches.find(batch=>intakeEvent?.routeHandoverId&&batch.id===intakeEvent.batchId&&batch.branchHandover?.id===intakeEvent.routeHandoverId)
  const carryingBatch=selected&&phase==='waiting'?state.batches.find(batch=>batch.branchId===selected.branchId&&pendingRoutePickups(state,batch).some(load=>load.orderId===selected.id)):undefined
  const savedLines=selected?.invoice?.lines??selected?.final??selected?.estimate??[]
  const savedCondition=selected?.note?.includes('Inspeksi:')?selected.note.slice(selected.note.lastIndexOf('Inspeksi:')+9).trim():undefined

  function openOrder(order:Order){
    setSelectedId(order.id);setBags(order.bagDiscrepancy?.actual??order.bags);setCondition('');setProof('');setEvidenceBusy(false)
    setQuantities(Object.fromEntries(order.serviceIds.map(id=>[id,order.estimate.find(line=>line.label===services.find(service=>service.id===id)?.name)?.qty??1])))
  }
  function saveInspection(){
    if(!selected)return
    run(()=>{
      if(bags!==expectedBags(selected))throw new Error('Jumlah kantong harus sesuai penerimaan atau keputusan selisih Admin.')
      if(!validInspectionQuantities(selected,quantities))throw new Error('Isi kuantitas aktual setiap layanan lebih dari nol.')
      updateOrder(finalizeInspection(selected,buildInspectionLines(selected,quantities),condition,proof),activeStaff()?.name??'Staf','Menerbitkan invoice dan memulai perawatan')
      setSelectedId(null);setProof('')
    },'Pemeriksaan tersimpan. Invoice final diterbitkan dan layanan masuk antrean produksi.')
  }
  function renderRow(order:Order){
    const status=intakePhase(order),event=receipt(order)
    const names=order.serviceIds.map(id=>services.find(service=>service.id===id)?.name??id).join(', ')
    const canProcess=status==='ready'&&can('inspection.finalize',order.branchId)
    const action=status==='waiting'?'Lihat perjalanan':status==='blocked'?can('intake.resolve',order.branchId)?'Tinjau selisih':'Lihat kendala':canProcess?'Mulai inspeksi':status==='finalized'?'Lihat hasil':'Lihat detail'
    return <tr key={order.id} data-selected={selectedId===order.id} data-intake-phase={status} onClick={()=>openOrder(order)}>
      <td><button type="button" className="ws-list-task intake-identity" aria-label={`Buka ${order.code}`} onClick={e=>{e.stopPropagation();openOrder(order)}}><span className={`ws-check-outline ${status==='finalized'?'is-done':''}`}>{status==='finalized'&&<Check size={11}/>}</span><span className="ws-list-task-text"><strong>{order.code}</strong><small>{order.customerName??'Pelanggan'}</small>{branchId==='all'&&<small>{branches.find(branch=>branch.id===order.branchId)?.name.replace('LaundryMoe ','')}</small>}</span></button></td>
      <td><span className="intake-service" title={names}>{names}</span></td>
      <td><span className="ws-list-cell-stack"><span>{order.bagDiscrepancy?.expected??order.bags} kantong tercatat</span><small className="intake-subtle">{event?`Diterima cabang: ${event.count}`:status==='waiting'?'Menunggu penyerahan driver':'Fisik belum tercatat'}</small></span></td>
      <td><TableCell detail={status==='blocked'&&<TableDetail title="Kendala penerimaan" label={order.code} notes={[order.bagDiscrepancy?.status==='open'?'Selisih kantong menunggu keputusan.':'Penerimaan cabang belum terkonfirmasi.',order.bagDiscrepancy&&`Jumlah tercatat ${order.bagDiscrepancy.expected} kantong, jumlah aktual ${order.bagDiscrepancy.actual} kantong.`]}/>}><TableStatus tone={status==='ready'?'blue':status==='finalized'?'violet':'amber'}>{phases[status].label}</TableStatus></TableCell></td>
      <td><span className="ws-list-cell-stack"><span>{custodyLabel(order)}</span>{event&&<small className="intake-subtle">{stamp(event.at)??'Waktu belum tercatat'}</small>}</span></td>
      {financial&&<td>{can('invoices.read',order.branchId)?<span className="ws-list-cell-stack"><span>{rupiah(orderTotal(order))}</span><small className="intake-subtle">{order.pricing==='finalized'?'Final':'Estimasi'}</small></span>:<span className="intake-subtle">—</span>}</td>}
      <td onClick={e=>e.stopPropagation()}><div className="intake-row-actions"><Action secondary={!canProcess} onClick={()=>openOrder(order)}>{action}</Action>{can('labels.read',order.branchId)&&<OrderTicket order={order} run={run} compact/>}</div></td>
    </tr>
  }
  return <section className="ws-workspace ws-intake-workspace" style={{'--intake-table-width':`${columns.reduce((sum,column)=>sum+parseInt(column.width),0)}px`} as CSSProperties}>
    <WorkspacePageHeader title="Penerimaan & inspeksi" subtitle={`${counts.waiting} dibawa driver, ${counts.ready} siap diperiksa, ${counts.blocked} tertahan`} icon={ClipboardCheck}/>
    <div className="ws-project-viewbar"><div className="intake-tabs" role="group" aria-label="Tampilan penerimaan dan inspeksi">{tabs.map(item=><button type="button" key={item.id} aria-label={item.label} aria-pressed={tab===item.id} onClick={()=>selectTab(item.id)}>{item.label}<span aria-hidden="true">{counts[item.id]}</span></button>)}</div><span className="intake-view-caption">Diterima cabang → inspeksi → harga final</span></div>
    <WorkFilters value={filters} onChange={next=>{setFilters(next);if(tabs.some(item=>item.id===next.status))setTab(next.status as Phase)}} onReset={resetFilters} statuses={tabs.map(item=>({id:item.id,label:phases[item.id].label}))} count={rows.length} branchId={branchId} allowedRules={['status','service','date']} quickOptions={[{id:'all',label:'Semua'},{id:'attention',label:'Selisih kantong'}]} sort={{value:sort,direction,onChange:setSort,onDirectionChange:setDirection,fields:['default','code','customer','pickup'],hint:'Berlaku pada antrean yang sedang ditampilkan.'}}/>
    {rows.length?<GroupedWorkList label="Daftar penerimaan dan inspeksi" columns={columns} groups={[{id:tab,label:phases[tab].label,color:phases[tab].color,items:rows}]} grouped={false} renderRow={renderRow}/>:<div className="intake-empty"><Package size={26}/><h2>{hasFilters?'Tidak ada pesanan yang cocok':tab==='ready'?'Tidak ada pesanan siap diperiksa':tab==='waiting'?'Tidak ada pesanan dibawa driver':'Belum ada pesanan pada tampilan ini'}</h2><p>{hasFilters?'Coba kata pencarian lain atau sesuaikan filter.':'Konfirmasi penyerahan driver langsung mencatat penerimaan cabang. Pemeriksaan dapat dimulai setelah selisih diselesaikan.'}</p><div className="intake-empty-actions"><Action secondary onClick={resetFilters}>Reset tampilan & filter</Action>{counts.blocked>0&&tab!=='blocked'&&<Action secondary onClick={()=>selectTab('blocked')}>Lihat pesanan tertahan</Action>}</div></div>}
    <footer className="intake-queue-footer"><span>{rows.length} pesanan ditampilkan</span><span>Driver menyerahkan → cabang memeriksa → invoice final</span></footer>
    <ModalPresence>{selected&&<Modal title={`Penerimaan & inspeksi · ${selected.code}`} onClose={()=>setSelectedId(null)} footer={<><Action secondary onClick={()=>setSelectedId(null)}>{canInspect?'Batal':'Tutup detail'}</Action>{canInspect&&<Action disabled={!inspectionReady} disabledReason="Cocokkan jumlah kantong, kuantitas, kondisi dan bukti inspeksi." onClick={saveInspection}><ClipboardCheck size={15}/>Simpan & terbitkan invoice</Action>}{phase==='finalized'&&selected.stage===5&&can('production.read',selected.branchId)&&<Action onClick={()=>{setSelectedId(null);onNavigate('jobs')}}>Buka produksi</Action>}</>}>
      <div className="intake-form" data-mode="intake">
        <div><h3 className="ws-job-title">{selected.customerName??'Pelanggan'}</h3><p className="ws-job-context">{selected.code} · {branches.find(branch=>branch.id===selected.branchId)?.name}</p></div>
        <dl className="ws-job-properties"><dt>Status</dt><dd><Badge tone={phase==='blocked'?'amber':phase==='finalized'?'green':'blue'}>{phases[phase!].label}</Badge></dd><dt>Posisi barang</dt><dd>{custodyLabel(selected)}</dd><dt>Kantong tercatat</dt><dd>{selected.bagDiscrepancy?.expected??selected.bags} kantong</dd><dt>Driver ditugaskan</dt><dd>{userName(state,intakeEvent?.driverId??selected.assignedCourier)}</dd>{intakeEvent&&<><dt>Diterima cabang</dt><dd>{intakeEvent.count} kantong · {stamp(intakeEvent.at)??'Waktu belum tercatat'}</dd>{intakeEvent.recipientName&&<><dt>Petugas penerima</dt><dd>{intakeEvent.recipientName}</dd></>}{intakeEvent.batchId&&<><dt>Rute penyerahan</dt><dd>{intakeEvent.batchId}</dd></>}</>}</dl>
        {receiptBatch?.branchHandover&&<section className="intake-form-section"><h4>Bukti penyerahan cabang</h4>{receiptBatch.branchHandover.proof.startsWith('data:image/')?<img className="intake-history-proof" src={receiptBatch.branchHandover.proof} alt="Bukti penyerahan cabang tersimpan"/>:<p className="intake-saved-note">{receiptBatch.branchHandover.proof}</p>}</section>}
        {phase==='waiting'&&<section className="intake-form-section"><h4>Menunggu penyerahan driver</h4><p className="intake-form-hint">{carryingBatch?`${carryingBatch.id} · ${routeProgress(state,carryingBatch).pendingStops} titik belum ditutup. Driver mengonfirmasi penyerahan setelah tiba di cabang.`:'Riwayat rute belum tersedia untuk pesanan ini. Penerimaan baru tercatat setelah ada penyerahan fisik yang valid.'}</p></section>}
        {phase==='blocked'&&<><p className="intake-notice"><AlertCircle size={15}/>{selected.bagDiscrepancy?.status==='open'?`Tercatat ${selected.bagDiscrepancy.expected}, diterima ${selected.bagDiscrepancy.actual} kantong. ${selected.bagDiscrepancy.reason}`:'Penerimaan barang di cabang belum terkonfirmasi.'}</p><p className="intake-form-hint">Kantong sudah diterima. Inspeksi dan harga final menunggu keputusan petugas berizin.</p><OrderExceptions key={selected.id} order={selected} run={run}/></>}
        {canInspect&&<>
          <section className="intake-form-section"><h4>Pemeriksaan fisik</h4><Field label="Jumlah kantong diperiksa" hint={`Sesuai penerimaan / keputusan Admin: ${expectedBags(selected)} kantong.`}><input className={inputClass} type="number" inputMode="numeric" min={1} max={50} step={1} value={bags||''} onChange={e=>setBags(Number(e.target.value))}/></Field>{bags!==expectedBags(selected)&&<p className="intake-form-error">Jumlah harus sesuai penerimaan: {expectedBags(selected)} kantong.</p>}</section>
          <section className="intake-form-section"><h4>Kuantitas aktual per layanan</h4><table className="intake-lines" aria-label="Kuantitas dan harga pemeriksaan"><thead><tr><th>Layanan</th><th>Aktual</th>{money&&<><th>Tarif</th><th>Jumlah</th></>}</tr></thead><tbody>{selected.serviceIds.map(id=>{
            const service=services.find(item=>item.id===id),price=selected.estimate.find(line=>line.label===service?.name)?.price??service?.price,quantity=quantities[id]
            return <tr key={id}><th scope="row">{service?.name??id}</th><td><span className="intake-quantity"><input aria-label={`${service?.name??id} · aktual (${service?.unit??'item'})`} type="number" inputMode="decimal" min={0.01} step={service?.unit==='kg'?'0.1':'1'} value={quantity||''} onChange={e=>{const value=Number(e.target.value);setQuantities(current=>({...current,[id]:value}))}}/><small>{service?.unit??'item'}</small></span></td>{money&&<><td>{price!==undefined?rupiah(price):'—'}</td><td>{price!==undefined&&Number.isFinite(quantity)&&quantity>0?rupiah(Math.round(quantity*price)):'—'}</td></>}</tr>
          })}</tbody></table>{money&&preview&&<div className="intake-totals">{preview.lines.filter(line=>!line.unit).map((line,index)=><div key={index}><span>{line.label}</span><span>{rupiah(Math.round(line.qty*line.price))}</span></div>)}<div><span>Subtotal termasuk biaya</span><span>{rupiah(preview.subtotal)}</span></div>{preview.discount>0&&<div><span>Potongan promo</span><span>−{rupiah(preview.discount)}</span></div>}<div className="intake-total-final"><strong>Total setelah pemeriksaan</strong><strong>{rupiah(preview.total)}</strong></div><p>Pratinjau. Invoice final diterbitkan setelah pemeriksaan disimpan.</p></div>}</section>
          <Field label="Kondisi cucian"><textarea className={inputClass} rows={3} value={condition} onChange={e=>setCondition(e.target.value)} placeholder="Catat noda, kerusakan, dan kondisi saat diterima"/></Field><EvidenceField key={selected.id} appearance="attachment" label="Bukti inspeksi" value={proof} onChange={setProof} onBusyChange={setEvidenceBusy}/><p className="intake-form-hint">Kuantitas, kondisi, dan bukti wajib dilengkapi. Layanan masuk antrean produksi setelah disimpan.</p>
        </>}
        {!canInspect&&phase!=='blocked'&&phase!=='waiting'&&<>
          <section className="intake-form-section"><h4>{phase==='finalized'?'Hasil pemeriksaan':'Layanan pada pesanan'}</h4><div className="intake-saved-lines">{savedLines.map((line,index)=><div key={index}><span>{line.label}<small>{line.qty.toLocaleString('id-ID')} {line.unit||'× biaya'} {line.unit?(selected.pricing==='finalized'?'aktual':'estimasi'):''}</small></span>{money&&<span>{rupiah(Math.round(line.qty*line.price))}</span>}</div>)}</div>{money&&<div className="intake-total-final"><strong>{selected.pricing==='finalized'?'Total final':'Total estimasi'}</strong><strong>{rupiah(orderTotal(selected))}</strong></div>}</section>
          {phase==='finalized'&&can('inspection.read',selected.branchId)&&<><section className="intake-form-section"><h4>Kondisi tercatat</h4><p className="intake-saved-note">{savedCondition??'Belum ada catatan inspeksi tersimpan.'}</p></section><section className="intake-form-section"><h4>Bukti pemeriksaan</h4>{selected.proofName?.startsWith('data:image/')?<img className="intake-history-proof" src={selected.proofName} alt="Bukti inspeksi tersimpan"/>:<p className="intake-saved-note">{selected.proofName??'Belum ada bukti tersimpan.'}</p>}</section></>}
          {selected.bagDiscrepancy?.status==='resolved'&&<p className="intake-form-hint">Keputusan selisih: {selected.bagDiscrepancy.decision}</p>}
        </>}
        {can('labels.read',selected.branchId)&&!canInspect&&<OrderTicket order={selected} run={run}/>}
      </div>
    </Modal>}</ModalPresence>
  </section>
}
