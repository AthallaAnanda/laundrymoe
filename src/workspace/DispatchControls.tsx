import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowDownWideNarrow, ArrowUp, Check, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import WorkspacePopover from './WorkspacePopover'

export type DispatchFilters={query:string;status:string;driver:string;day:string}
export const emptyDispatchFilters:DispatchFilters={query:'',status:'',driver:'',day:''}
export type DispatchSort='default'|'code'|'schedule'|'driver'|'customer'
type Option={id:string;label:string}

export default function DispatchControls({filters,onChange,statuses,drivers,sort,onSort,direction,onDirection,count,children,delivery=false}:{
  filters:DispatchFilters;onChange:(value:DispatchFilters)=>void;statuses:Option[];drivers?:Option[];sort:DispatchSort;onSort:(value:DispatchSort)=>void;direction:'asc'|'desc';onDirection:(value:'asc'|'desc')=>void;count:number;children?:ReactNode;delivery?:boolean
}){
  const filterAnchor=useRef<HTMLButtonElement>(null),sortAnchor=useRef<HTMLButtonElement>(null),search=useRef<HTMLInputElement>(null)
  const [filterOpen,setFilterOpen]=useState(false),[sortOpen,setSortOpen]=useState(false)
  const active=[filters.status,filters.driver,filters.day].filter(Boolean).length
  const set=(key:keyof DispatchFilters,value:string)=>onChange({...filters,[key]:value})
  const sortOptions:{id:DispatchSort;label:string}[]=[{id:'default',label:'Urutan bawaan'},{id:'code',label:delivery?'Nomor pesanan':'Nomor rute'},{id:'schedule',label:delivery?'Jadwal pengantaran':'Jadwal rute'},delivery?{id:'customer',label:'Nama pelanggan'}:{id:'driver',label:'Nama driver'}]
  useEffect(()=>{
    const shortcut=(event:KeyboardEvent)=>{if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!(event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,[contenteditable="true"]'))&&!document.querySelector('.ws-modal-layer,.ws-drawer-layer,.ws-popover-layer')){event.preventDefault();search.current?.focus()}}
    document.addEventListener('keydown',shortcut);return()=>document.removeEventListener('keydown',shortcut)
  },[])
  return <>
    <div className="dispatch-toolbar">
      <div className="dispatch-toolbar-primary">{children}</div>
      <div className="dispatch-toolbar-tools">
        <label className="dispatch-search"><Search size={15}/><input ref={search} aria-label={delivery?'Cari pengantaran':'Cari rute'} value={filters.query} placeholder={delivery?'Cari pesanan atau pelanggan':'Cari rute, driver, pesanan'} onChange={event=>set('query',event.target.value)} onKeyDown={event=>{if(event.key==='Escape'){set('query','');event.currentTarget.blur()}}}/>{filters.query?<button type="button" aria-label="Hapus pencarian" onClick={()=>set('query','')}><X size={14}/></button>:<kbd>/</kbd>}</label>
        <button ref={filterAnchor} type="button" className="ws-filter-button" aria-label="Filter" aria-expanded={filterOpen} aria-haspopup="dialog" data-active={!!active} onClick={()=>setFilterOpen(!filterOpen)}><SlidersHorizontal size={14} strokeWidth={2} absoluteStrokeWidth/>Filter{active>0&&<span className="ws-filter-count">{active}</span>}</button>
        <button ref={sortAnchor} type="button" className="ws-filter-button" aria-label="Urutkan rute dan pengantaran" aria-expanded={sortOpen} aria-haspopup="menu" data-active={sort!=='default'} onClick={()=>setSortOpen(!sortOpen)}><ArrowDownWideNarrow size={14} strokeWidth={2} absoluteStrokeWidth/>Urutkan{sort!=='default'&&<span className="ws-filter-count">1</span>}</button>
      </div>
    </div>
    {(active>0||filters.query)&&<div className="dispatch-filter-summary"><span>{count} hasil</span>{filters.status&&<button onClick={()=>set('status','')}>{statuses.find(item=>item.id===filters.status)?.label}<X size={12}/></button>}{filters.driver&&<button onClick={()=>set('driver','')}>{drivers?.find(item=>item.id===filters.driver)?.label}<X size={12}/></button>}{filters.day&&<button onClick={()=>set('day','')}>{filters.day}<X size={12}/></button>}<button onClick={()=>onChange({...emptyDispatchFilters})}>Reset filter</button></div>}
    <WorkspacePopover open={filterOpen} onClose={()=>setFilterOpen(false)} anchor={filterAnchor} title={delivery?'Filter pengantaran':'Filter rute'} width={380}>
      <div className="ws-popover-header"><h2>{delivery?'Filter pengantaran':'Filter rute'}</h2><button className="ws-popover-link" onClick={()=>onChange({...emptyDispatchFilters,query:filters.query})}>Reset</button></div>
      <div className="dispatch-filter-fields">
        <label>Status<select aria-label={delivery?'Filter status pengantaran':'Filter status rute'} value={filters.status} onChange={event=>set('status',event.target.value)}><option value="">Semua status</option>{statuses.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        {drivers&&<label>Driver<select aria-label="Filter driver" value={filters.driver} onChange={event=>set('driver',event.target.value)}><option value="">Semua driver</option>{drivers.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>}
        <label>Tanggal jadwal<input aria-label={delivery?'Tanggal pengantaran':'Tanggal rute'} type="date" value={filters.day} onChange={event=>set('day',event.target.value)}/></label>
      </div>
      <footer className="ws-filter-footer"><span>{count} {delivery?'pengantaran':'rute'} cocok</span><button className="ws-popover-primary" onClick={()=>setFilterOpen(false)}>Selesai</button></footer>
    </WorkspacePopover>
    <WorkspacePopover open={sortOpen} onClose={()=>setSortOpen(false)} anchor={sortAnchor} title="Urutkan rute dan pengantaran" width={270} role="menu">
      <div className="ws-popover-caption">Urutkan berdasarkan</div><div className="ws-sort-options">{sortOptions.map(item=><button key={item.id} role="menuitemradio" aria-checked={sort===item.id} className="ws-sort-option" onClick={()=>{onSort(item.id);if(item.id==='default'){onDirection('asc');setSortOpen(false)}}}><span>{item.label}</span>{sort===item.id&&<Check size={14} className="ws-sort-check"/>}</button>)}</div>
      <div className="ws-popover-rule"/><div className="ws-sort-options">{(['asc','desc'] as const).map(value=><button key={value} role="menuitemradio" aria-checked={direction===value} disabled={sort==='default'} className="ws-sort-option" onClick={()=>{onDirection(value);setSortOpen(false)}}>{value==='asc'?<ArrowUp size={14}/>:<ArrowDown size={14}/>}<span>{value==='asc'?'Menaik':'Menurun'}</span>{direction===value&&<Check size={14} className="ws-sort-check"/>}</button>)}{sort!=='default'&&<button className="ws-sort-option" role="menuitem" onClick={()=>{onSort('default');onDirection('asc');setSortOpen(false)}}><RotateCcw size={14}/>Hapus pengurutan</button>}</div><p className="ws-sort-hint">Berlaku pada tampilan ini. Jadwal yang belum tercatat ditempatkan terakhir.</p>
    </WorkspacePopover>
  </>
}
