import { useEffect, useId, useRef, useState } from 'react'
import { CheckCircle2, Filter, Plus, Search, X } from 'lucide-react'
import type { Order } from '@laundrymoe/domain/data'
import { services } from '@laundrymoe/domain/data'
import { activeStaff, can, getAccessibleBranches, usePrototype } from '@laundrymoe/domain/prototype'
import { isMyOrder, userName } from './accessPolicy'
import WorkspacePopover from './WorkspacePopover'
import WorkSortMenu, { type WorkSortControl } from './WorkSortMenu'
import { matchesWorkSearch } from './workSearch'

export type Filters={query:string;quick:'all'|'mine'|'attention';status:string;service:string;assignee:string;from:string;to:string;method:string;payment:string}
const defaults:Filters={query:'',quick:'all',status:'',service:'',assignee:'',from:'',to:'',method:'',payment:''}
export function useWorkFilters() {
  const [filters,setFilters]=useState<Filters>({...defaults})
  return {filters,setFilters,reset:()=>setFilters({...defaults})}
}
export function matchWorkFilters(order:Order,filters:Filters,status:string,attention:boolean,assignedTo?:string) {
  const actor=activeStaff()?.id
  const date=order.pickupAt&&Number.isFinite(Date.parse(order.pickupAt))?new Date(order.pickupAt).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'}):(/^\d{4}-\d{2}-\d{2}/.test(order.createdAt)?order.createdAt.slice(0,10):'')
  return matchesWorkSearch(filters.query,[order.code,order.customerName,...order.containers?.map(c=>c.code)??[],...order.serviceIds.flatMap(id=>[id,services.find(service=>service.id===id)?.name])])
    &&(filters.quick!=='mine'||(assignedTo?assignedTo===actor:isMyOrder(order,actor)))
    &&(filters.quick!=='attention'||attention)
    &&(!filters.status||filters.status===status)
    &&(!filters.service||order.serviceIds.includes(filters.service))
    &&(!filters.assignee||(assignedTo?assignedTo===filters.assignee:order.assignedCourier===filters.assignee||order.jobs?.some(j=>j.assignedTo===filters.assignee)))
    &&(!filters.from||!!date&&date>=filters.from)&&(!filters.to||!!date&&date<=filters.to)
    &&(!filters.method||order.returnMethod===filters.method)
    &&(!filters.payment||!can('payments.read',order.branchId)||order.payment===filters.payment)
}
export type WorkFilterRule = 'status' | 'service' | 'assignee' | 'method' | 'date' | 'payment'
type Rule = WorkFilterRule
const ruleNames:Record<Rule,string>={status:'Status',service:'Layanan',assignee:'Penanggung jawab',method:'Metode penyerahan',date:'Tanggal jemput',payment:'Pembayaran'}
type Props={value:Filters;onChange:(value:Filters)=>void;onReset:()=>void;statuses:{id:string;label:string}[];count:number;branchId:string;production?:boolean;completion?:{checked:boolean;onChange:(checked:boolean)=>void;label?:string};sort?:WorkSortControl;allowedRules?:WorkFilterRule[];quickOptions?:{id:Filters['quick'];label:string}[]}
export default function WorkFilters({value,onChange,onReset,statuses,count,branchId,completion,sort,allowedRules,quickOptions}:Props) {
  const state=usePrototype(s=>s)
  const [open,setOpen]=useState(false)
  const [searchExpanded,setSearchExpanded]=useState(!!value.query)
  const [rules,setRules]=useState<Rule[]>(['status','service'])
  const anchor=useRef<HTMLButtonElement>(null)
  const searchButton=useRef<HTMLButtonElement>(null)
  const searchInput=useRef<HTMLInputElement>(null)
  const id=useId()
  const patch=(key:keyof Filters,newValue:string)=>onChange({...value,[key]:newValue})
  const financial=branchId!=='all'&&can('payments.read',branchId)
  const allRules=(Object.keys(ruleNames) as Rule[]).filter(rule=>(!allowedRules||allowedRules.includes(rule))&&(rule!=='payment'||financial))
  const quick=quickOptions??[{id:'all',label:'Semua'},{id:'mine',label:'Tugas saya'},{id:'attention',label:'Butuh perhatian'}]
  const chips=[
    ...(value.status?[{key:'status',label:statuses.find(s=>s.id===value.status)?.label??value.status}]:[]),
    ...(value.service?[{key:'service',label:services.find(s=>s.id===value.service)?.name??value.service}]:[]),
    ...(value.assignee?[{key:'assignee',label:userName(state,value.assignee)}]:[]),
    ...(value.from?[{key:'from',label:`Dari ${value.from}`}]:[]),...(value.to?[{key:'to',label:`Sampai ${value.to}`}]:[]),
    ...(value.method?[{key:'method',label:value.method==='branch'?'Ambil di cabang':'Diantar'}]:[]),
    ...(value.payment&&financial?[{key:'payment',label:value.payment==='paid'?'Lunas':value.payment==='pending'?'Pending':'Belum lunas'}]:[]),
    ...(completion?.checked?[{key:'completion',label:completion.label??'Pesanan selesai'}]:[]),
  ]
  const reset=()=>{onReset();completion?.onChange(false);setRules(['status','service'])}
  const scope=branchId==='all'?getAccessibleBranches():[branchId]
  const workers=state.access.users.filter(user=>user.active&&state.access.assignments.some(a=>a.userId===user.id&&a.active&&state.access.roles.some(r=>r.id===a.roleId&&r.active)&&(a.branchIds.includes('*')||scope.some(id=>a.branchIds.includes(id)))))
  const expandSearch=()=>{setSearchExpanded(true);requestAnimationFrame(()=>searchInput.current?.focus())}
  useEffect(()=>{
    const key=(event:KeyboardEvent)=>{
      if(event.key!=='/'||event.ctrlKey||event.metaKey||event.altKey||event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,[contenteditable="true"]')||document.querySelector('.ws-modal-layer,.ws-popover-layer,.ws-drawer-layer'))return
      event.preventDefault();setSearchExpanded(true);requestAnimationFrame(()=>searchInput.current?.focus())
    }
    document.addEventListener('keydown',key)
    return()=>document.removeEventListener('keydown',key)
  },[])
  const openFilters=()=>{
    setRules(previous=>[...new Set([...previous,...allRules.filter(rule=>rule==='date'?!!(value.from||value.to):!!value[rule])])])
    setOpen(true)
  }
  const removeRule=(rule:Rule)=>{
    onChange(rule==='date'?{...value,from:'',to:''}:{...value,[rule]:''})
    setRules(previous=>previous.filter(item=>item!==rule))
  }
  const invalidRange=!!value.from&&!!value.to&&value.from>value.to
  const quickFilters=<div className="ws-filter-quick">{quick.map(({id:key,label})=><button type="button" key={key} aria-pressed={value.quick===key} onClick={()=>patch('quick',key)}>{label}</button>)}</div>
  const selectRule=(rule:Exclude<Rule,'date'>)=>{
    const options=rule==='status'?statuses.map(status=>({value:status.id,label:status.label})):rule==='service'?services.map(service=>({value:service.id,label:service.name})):rule==='assignee'?workers.map(user=>({value:user.id,label:user.name})):rule==='method'?[{value:'branch',label:'Ambil di cabang'},{value:'delivery',label:'Diantar'}]:[{value:'paid',label:'Lunas'},{value:'unpaid',label:'Belum lunas'},{value:'pending',label:'Pending'}]
    return <select id={`${id}-${rule}`} aria-label={ruleNames[rule]} value={value[rule]} onChange={event=>patch(rule,event.target.value)}><option value="">Semua {ruleNames[rule].toLocaleLowerCase('id-ID')}</option>{options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>
  }
  return <>
    <div className="ws-filter-toolbar">
      <div className="ws-quick-filters" role="group" aria-label="Filter cepat pekerjaan">{quick.map(({id,label})=><button key={id} aria-pressed={value.quick===id} onClick={()=>patch('quick',id)}>{label}</button>)}</div>
      <div className="ws-filter-tools flex min-w-0 flex-wrap items-center gap-2">
        <div className="ws-project-search"><button ref={searchButton} type="button" className="ws-filter-button" hidden={searchExpanded} aria-label="Cari dalam tampilan" title="Cari dalam tampilan (/)" onClick={expandSearch}><Search size={15}/></button>{searchExpanded&&<label className="ws-project-search-input"><Search size={14}/><input ref={searchInput} aria-label="Cari pesanan, pelanggan atau label" placeholder="Cari pesanan, pelanggan, layanan…" maxLength={120} value={value.query} onChange={event=>patch('query',event.target.value)} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();patch('query','');setSearchExpanded(false);requestAnimationFrame(()=>searchButton.current?.focus())}}}/><button type="button" aria-label="Bersihkan pencarian tampilan" onClick={()=>{patch('query','');searchInput.current?.focus()}}><X size={13}/></button></label>}</div>
        <button ref={anchor} type="button" className="ws-filter-button" aria-expanded={open} aria-haspopup="dialog" data-active={chips.length>0||value.quick!=='all'} onClick={openFilters}><Filter size={15} strokeWidth={2} absoluteStrokeWidth/>Filter{chips.length>0&&<span className="ws-filter-count">{chips.length}</span>}</button>
        {sort&&<WorkSortMenu {...sort}/>}
        {completion&&<button type="button" className="ws-filter-button" aria-label={`Tampilkan ${(completion.label??'pesanan selesai').toLocaleLowerCase('id-ID')}`} aria-pressed={completion.checked} onClick={()=>completion.onChange(!completion.checked)}><CheckCircle2 size={14}/>{completion.label??'Pesanan selesai'}</button>}
      </div>
    </div>
    <div className="ws-filter-summary" data-active={!!(chips.length||value.query||value.quick!=='all')} aria-live="polite">
      <span className="ws-result-count">{count} hasil</span>{value.query&&<button aria-label="Hapus filter pencarian" onClick={()=>patch('query','')}><Search size={12}/>{value.query}<X size={12}/></button>}{chips.map(chip=><button key={chip.key} aria-label={`Hapus filter ${chip.label}`} onClick={()=>chip.key==='completion'?completion?.onChange(false):patch(chip.key as keyof Filters,'')}>{chip.label}<X size={12}/></button>)}{(chips.length>0||value.query||value.quick!=='all')&&<button onClick={reset}>Reset filter</button>}
    </div>
    <WorkspacePopover open={open} onClose={()=>setOpen(false)} anchor={anchor} title="Filter pekerjaan" width={500}>
      <header className="ws-popover-header"><h2>Filter pekerjaan</h2><button type="button" className="ws-popover-link" onClick={reset}>Hapus semua</button></header>
      <div className="ws-popover-caption">Filter cepat</div>{quickFilters}
      <div className="ws-popover-caption">Kondisi</div>
      <div className="ws-filter-rules">{rules.filter(rule=>allRules.includes(rule)).map(rule=><div className="ws-filter-rule" key={rule}><label htmlFor={`${id}-${rule}`}>{ruleNames[rule]}</label>{rule==='date'?<div className="ws-filter-date-range"><input id={`${id}-date`} type="date" aria-label="Tanggal jemput: dari" value={value.from} max={value.to||undefined} onChange={event=>patch('from',event.target.value)}/><input type="date" aria-label="Tanggal jemput: sampai" value={value.to} min={value.from||undefined} onChange={event=>patch('to',event.target.value)}/></div>:selectRule(rule)}<button type="button" aria-label={`Hapus kondisi ${ruleNames[rule]}`} onClick={()=>removeRule(rule)}><X size={14}/></button></div>)}</div>
      {allRules.some(rule=>!rules.includes(rule))&&<div className="ws-filter-add"><Plus size={14}/><select aria-label="Tambah filter" value="" onChange={event=>{const rule=event.target.value as Rule;if(rule)setRules(previous=>[...previous,rule])}}><option value="">Tambah filter</option>{allRules.filter(rule=>!rules.includes(rule)).map(rule=><option key={rule} value={rule}>{ruleNames[rule]}</option>)}</select></div>}
      {invalidRange&&<p role="alert" className="ws-filter-error">Tanggal awal tidak boleh melewati tanggal akhir.</p>}
      <footer className="ws-filter-footer"><span>Dalam akses cabang Anda</span><button type="button" className="ws-popover-primary" disabled={invalidRange} onClick={()=>setOpen(false)}>Lihat {count} hasil</button></footer>
    </WorkspacePopover>
  </>
}
