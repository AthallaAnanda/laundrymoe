import { useState } from 'react'
import { Activity } from 'lucide-react'
import { rupiah } from '@laundrymoe/domain/data'
import { can, change, exportCsv, orderTotal, usePrototype } from '@laundrymoe/domain/prototype'
import { Action, Badge, Card, Empty, inputClass, SearchBox, Section } from '@laundrymoe/ui/kit'
import { inScope } from './accessPolicy'
import { BranchSettings, PolicySettings } from './SettingsWorkspace'
export { MasterSettings as MasterPanel } from './SettingsWorkspace'
import type { Run } from './Workspace'

export function OwnerPanel({page,branchId}:{page:string;branchId:string;run:Run}) {
  const state=usePrototype(s=>s)
  const [search,setSearch]=useState('')
  if(page==='branches'||page==='overview')return <BranchSettings branchId={branchId}/>
  if(page==='policies')return <PolicySettings/>
  if(page==='reports') {
    const orders=state.orders.filter(o=>inScope(branchId,o.branchId)&&can('reports.read',o.branchId))
    const finance=orders.filter(o=>can('reports.finance',o.branchId))
    const canExport=branchId==='all'?orders.every(o=>can('reports.export',o.branchId)):can('reports.export',branchId)
    return <><Section title="Laporan layanan" sub="Agregat hanya dari cabang dengan izin laporan." action={canExport&&<Action onClick={()=>exportCsv('laundrymoe-laporan.csv',[['Pesanan','Cabang','Tahap','Total (jika diizinkan)'],...orders.map(o=>[o.code,o.branchId??'',String(o.stage),can('reports.finance',o.branchId)?String(orderTotal(o)):'Dibatasi'])])}>Ekspor CSV</Action>}/><div className="grid gap-4 sm:grid-cols-3"><Card><p className="text-xs text-ink/50">Pesanan tercatat</p><p className="mt-3 text-2xl font-semibold">{orders.length}</p></Card><Card><p className="text-xs text-ink/50">Penyerahan selesai</p><p className="mt-3 text-2xl font-semibold">{orders.filter(o=>o.stage===9).length}</p></Card><Card><p className="text-xs text-ink/50">Cabang dalam laporan</p><p className="mt-3 text-2xl font-semibold">{new Set(orders.map(o=>o.branchId)).size}</p></Card></div>{finance.length>0&&<Card className="mt-4"><p className="text-xs text-ink/50">Pembayaran terverifikasi · cabang dengan izin keuangan</p><p className="mt-3 text-xl font-semibold">{rupiah(finance.filter(o=>o.payment==='paid').reduce((n,o)=>n+orderTotal(o),0))}</p></Card>}</>
  }
  const audit=state.audit.filter(e=>(inScope(branchId,e.branchId)&&can('audit.read',e.branchId)||['*','all','system','unassigned'].includes(e.branchId)&&can('audit.read','*'))&&`${e.actor} ${e.action} ${e.target}`.toLowerCase().includes(search.toLowerCase()))
  return <><Section title="Audit aktivitas" sub="Riwayat tindakan bisnis dan perubahan akses. Tidak dapat dihapus." action={can('audit.export',branchId==='all'?'*':branchId)&&<Action secondary onClick={()=>exportCsv('laundrymoe-audit.csv',[['Waktu','Pelaku','Cabang','Tindakan','Objek'],...audit.map(e=>[e.at,e.actor,e.branchId,e.action,e.target])],'audit.export')}>Ekspor audit</Action>}/><SearchBox value={search} onChange={setSearch} placeholder="Cari pelaku, tindakan atau objek"/><Card className="mt-4">{audit.map(e=><div className="ws-list-row text-xs" key={e.id}><span className="flex-1"><b>{e.action}</b><p className="mt-1 text-ink/50">{e.actor} · {e.target} · {e.branchId}</p></span><time className="text-ink/40">{new Date(e.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})}</time></div>)}{!audit.length&&<Empty title="Belum ada aktivitas dalam cakupan"/>}</Card></>
}

export function SystemPanel({page,run}:{page:string;run:Run}) {
  const state=usePrototype(s=>s)
  const [title,setTitle]=useState(''),[severity,setSeverity]=useState('Sedang')
  if(page==='monitoring')return <><Section title="Monitoring & integrasi" sub="Status kesiapan prototype, bukan healthcheck infrastruktur nyata."/><div className="grid gap-4 sm:grid-cols-2">{[['Frontend','State browser aktif'],['Backend/API','Belum terhubung'],['Pembayaran','Simulasi lokal / kontrak DOKU'],['Media','Foto lokal, belum storage privat'],['Queue / outbox','Belum terhubung'],['RBAC','Permission dan scope lokal aktif']].map(([label,text])=><Card key={label}><Activity size={18} className="text-brand"/><h3 className="mt-3 text-sm font-semibold">{label}</h3><p className="mt-2 text-xs text-ink/60">{text}</p></Card>)}</div></>
  if(page==='incidents')return <><Section title="Insiden sistem"/>{can('incidents.create','*')&&<Card className="mb-4"><div className="flex flex-wrap gap-3"><input aria-label="Judul insiden" className={`${inputClass} flex-1`} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Gangguan yang ditemukan"/><select aria-label="Prioritas insiden" className={`${inputClass} max-w-40`} value={severity} onChange={e=>setSeverity(e.target.value)}>{['Rendah','Sedang','Tinggi','Kritis'].map(s=><option key={s}>{s}</option>)}</select><Action disabled={title.trim().length<5} onClick={()=>run(()=>{change('Staf','*','Mencatat insiden',title,{incidents:[...state.incidents,{id:crypto.randomUUID(),title:title.trim(),severity,status:'open'}]});setTitle('')})}>Catat insiden</Action></div></Card>}<Card>{state.incidents.map(i=><div key={i.id} className="ws-list-row text-xs"><div className="flex-1"><b>{i.title}</b><p className="mt-1 text-ink/50">{i.severity}</p></div><Badge>{i.status}</Badge>{can('incidents.update','*')&&i.status!=='resolved'&&<Action secondary onClick={()=>run(()=>change('Staf','*','Menangani insiden',i.id,{incidents:state.incidents.map(item=>item.id===i.id?{...item,status:i.status==='open'?'investigating':'resolved'}:item)}))}>{i.status==='open'?'Mulai tangani':'Selesaikan'}</Action>}</div>)}{!state.incidents.length&&<Empty title="Belum ada insiden"/>}</Card></>
  const items=page==='recovery'?['Backup terenkripsi tersedia','Media tercakup backup','Restore lingkungan terpisah','RPO/RTO diukur']:['UAT pelanggan','UAT operasional','RBAC / scope cabang','DOKU sandbox','Uji perangkat','Persetujuan pilot']
  return <><Section title={page==='recovery'?'Pemulihan':'Rilis & UAT'} sub="Checklist rencana; centang tidak membuktikan eksekusi infrastruktur."/><Card><div className="space-y-3">{items.map(item=><label key={item} className="flex min-h-12 items-center gap-3 rounded-md border border-ink/10 p-3 text-xs"><input type="checkbox" disabled={!can('readiness.update','*')} checked={!!state.checks[page+item]} onChange={e=>run(()=>change('Staf','*','Memperbarui checklist',item,{checks:{...state.checks,[page+item]:e.target.checked}}))}/>{item}</label>)}</div></Card></>
}
