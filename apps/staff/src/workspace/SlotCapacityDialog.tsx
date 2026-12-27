import { useState } from 'react'
import { ArrowUpRight, CalendarDays, Check, Save } from 'lucide-react'
import { can, change, slotReservations, slotUsage, usePrototype, type Slot } from '@laundrymoe/domain/prototype'
import { loadUnits } from '@laundrymoe/domain/workflow'
import { Action, Field, inputClass, Modal } from '@laundrymoe/ui/kit'
import { capacityError, cutoffTime, formatSlotDay, scheduleBranchName, slotStates, slotStatus } from './slotCapacity'
import CapacityMeter from './SlotCapacityMeter'
import type { Run } from './Workspace'

export default function SlotCapacityDialog({slot,run,now,onClose,onSelect,open=true}:{slot:Slot;run:Run;now:number;onClose:()=>void;onSelect?:(id:string)=>void;open?:boolean}){
  const state=usePrototype(value=>value)
  const [stops,setStops]=useState(slot.maxStops),[units,setUnits]=useState(slot.maxUnits)
  const used=slotUsage(slot),status=slotStatus(slot,used,state.policies.cutoff,now),editable=can('scheduling.update',slot.branchId)
  const minStops=Math.max(1,used.stops),minUnits=Math.max(1,used.units),stopsError=capacityError(stops,minStops,8),unitsError=capacityError(units,minUnits,12)
  const reservations=slotReservations(slot),readOrders=can('orders.read',slot.branchId)
  const dirty=stops!==slot.maxStops||units!==slot.maxUnits,valid=!stopsError&&!unitsError
  function save(){run(()=>{
    const current=slotUsage(slot)
    if(capacityError(stops,Math.max(1,current.stops),8)||capacityError(units,Math.max(1,current.units),12))throw new Error('Kapasitas minimal reservasi terpakai, maksimal 8 titik / 12 unit.')
    change('Staf',slot.branchId,'Memperbarui kapasitas',slot.id,{slots:state.slots.map(item=>item.id===slot.id?{...item,maxStops:stops,maxUnits:units}:item)});onClose()
  },'Kapasitas slot diperbarui. Reservasi tetap dipertahankan.')}
  return <Modal open={open} title={`Detail slot · ${slot.label} WIB`} onClose={onClose} footer={<><Action secondary onClick={onClose}>{editable?'Batal':'Tutup detail slot'}</Action>{editable&&<Action disabled={!dirty||!valid} disabledReason={dirty?'Kapasitas harus berupa bilangan bulat dan tidak kurang dari reservasi terpakai.':'Belum ada perubahan kapasitas.'} onClick={save}><Save size={15}/>Simpan kapasitas</Action>}</>}>
    <div className="schedule-slot-form"><div className="schedule-slot-heading"><span><CalendarDays size={21}/></span><div><h3>{scheduleBranchName(slot.branchId)}</h3><p>{formatSlotDay(slot.day,{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · {slot.label} WIB</p></div></div>
      <dl className="schedule-slot-properties"><dt>Ketersediaan</dt><dd><span className="schedule-state"><i style={{background:slotStates[status].color}}/>{slotStates[status].label}</span></dd><dt>Batas pemesanan</dt><dd>{cutoffTime(slot,state.policies.cutoff)} · {state.policies.cutoff} menit sebelum mulai</dd><dt>Sisa kapasitas</dt><dd>{Math.max(0,slot.maxStops-used.stops)} titik · {Math.max(0,slot.maxUnits-used.units)} unit</dd></dl>
      <section className="schedule-current-usage" aria-label="Reservasi terpakai"><CapacityMeter used={used.stops} max={slot.maxStops} label="Titik terpakai"/><CapacityMeter used={used.units} max={slot.maxUnits} label="Unit terpakai"/><p>1 kantong / paket = 1 unit. Bed cover menambah 1 unit.</p></section>
      <section className="schedule-form-section"><div className="schedule-section-heading"><h4>Pemesanan baru</h4>{editable&&<button type="button" className="schedule-row-action" onClick={()=>run(()=>change('Staf',slot.branchId,slot.closed?'Membuka slot':'Menutup slot',slot.id,{slots:state.slots.map(item=>item.id===slot.id?{...item,closed:!item.closed}:item)}),slot.closed?'Slot dibuka. Batas waktu dan kapasitas tetap berlaku.':'Slot ditutup untuk pemesanan baru. Reservasi tetap dipertahankan.')}>{slot.closed?'Buka slot':'Tutup slot'}</button>}</div><p className="schedule-form-hint">{slot.closed?'Slot ditutup untuk pemesanan baru.':'Slot terbuka; pemesanan baru tetap mengikuti kapasitas dan batas waktu.'} {used.stops} reservasi yang tercatat tetap dipertahankan.</p></section>
      {editable&&<section className="schedule-form-section"><div className="schedule-section-heading"><h4>Atur kapasitas</h4><span>Berlaku hanya untuk slot ini</span></div><div className="schedule-capacity-inputs"><Field label="Maksimum titik (1–8)" hint={`Minimal ${minStops} titik sesuai reservasi.`} error={stopsError}><input className={inputClass} type="number" inputMode="numeric" min={minStops} max={8} step={1} value={stops||''} onChange={event=>setStops(Number(event.target.value))}/></Field><Field label="Maksimum unit (1–12)" hint={`Minimal ${minUnits} unit sesuai muatan.`} error={unitsError}><input className={inputClass} type="number" inputMode="numeric" min={minUnits} max={12} step={1} value={units||''} onChange={event=>setUnits(Number(event.target.value))}/></Field></div>{dirty&&valid&&<p className="schedule-change-preview"><Check size={14}/>Setelah disimpan: sisa {stops-used.stops} titik dan {units-used.units} unit.</p>}</section>}
      <section className="schedule-form-section"><div className="schedule-section-heading"><h4>Reservasi pada slot</h4><span>{reservations.length} titik</span></div>{!reservations.length?<p className="schedule-form-hint">Belum ada reservasi pada slot ini.</p>:readOrders?<ul className="schedule-reservations">{reservations.map(order=><li key={order.id}><span className="schedule-reservation-icon"><CalendarDays size={14}/></span><div>{onSelect?<button type="button" onClick={()=>onSelect(order.id)}>{order.code}<ArrowUpRight size={12}/></button>:<strong>{order.code}</strong>}<small>{order.customerName} · {order.stage<=1?'Jemput':'Antar'}</small></div><span>{loadUnits(order)} unit</span></li>)}</ul>:<p className="schedule-form-hint">{reservations.length} reservasi tercatat. Detail pesanan tidak tersedia untuk akses ini.</p>}</section>
    </div>
  </Modal>
}
