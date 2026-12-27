import { useId, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Clock3, Package, Search, X, type LucideIcon } from 'lucide-react'
import { services, type Order } from '@laundrymoe/domain/data'
import { pipelineColumns, pipelineOf } from './OperationsBoard'
import type { SidebarEntry } from './SidebarNavigation'
import WorkspacePopover from './WorkspacePopover'
import { matchesWorkSearch } from './workSearch'
import './search.css'

type Result = { key:string; kind:'order'|'module'|'recent'; id:string; label:string; description?:string; status?:string; icon:LucideIcon }
function readHistory(key:string):string[] {
  try { const value:unknown=JSON.parse(sessionStorage.getItem(key)??'[]');return Array.isArray(value)?value.filter((item):item is string=>typeof item==='string'&&item.length<=120).slice(0,6):[] } catch { return [] }
}

export default function WorkspaceSearch({ menus, orders, scopeKey, onClose, onOrder, onModule }: {
  menus: SidebarEntry[]; orders: Order[]; scopeKey:string; onClose:()=>void; onOrder:(id:string)=>void; onModule:(id:string)=>void
}) {
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState<'all'|'order'|'module'>('all')
  const [active,setActive]=useState(0)
  const key=`lm-workspace-search:${scopeKey}`
  const [recent,setRecent]=useState(()=>readHistory(key))
  const input=useRef<HTMLInputElement>(null)
  const list=useRef<HTMLDivElement>(null)
  const id=useId()
  const matchedModules=menus.filter(menu=>matchesWorkSearch(query,[menu.label]))
  const matchedOrders=orders.filter(order=>matchesWorkSearch(query,[order.code,order.customerName,...order.containers?.map(container=>container.code)??[],...order.serviceIds.flatMap(serviceId=>[serviceId,services.find(service=>service.id===serviceId)?.name])]))
  const moduleResults:Result[]=category==='order'?[]:matchedModules.slice(0,query?8:6).map(menu=>({key:`module-${menu.id}`,kind:'module',id:menu.id,label:menu.label,description:'Modul kerja',icon:menu.icon}))
  const orderResults:Result[]=category==='module'?[]:matchedOrders.filter(order=>query||order.stage<9&&!order.cancelled).slice(0,query?12:4).map(order=>({key:`order-${order.id}`,kind:'order',id:order.id,label:order.code,description:`${order.customerName??'Pelanggan'}, ${order.serviceIds.map(serviceId=>services.find(service=>service.id===serviceId)?.name??serviceId).join(', ')}`,status:order.cancelled?'Dibatalkan':pipelineColumns.find(column=>column.id===pipelineOf(order))?.label,icon:Package}))
  const recentResults:Result[]=query||category!=='all'?[]:recent.map((text,index)=>({key:`recent-${index}`,kind:'recent',id:text,label:text,icon:Clock3}))
  const results=[...recentResults,...orderResults,...moduleResults]
  const selected=Math.min(active,Math.max(0,results.length-1))
  const remember=()=>{
    const text=query.trim()
    if(!text)return
    const next=[text,...recent.filter(value=>value!==text)].slice(0,6)
    setRecent(next)
    try {sessionStorage.setItem(key,JSON.stringify(next))}catch{/* Search continues without browser storage. */}
  }
  const select=(result:Result)=>{
    if(result.kind==='recent'){setQuery(result.id);setActive(0);input.current?.focus();return}
    remember();onClose()
    if(result.kind==='order')onOrder(result.id)
    else onModule(result.id)
  }
  useLayoutEffect(()=>{
    list.current?.querySelector<HTMLElement>(`[data-index="${selected}"]`)?.scrollIntoView({block:'nearest'})
  },[selected,query,category])
  const rows=(items:Result[],label:string)=>items.length>0&&<section className="ws-search-section" aria-label={label}>
    <div className="ws-search-section-label"><span>{label}</span>{label==='Pencarian terakhir'&&<button type="button" className="ws-popover-link" onClick={()=>{setRecent([]);try{sessionStorage.removeItem(key)}catch{/* Optional history. */}}}>Hapus riwayat</button>}</div>
    {items.map(result=>{
      const index=results.indexOf(result),Icon=result.icon
      return <button type="button" role="option" id={`${id}-${index}`} key={result.key} data-index={index} aria-selected={selected===index} tabIndex={-1} className="ws-search-result" onMouseMove={()=>setActive(index)} onMouseDown={event=>event.preventDefault()} onClick={()=>select(result)}>
        <span className={`ws-search-result-icon is-${result.kind}`}><Icon size={15}/></span><span className="ws-search-result-copy"><strong>{result.label}</strong>{result.description&&<small>{result.description}</small>}</span>{result.status&&<span className="ws-search-result-status">{result.status}</span>}<ArrowRight size={13} className="ws-search-result-arrow"/>
      </button>
    })}
  </section>
  return <WorkspacePopover open onClose={onClose} placement="search" title="Cari pekerjaan atau modul" width={600} className="ws-global-search-panel">
    <div className="ws-search-entry"><Search size={17}/><input ref={input} data-popover-autofocus role="combobox" aria-label="Cari di workspace" aria-autocomplete="list" aria-expanded="true" aria-controls={`${id}-results`} aria-activedescendant={results.length?`${id}-${selected}`:undefined} placeholder="Cari pesanan, pelanggan, layanan, atau modul…" autoComplete="off" maxLength={120} value={query} onChange={event=>{setQuery(event.target.value);setActive(0)}} onKeyDown={event=>{
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(results.length)setActive((selected+(event.key==='ArrowDown'?1:-1)+results.length)%results.length)}
      if(event.key==='Enter'&&results[selected]){event.preventDefault();select(results[selected])}
    }}/>{query&&<button type="button" aria-label="Bersihkan pencarian global" onClick={()=>{setQuery('');setActive(0);input.current?.focus()}}><X size={14}/></button>}<button type="button" aria-label="Tutup pencarian" className="ws-search-escape" onClick={onClose}>Esc</button></div>
    <div className="ws-search-categories" role="group" aria-label="Jenis hasil pencarian">{([['all','Semua'],['order','Pesanan'],['module','Modul']] as const).map(([value,label])=><button key={value} type="button" aria-pressed={category===value} onClick={()=>{setCategory(value);setActive(0);input.current?.focus()}}>{label}{query&&value!=='all'&&<span>{value==='order'?matchedOrders.length:matchedModules.length}</span>}</button>)}</div>
    <div ref={list} id={`${id}-results`} role="listbox" aria-label="Hasil pencarian workspace" className="ws-search-results">
      {rows(recentResults,'Pencarian terakhir')}{rows(orderResults,query?'Pesanan':'Pesanan aktif')}{rows(moduleResults,'Modul kerja')}
      {!results.length&&<div className="ws-search-empty"><Search size={24}/><strong>Tidak ada hasil yang cocok</strong><p>Coba nomor pesanan, nama pelanggan, atau nama layanan dalam cabang yang Anda akses.</p></div>}
    </div>
    <footer className="ws-search-footer"><span>Dalam akses cabang Anda</span><span><kbd>↑</kbd><kbd>↓</kbd> pilih <kbd>Enter</kbd> buka</span></footer>
  </WorkspacePopover>
}
