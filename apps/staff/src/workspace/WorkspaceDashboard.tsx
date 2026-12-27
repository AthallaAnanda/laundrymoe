import { useState } from 'react'
import { ArrowUpRight, CheckCircle2, ClipboardCheck, Package, Truck, Users, type LucideIcon } from 'lucide-react'
import type { Order } from '@laundrymoe/domain/data'
import { can, canForUser, orderTotal, usePrototype } from '@laundrymoe/domain/prototype'
import { rupiah } from '@laundrymoe/domain/data'
import { eligibleOwners, inScope, isMyOrder } from './accessPolicy'
import { orderAttention, pipelineColumns, pipelineOf } from './OperationsBoard'

export type DashboardModule={id:string;label:string;icon:LucideIcon;group:string}
export default function WorkspaceDashboard({userId,branchId,modules,onNavigate,onOrder,initialQueue='all'}:{userId:string;branchId:string;modules:DashboardModule[];onNavigate:(id:string)=>void;onOrder:(id:string)=>void;initialQueue?:'all'|'mine'|'attention'}) {
  const state=usePrototype(s=>s)
  const [queue,setQueue]=useState(initialQueue)
  const user=state.access.users.find(u=>u.id===userId)
  const orders=state.orders.filter(o=>inScope(branchId,o.branchId)&&canForUser(userId,'orders.read',o.branchId??''))
  const active=orders.filter(o=>o.stage<9&&!o.cancelled&&!o.rejectedPrice)
  const attention=active.filter(o=>orderAttention(o)||!eligibleOwners(state,o).length)
  const mine=active.filter(o=>isMyOrder(o,userId))
  const rows=queue==='mine'?mine:queue==='attention'?attention:active
  const palettes=['mint','blue','pink','lavender','rose','sand']
  const guides=[{id:'intake',title:'Penerimaan & inspeksi',text:'Driver menyerahkan di cabang, lalu petugas mencatat pemeriksaan dan harga final.',icon:Package}, {id:'jobs',title:'Kerjakan & periksa QC',text:'Ikuti langkah berikutnya. QC lulus sebelum dikemas.',icon:ClipboardCheck},{id:'batches',title:'Jemput & antar',text:'Susun rute, cocokkan paket, lalu konfirmasi serah-terima.',icon:Truck}].filter(g=>modules.some(m=>m.id===g.id))
  const titleFor=(o:Order)=>`${o.code}, ${o.customerName??'Pelanggan'}`
  return <div className="ws-home">
    <div className="ws-home-heading"><p>{new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Jakarta'})}</p><h1>Selamat bekerja, {user?.name.split(' ')[0]}</h1><div className="ws-home-week"><span>Hari ini</span><span><CheckCircle2 size={13}/>{active.length} pesanan aktif</span><span><Users size={13}/>{mine.length} tugas saya</span></div></div>
    <div className="ws-home-panels">
      <section className="ws-home-panel ws-home-tasks"><header><span className="ws-home-user-avatar">{user?.name.charAt(0)}</span><h2>Pekerjaan tim</h2><span className="ws-home-panel-count">{active.length}</span></header>
        <div className="ws-home-task-tabs" role="group" aria-label="Antrean beranda">{[['all','Berikutnya',active.length],['mine','Tugas saya',mine.length],['attention','Perlu perhatian',attention.length]].map(([id,label,count])=><button key={id} aria-pressed={queue===id} onClick={()=>setQueue(id as typeof queue)}>{label}<span>{count}</span></button>)}</div>
        <div className="ws-home-task-list">{rows.slice(0,7).map(o=><button key={o.id} aria-label={`Buka ${titleFor(o)}`} onClick={()=>onOrder(o.id)}><span className="ws-check-outline"/><span className="ws-home-task-name"><span className="ws-home-order-code">{o.code}</span><span className="ws-home-order-customer">{o.customerName??'Pelanggan'}</span></span><span className="ws-home-task-tag">{pipelineColumns.find(c=>c.id===pipelineOf(o))?.label}</span>{orderAttention(o)&&<span className="ws-home-attention" title={orderAttention(o)}>!</span>}</button>)}{!rows.length&&<div className="ws-home-empty"><CheckCircle2 size={24}/><p>Antrean ini sudah beres</p><span>Pilih antrean atau cabang lainnya.</span></div>}</div>
        {modules.some(m=>m.id==='pipeline')&&<button className="ws-home-show-more" onClick={()=>onNavigate('pipeline')}>Lihat semua pekerjaan <ArrowUpRight size={13}/></button>}
      </section>
      <section className="ws-home-panel ws-home-modules"><header><h2>Modul kerja</h2><span className="ws-home-panel-count">Sesuai akses</span></header><div className="ws-home-module-grid">{modules.slice(0,8).map(({id,label,icon:Icon},index)=><button key={id} onClick={()=>onNavigate(id)}><span className={`ws-home-module-icon ${palettes[index%palettes.length]}`}><Icon size={21}/></span><span><strong>{label}</strong><small>{id==='pipeline'?`${active.length} pesanan aktif`:id==='intake'?`${active.filter(o=>[3,4].includes(o.stage)&&o.pricing==='estimated'&&o.bagDiscrepancy?.status!=='open').length} siap diperiksa`:id==='jobs'?`${active.filter(o=>o.stage===5).length} pesanan dirawat`:'Buka ruang kerja'}</small></span></button>)}</div>{!modules.length&&<p className="ws-home-empty">Belum ada modul kerja yang dapat diakses.</p>}</section>
    </div>
    {guides.length>0&&<section className="ws-home-panel ws-home-guides"><header><h2>Langkah kerja LaundryMoe</h2><span className="ws-home-panel-count">Satu tim, cucian beres.</span></header><div>{guides.map(({id,title,text,icon:Icon},index)=><button key={id} onClick={()=>onNavigate(id)}><span className={`ws-home-guide-art ${palettes[(index+2)%palettes.length]}`}><Icon size={54} strokeWidth={1}/></span><span className="ws-home-guide-copy"><strong>{title}</strong><small>{text}</small></span></button>)}</div></section>}
    <section className="ws-home-panel ws-home-overview"><header><h2>Perjalanan cabang</h2><span className="ws-home-panel-count">Data dalam cakupan yang diizinkan</span></header><div className="ws-home-stage-grid">{pipelineColumns.filter(c=>c.id!=='done').map(c=><div key={c.id}><span className="ws-dot" style={{background:c.color}}/><span>{c.label}</span><strong>{active.filter(o=>pipelineOf(o)===c.id).length}</strong></div>)}</div></section>
    {orders.some(o=>can('reports.finance',o.branchId))&&<section className="ws-home-panel"><header><h2>Pembayaran terverifikasi</h2><strong>{rupiah(orders.filter(o=>can('reports.finance',o.branchId)&&o.payment==='paid').reduce((n,o)=>n+orderTotal(o),0))}</strong></header></section>}
  </div>
}
