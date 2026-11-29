import { useRef, useState } from 'react'
import { ArrowDown, ArrowDownWideNarrow, ArrowUp, CalendarDays, Check, Hash, ListOrdered, RotateCcw, UserRound, Users } from 'lucide-react'
import WorkspacePopover from './WorkspacePopover'
import type { WorkSort, WorkSortDirection } from './WorkSurface'

export type WorkSortControl = { value: WorkSort; direction: WorkSortDirection; onChange: (value:WorkSort)=>void; onDirectionChange:(value:WorkSortDirection)=>void; hint?:string; fields?:WorkSort[] }
const options = [
  { id: 'default', label: 'Urutan bawaan', icon: ListOrdered },
  { id: 'code', label: 'Nomor pesanan', icon: Hash },
  { id: 'customer', label: 'Nama pelanggan', icon: Users },
  { id: 'assignee', label: 'Penanggung jawab', icon: UserRound },
  { id: 'pickup', label: 'Jadwal jemput', icon: CalendarDays },
] as const

export default function WorkSortMenu({ value, direction, onChange, onDirectionChange, hint, fields }: WorkSortControl) {
  const anchor = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return <>
    <button ref={anchor} type="button" className="ws-filter-button" aria-label="Urutkan pekerjaan" aria-haspopup="menu" aria-expanded={open} data-active={value !== 'default'} onClick={()=>setOpen(!open)}><ArrowDownWideNarrow size={14} strokeWidth={2} absoluteStrokeWidth/>Urutkan{value !== 'default'&&<><span className="ws-filter-count">1</span>{direction==='desc'?<ArrowDown size={12}/>:<ArrowUp size={12}/>}</>}</button>
    <WorkspacePopover open={open} onClose={()=>setOpen(false)} anchor={anchor} title="Urutkan pekerjaan" width={260} role="menu">
      <div className="ws-popover-caption">Urutkan berdasarkan</div>
      <div className="ws-sort-options">{options.filter(option=>!fields||fields.includes(option.id)).map(({id,label,icon:Icon})=><button key={id} type="button" className="ws-sort-option" role="menuitemradio" aria-checked={value===id} onClick={()=>{onChange(id);if(id==='default'){onDirectionChange('asc');setOpen(false)}}}><Icon size={15}/><span>{label}</span>{value===id&&<Check size={14} className="ws-sort-check"/>}</button>)}</div>
      <div className="ws-popover-rule"/>
      <div className="ws-popover-caption">Arah pengurutan</div>
      <div className="ws-sort-options">{([['asc','Menaik'],['desc','Menurun']] as const).map(([id,label])=><button key={id} type="button" className="ws-sort-option" role="menuitemradio" aria-checked={direction===id} disabled={value==='default'} onClick={()=>{onDirectionChange(id);setOpen(false)}}>{id==='asc'?<ArrowUp size={15}/>:<ArrowDown size={15}/>}<span>{label}</span>{direction===id&&<Check size={14} className="ws-sort-check"/>}</button>)}</div>
      {value!=='default'&&<><div className="ws-popover-rule"/><div className="ws-sort-options"><button type="button" className="ws-sort-option" role="menuitem" onClick={()=>{onChange('default');onDirectionChange('asc');setOpen(false)}}><RotateCcw size={15}/><span>Hapus pengurutan</span></button></div></>}
      <p className="ws-sort-hint">{hint??'Berlaku di setiap kelompok status.'} Data tanpa nilai ditempatkan terakhir.</p>
    </WorkspacePopover>
  </>
}
