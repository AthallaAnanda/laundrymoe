import { useState } from 'react'
import { ArrowUpRight, CalendarDays, Check, MapPin, Truck } from 'lucide-react'
import { addresses, type Order } from '../data'
import { branches } from '../store'
import { can, scheduleBranchDelivery, slotAvailable, usePrototype } from '../prototype'
import { loadUnits, visitAddress } from '../workflow'
import { Action, Badge, Field, inputClass, Modal, ModalPresence } from './kit'
import DispatchControls, { emptyDispatchFilters, type DispatchFilters, type DispatchSort } from './DispatchControls'
import { compareWorkValues, GroupedWorkList } from './WorkSurface'
import TableDetail, { TableCell, TableStatus } from './TableDetail'
import { branchName, deliveryPhase, deliveryQueue, deliveryStates, slotCaption } from './dispatchView'
import type { Run } from './Workspace'
import './dispatch.css'

export default function DeliveryScheduling({branchId,run,onSelect,onRoutes,canViewRoutes}:{branchId:string;run:Run;onSelect:(id:string)=>void;onRoutes:()=>void;canViewRoutes:boolean}){
  const state=usePrototype(value=>value)
  const [selected,setSelected]=useState<string>(),[saved,setSaved]=useState<string>()
  const [filters,setFilters]=useState<DispatchFilters>({...emptyDispatchFilters}),[sort,setSort]=useState<DispatchSort>('default'),[direction,setDirection]=useState<'asc'|'desc'>('asc')
  const waiting=deliveryQueue(state,branchId),order=waiting.find(order=>order.id===selected)
  const schedule=(order:Order)=>state.slots.find(slot=>slot.branchId===order.branchId&&slotCaption(slot)===order.delivery?.slot)
  const rows=waiting.slice().reverse().filter(order=>{
    const query=filters.query.trim().toLocaleLowerCase('id-ID')
    return (!filters.status||deliveryPhase(order)===filters.status)&&(!filters.day||schedule(order)?.day===filters.day)&&(!query||[order.code,order.customerName,order.delivery?.slot,branchName(order.branchId??'',branches)].join(' ').toLocaleLowerCase('id-ID').includes(query))
  }).sort((a,b)=>{
    if(sort==='default')return 0
    const value=(order:Order)=>sort==='code'?order.code:sort==='customer'?order.customerName:(()=>{const slot=schedule(order);return slot?`${slot.day}T${String(slot.start).padStart(2,'0')}`:undefined})()
    return compareWorkValues(value(a),value(b),direction)
  })
  const actionLabel=(order:Order)=>deliveryPhase(order)==='retry'?'Atur pengantaran ulang':deliveryPhase(order)==='scheduled'?'Ubah jadwal antar':'Atur jadwal antar'
  const columns=[{label:'Pesanan / pelanggan',width:'220px'},{label:'Tujuan antar',width:'240px'},{label:'Paket / muatan',width:'135px'},{label:'Status pengantaran',width:'210px'},{label:'Jadwal antar',width:'190px'},{label:'Langkah berikutnya',width:'170px'}]
  function renderRow(order:Order){
    const phase=deliveryPhase(order),address=visitAddress(order,addresses),slot=schedule(order)
    return <tr key={order.id} data-delivery-id={order.id} data-selected={order.id===selected} onClick={()=>onSelect(order.id)}>
      <td><button type="button" className="ws-list-task dispatch-identity" aria-label={`Buka ${order.code}`} onClick={event=>{event.stopPropagation();onSelect(order.id)}}><span className="dispatch-order-symbol"><Truck size={14}/></span><span className="ws-list-task-text"><strong>{order.code}</strong><small>{order.customerName}</small>{branchId==='all'&&<small>{branchName(order.branchId??'',branches)}</small>}</span></button></td>
      <td><span className="ws-list-cell-stack"><span className="dispatch-address" title={address?.line}>{address?.line??'Alamat belum tersedia'}</span><small className="dispatch-muted">{address?.label??'Alamat pengantaran'}</small></span></td>
      <td><span className="ws-list-cell-stack"><span>{order.packageCount??order.bags} paket</span><small className="dispatch-muted">{loadUnits(order)} unit muatan</small></span></td>
      <td><TableCell detail={<TableDetail title="Kesiapan pengantaran" label={order.code} tone={phase==='retry'?'warning':'neutral'} notes={[phase==='retry'&&order.delivery?.failReason,'Pesanan sudah siap dan lunas. Paket berada di cabang.',phase==='scheduled'&&'Pesanan sudah terjadwal dan belum masuk rute.']}/>}><TableStatus tone={phase==='retry'?'amber':phase==='scheduled'?'blue':'neutral'}>{phase==='scheduled'?'Terjadwal':deliveryStates.find(item=>item.id===phase)!.label}</TableStatus></TableCell></td>
      <td><span className="ws-list-cell-stack"><span>{slot?slotCaption(slot).split(', ').slice(0,-1).join(', '):order.delivery?.slot??'Belum dijadwalkan'}</span><small className="dispatch-muted">{slot?`${slot.label} WIB`:'Pilih jadwal tersedia'}</small></span></td>
      <td onClick={event=>event.stopPropagation()}>{can('scheduling.delivery',order.branchId)?<button className="dispatch-row-action" onClick={()=>{setSelected(order.id);setSaved(undefined)}}>{actionLabel(order)}<ArrowUpRight size={14}/></button>:<span className="dispatch-muted">Menunggu petugas penjadwalan</span>}</td>
    </tr>
  }
  return <>
    <DispatchControls delivery filters={filters} onChange={setFilters} statuses={deliveryStates} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection} count={rows.length}><span className="dispatch-table-label"><CalendarDays size={15}/>Antrean pengantaran</span><span className="dispatch-toolbar-note">Siap dan lunas, belum masuk rute</span></DispatchControls>
    {saved&&<div className="dispatch-saved-banner" role="status"><Check size={15}/><span>Jadwal {saved} tersimpan. Tambahkan ke rute pada jadwal yang sama.</span>{canViewRoutes&&<button onClick={onRoutes}>Buka rute<ArrowUpRight size={13}/></button>}</div>}
    {rows.length?<GroupedWorkList label="Daftar jadwal pengantaran" columns={columns} groups={[{id:'deliveries',label:'Pengantaran',color:'#759cba',items:rows}]} grouped={false} renderRow={renderRow}/>:<div className="dispatch-empty"><Truck size={28}/><h2>{Object.values(filters).some(Boolean)?'Tidak ada pengantaran yang cocok':'Tidak ada pengantaran menunggu jadwal'}</h2><p>Pesanan siap dan lunas dengan layanan antar aktif muncul di sini. Pesanan yang sudah masuk rute dapat dipantau pada Rute aktif.</p>{Object.values(filters).some(Boolean)&&<Action secondary onClick={()=>setFilters({...emptyDispatchFilters})}>Reset filter</Action>}</div>}
    <footer className="dispatch-footer"><span>{rows.length} pengantaran ditampilkan</span><span>Jadwal disimpan → tambahkan ke rute driver</span></footer>
    <ModalPresence>{order&&can('scheduling.delivery',order.branchId)&&<DeliveryScheduleDialog key={order.id} order={order} run={run} onClose={()=>setSelected(undefined)} onSaved={()=>setSaved(order.code)}/>}</ModalPresence>
  </>
}

