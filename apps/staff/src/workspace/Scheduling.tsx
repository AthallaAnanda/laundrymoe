import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowUpRight, CalendarDays, Clock3, List, LockKeyhole, MapPin, Package, Route } from 'lucide-react'
import { can, dateKey, slotUsage, useAccessContext, usePrototype } from '@laundrymoe/domain/prototype'
import { inScope } from './accessPolicy'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from './WorkspacePageHeader'
import { TableStatus } from './TableDetail'
import { GroupedWorkList } from './WorkSurface'
import ScheduleControls, { emptyScheduleFilters, type ScheduleFilters, type ScheduleSort } from './ScheduleControls'
import SlotCapacityDialog from './SlotCapacityDialog'
import CapacityMeter from './SlotCapacityMeter'
import { cutoffTime, formatSlotDay, scheduleBranchName, shiftSlotDay, slotStates, slotStatus, type CapacityRow } from './slotCapacity'
import type { Run } from './Workspace'
import './scheduling.css'

export function SlotsPanel({branchId,run,onSelect}:{branchId:string;run:Run;onSelect?:(id:string)=>void}){
  const state=usePrototype(value=>value)
  useAccessContext()
  const [view,setView]=useState<'week'|'list'>('week'),[day,setDay]=useState(dateKey()),[filters,setFilters]=useState<ScheduleFilters>({...emptyScheduleFilters})
  const [sort,setSort]=useState<ScheduleSort>('schedule'),[direction,setDirection]=useState<'asc'|'desc'>('asc'),[selectedId,setSelectedId]=useState<string>()
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{const refresh=()=>setNow(Date.now()),timer=setInterval(refresh,30000);window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}},[])
  const scope=state.slots.filter(slot=>inScope(branchId,slot.branchId)&&can('scheduling.read',slot.branchId))
  const days=Array.from({length:view==='week'?7:1},(_,index)=>shiftSlotDay(day,index))
  const range=scope.filter(slot=>days.includes(slot.day)).map(slot=>{const used=slotUsage(slot);return{slot,used,status:slotStatus(slot,used,state.policies.cutoff,now)}})
  const times=[...new Map(scope.slice().sort((a,b)=>a.start-b.start).map(slot=>[String(slot.start),{id:String(slot.start),label:slot.label}])).values()]
  const rows=range.filter(row=>(!filters.status||row.status===filters.status)&&(!filters.time||String(row.slot.start)===filters.time)&&(!filters.query.trim()||[scheduleBranchName(row.slot.branchId),row.slot.label,row.slot.id].join(' ').toLocaleLowerCase('id-ID').includes(filters.query.trim().toLocaleLowerCase('id-ID')))).sort((a,b)=>{
    const chronological=a.slot.day.localeCompare(b.slot.day)||a.slot.start-b.slot.start||scheduleBranchName(a.slot.branchId).localeCompare(scheduleBranchName(b.slot.branchId),'id-ID')
    if(view==='week')return chronological
    const delta=sort==='branch'?scheduleBranchName(a.slot.branchId).localeCompare(scheduleBranchName(b.slot.branchId),'id-ID'):sort==='stops'?a.used.stops/a.slot.maxStops-b.used.stops/b.slot.maxStops:sort==='units'?a.used.units/a.slot.maxUnits-b.used.units/b.slot.maxUnits:chronological
    return (delta||chronological)*(direction==='desc'?-1:1)
  })
  const selected=scope.find(slot=>slot.id===selectedId),hasFilters=Object.values(filters).some(Boolean)
  const total=range.reduce((sum,row)=>({stops:sum.stops+row.used.stops,units:sum.units+row.used.units,maxStops:sum.maxStops+row.slot.maxStops,maxUnits:sum.maxUnits+row.slot.maxUnits}),{stops:0,units:0,maxStops:0,maxUnits:0})
  const columns=[{label:'Slot / cabang',width:'220px'},{label:'Tanggal',width:'150px'},{label:'Titik kunjungan',width:'155px'},{label:'Muatan',width:'155px'},{label:'Batas pemesanan',width:'155px'},{label:'Ketersediaan',width:'175px'},{label:'Tindakan',width:'155px'}]
  function rowView({slot,used,status}:CapacityRow){
    return <tr key={slot.id} data-slot-id={slot.id} data-slot-status={status} data-selected={selectedId===slot.id} onClick={()=>setSelectedId(slot.id)}>
      <td><button type="button" className="ws-list-task schedule-slot-identity" aria-label={`Buka slot ${scheduleBranchName(slot.branchId)} ${slot.day} ${slot.label}`} onClick={event=>{event.stopPropagation();setSelectedId(slot.id)}}><Clock3 size={16}/><span className="ws-list-task-text"><strong>{slot.label} WIB</strong><small>{scheduleBranchName(slot.branchId)}</small></span></button></td>
      <td><span className="ws-list-cell-stack"><span>{formatSlotDay(slot.day,{weekday:'short',day:'numeric',month:'short'})}</span><small className="schedule-muted">{slot.day===dateKey()?'Hari ini':formatSlotDay(slot.day,{year:'numeric'})}</small></span></td>
      <td><CapacityMeter used={used.stops} max={slot.maxStops} label="Titik"/><small className="schedule-muted">{Math.max(0,slot.maxStops-used.stops)} titik tersisa</small></td>
      <td><CapacityMeter used={used.units} max={slot.maxUnits} label="Unit"/><small className="schedule-muted">{Math.max(0,slot.maxUnits-used.units)} unit tersisa</small></td>
      <td><span className="ws-list-cell-stack"><span>{cutoffTime(slot,state.policies.cutoff)}</span><small className="schedule-muted">{state.policies.cutoff} menit sebelum mulai</small></span></td>
      <td><TableStatus tone={status==='available'?'green':status==='near'?'amber':status==='full'?'rose':'neutral'}>{slotStates[status].label}</TableStatus></td>
      <td><button type="button" className="schedule-row-action" onClick={event=>{event.stopPropagation();setSelectedId(slot.id)}}>{can('scheduling.update',slot.branchId)?'Kelola slot':'Lihat slot'}<ArrowUpRight size={14}/></button></td>
    </tr>
  }
  return <section className="ws-workspace ws-scheduling-workspace">
    <WorkspacePageHeader title="Jadwal & kapasitas" subtitle={`Slot jemput dan antar dengan batas pemesanan ${state.policies.cutoff} menit sebelum mulai`} icon={CalendarDays}/>
    <div className="ws-project-viewbar"><div className="schedule-view-tabs" role="group" aria-label="Tampilan jadwal dan kapasitas"><button aria-pressed={view==='week'} onClick={()=>setView('week')}><CalendarDays size={15}/>Pekan</button><button aria-pressed={view==='list'} onClick={()=>setView('list')}><List size={15}/>Daftar harian</button></div><span className="schedule-view-caption">Waktu Indonesia Barat (WIB)</span></div>
    <ScheduleControls day={day} onDay={setDay} week={view==='week'} filters={filters} onChange={setFilters} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection} count={rows.length} times={times}/>
    <div className="schedule-overview" aria-label="Ringkasan kapasitas periode"><div><CalendarDays size={15}/><span><strong>{range.length}</strong> slot pada periode</span></div><div><Route size={15}/><span><strong>{total.stops}</strong><small> / {total.maxStops}</small> titik terpakai</span></div><div><Package size={15}/><span><strong>{total.units}</strong><small> / {total.maxUnits}</small> unit muatan</span></div><div><LockKeyhole size={15}/><span><strong>{range.filter(row=>['full','closed','cutoff'].includes(row.status)).length}</strong> tidak menerima baru</span></div></div>
    {rows.length?view==='week'?<div className="schedule-calendar-scroll" role="region" aria-label="Kalender kapasitas pekan" tabIndex={0}><div className="schedule-calendar-grid">{days.map(date=>{const items=rows.filter(row=>row.slot.day===date),today=date===dateKey();return <section className="schedule-calendar-day" key={date} data-today={today} aria-label={formatSlotDay(date,{weekday:'long',day:'numeric',month:'long'})}><header><button type="button" aria-label={`Lihat daftar slot ${date}`} onClick={()=>{setDay(date);setView('list')}}><span>{formatSlotDay(date,{weekday:'short'})}</span><strong>{formatSlotDay(date,{day:'numeric'})}</strong><small>{today?'Hari ini':formatSlotDay(date,{month:'short'})}</small></button><span>{items.length} slot</span></header><div className="schedule-calendar-events">{items.map(({slot,used,status})=><button type="button" key={slot.id} className="schedule-calendar-event" data-slot-id={slot.id} data-slot-status={status} data-selected={selectedId===slot.id} aria-label={`Buka slot ${scheduleBranchName(slot.branchId)} ${slot.day} ${slot.label}`} onClick={()=>setSelectedId(slot.id)} style={{'--slot-color':slotStates[status].color} as CSSProperties}><span className="schedule-event-heading"><Clock3 size={12}/><strong>{slot.label}</strong></span>{branchId==='all'&&<span className="schedule-event-branch"><MapPin size={11}/>{scheduleBranchName(slot.branchId)}</span>}<span className="schedule-event-status"><i/>{slotStates[status].label}</span><CapacityMeter used={used.stops} max={slot.maxStops} label="Titik"/><CapacityMeter used={used.units} max={slot.maxUnits} label="Unit"/></button>)}{!items.length&&<p className="schedule-day-empty">{hasFilters?'Tidak ada yang cocok':'Tidak ada slot tercatat'}</p>}</div></section>})}</div></div>:<GroupedWorkList label="Daftar jadwal dan kapasitas" columns={columns} grouped={false} groups={[{id:'slots',label:'Slot',color:'#78a995',items:rows}]} renderRow={rowView}/>:<div className="schedule-empty"><CalendarDays size={28}/><h2>{hasFilters?'Tidak ada slot yang cocok':'Belum ada slot pada periode ini'}</h2><p>{hasFilters?'Sesuaikan filter ketersediaan, jam, atau kata pencarian.':'Pilih tanggal lain untuk melihat jadwal yang tercatat pada cabang ini.'}</p><Action secondary onClick={()=>{setFilters({...emptyScheduleFilters});if(!hasFilters)setDay(dateKey())}}>{hasFilters?'Reset filter':'Kembali ke hari ini'}</Action></div>}
    <footer className="schedule-footer"><span>{rows.length} slot ditampilkan untuk {view==='week'?'7 hari mulai tanggal pilihan':'tanggal pilihan'}</span><span>Menutup slot tidak menghapus reservasi</span></footer>
    <ModalPresence>{selected&&<SlotCapacityDialog key={selected.id} slot={selected} run={run} now={now} onClose={()=>setSelectedId(undefined)} onSelect={onSelect?id=>{setSelectedId(undefined);onSelect(id)}:undefined}/>}</ModalPresence>
  </section>
}