export function DeliveryScheduleDialog({order,run,onClose,onSaved,open}: {order:Order;run:Run;onClose:()=>void;onSaved?:()=>void;open?:boolean}) {
  const slots=usePrototype(state=>state.slots)
  const [slotId,setSlotId]=useState(()=>slots.find(slot=>slot.branchId===order.branchId&&slotCaption(slot)===order.delivery?.slot)?.id??'')
  const available=slots.filter(slot=>slot.branchId===order.branchId&&slotAvailable(slot,loadUnits(order),order.id))
  return <Modal open={open} title={`Jadwal antar · ${order.code}`} onClose={onClose} footer={<><Action secondary onClick={onClose}>Batal</Action><Action disabled={!slotId||!available.some(slot=>slot.id===slotId)} disabledReason="Pilih jadwal yang memenuhi batas waktu dan kapasitas." onClick={()=>run(()=>{scheduleBranchDelivery(order.id,slotId);onSaved?.();onClose()},'Jadwal antar tersimpan dan pelanggan telah diberi notifikasi.')}><CalendarDays size={15}/>Simpan jadwal antar</Action></>}>
    <div className="dispatch-form"><div className="dispatch-detail-heading"><span className="dispatch-detail-icon"><Truck size={20}/></span><div><h3>{order.customerName}</h3><p>{order.code} · {branchName(order.branchId??'',branches)}</p></div><Badge tone="green">Siap & lunas</Badge></div>
      <dl className="dispatch-properties"><dt>Paket</dt><dd>{order.packageCount??order.bags} paket · {loadUnits(order)} unit muatan</dd><dt>Tujuan antar</dt><dd className="dispatch-destination"><MapPin size={14}/>{visitAddress(order,addresses)?.line??'Alamat belum tersedia'}</dd><dt>Jadwal saat ini</dt><dd>{order.delivery?.slot??'Belum dijadwalkan'}</dd></dl>
      {order.delivery?.status==='failed'&&<p className="dispatch-notice">Pengantaran ulang: {order.delivery.failReason}</p>}
      <section className="dispatch-form-section"><Field label="Jadwal pengantaran" hint="Hanya jadwal dengan kapasitas dan batas waktu yang sesuai ditampilkan."><select className={inputClass} value={slotId} onChange={event=>setSlotId(event.target.value)}><option value="">Pilih jadwal tersedia</option>{available.map(slot=><option key={slot.id} value={slot.id}>{slotCaption(slot)} WIB</option>)}</select></Field>{!available.length&&<p className="dispatch-form-intro">Belum ada slot yang memenuhi batas waktu dan kapasitas.</p>}</section>
      <p className="dispatch-form-intro">Pelanggan menerima notifikasi jadwal. Setelah disimpan, masukkan pesanan ke rute driver pada jadwal yang sama.</p>
    </div>
  </Modal>
}
