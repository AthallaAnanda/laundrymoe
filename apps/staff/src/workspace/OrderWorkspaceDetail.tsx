import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Check, Copy, Maximize2, Minimize2, Package, PanelRightClose } from 'lucide-react'
import { deliveryLost, rupiah, services, type Order } from '@laundrymoe/domain/data'
import { acceptFailedDeliveryReturn, can, completeBranchHandover, dayLabel, interruptPickupVisit, orderTotal, recallDeliveryRelease, receiveUnconfirmedCourierReturn, releaseForDelivery, slotAvailable, usePrototype, type Role } from '@laundrymoe/domain/prototype'
import { loadUnits } from '@laundrymoe/domain/workflow'
import { custodyLabel, getOrderContainers, productionLabels } from '@laundrymoe/domain/operations'
import { branches } from '@laundrymoe/domain/store'
import { canScheduleDelivery } from '@laundrymoe/domain/paymentPolicy'
import { Action, Badge, Field, inputClass } from '@laundrymoe/ui/kit'
import OrderExceptions from './OrderExceptions'
import OrderTicket from './OrderTicket'
import { orderAttention, pipelineColumns, pipelineOf } from './OperationsBoard'
import { eligibleOwners, inScope, userName } from './accessPolicy'
import type { Run } from './Workspace'
import { lockWorkspaceSurface } from '@laundrymoe/ui/WorkspaceDialog'
import './detail-panel.css'

const handoffNames = { pickup: 'Dijemput dari pelanggan', intake: 'Diterima di cabang', dispatch: 'Diserahkan kepada kurir', failed_return: 'Diterima kembali di cabang', delivery: 'Diterima pelanggan', branch_handover: 'Diambil di cabang' }
export default function OrderWorkspaceDetail({ orderId, branchId, role, run, onClose, onNavigate, highlight, open = true, onExited }: { orderId: string; branchId: string; role: Role; run: Run; onClose: () => void; onNavigate: (page: string) => void; highlight?: string; open?:boolean; onExited?: () => void }) {
  const state = usePrototype(s => s)
  const order = state.orders.find(o => o.id === orderId && inScope(branchId,o.branchId) && can('orders.read',o.branchId))
  const [count, setCount] = useState(order?.packageCount ?? 1)
  const [recipient, setRecipient] = useState('')
  const [proof, setProof] = useState('')
  const [note, setNote] = useState('')
  const [retrySlot,setRetrySlot]=useState('')
  const [error, setError] = useState('')
  const [narrow,setNarrow]=useState(()=>window.matchMedia('(max-width:1100px)').matches)
  const [expanded,setExpanded]=useState(false)
  const [tab,setTab]=useState<'detail'|'history'>('detail')
  const [copied,setCopied]=useState(false)
  const modal=narrow||expanded
  const dialog = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const shown=useRef(open)
  shown.current=open
  const exit=useRef(onExited)
  exit.current=onExited
  useLayoutEffect(()=>{
    const panel=dialog.current
    if(open||!panel)return
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){exit.current?.();return}
    panel.inert=true
    const animations=panel.getAnimations().filter(animation=>animation.playState!=='finished')
    if(!animations.length){exit.current?.();return}
    let closing=true
    void Promise.allSettled(animations.map(animation=>animation.finished)).then(()=>{if(closing)exit.current?.()})
    return()=>{closing=false;panel.inert=false}
  },[open])
  useEffect(()=>{
    const media=window.matchMedia('(max-width:1100px)')
    const changed=()=>setNarrow(media.matches)
    media.addEventListener('change',changed)
    return()=>media.removeEventListener('change',changed)
  },[])
  useEffect(() => {
    const result = (event: Event) => setError((event as CustomEvent<{error:string}>).detail.error)
    window.addEventListener('workspace-result', result)
    return () => window.removeEventListener('workspace-result', result)
  }, [])
  useLayoutEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null
    closeButton.current?.focus({preventScroll:true})
    document.documentElement.dataset.workspaceDetail='open'
    return()=>{
      delete document.documentElement.dataset.workspaceDetail
      requestAnimationFrame(()=>{if(!document.querySelector('.ws-drawer')&&previous?.isConnected&&!previous.closest('[inert]'))previous.focus({preventScroll:true})})
    }
  },[])
  useLayoutEffect(()=>{
    document.documentElement.dataset.workspaceDetailExpanded=String(expanded)
    return()=>{delete document.documentElement.dataset.workspaceDetailExpanded}
  },[expanded])
  useLayoutEffect(()=>{
    if(!modal)return
    const releaseBody=lockWorkspaceSurface(document.body,false)
    const root=document.querySelector<HTMLElement>('#root')
    const releaseRoot=root?lockWorkspaceSurface(root,true):()=>{}
    return()=>{releaseRoot();releaseBody()}
  },[modal])
  useEffect(()=>{
    if(!copied)return
    const timer=setTimeout(()=>setCopied(false),2000)
    return()=>clearTimeout(timer)
  },[copied])
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (!shown.current||event.defaultPrevented||document.querySelector('.ws-modal-layer,.ws-popover-layer')) return
      if (event.key === 'Escape') { event.preventDefault(); close.current(); return }
      if (!modal||event.key !== 'Tab') return
      const elements = [...dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]') ?? []].filter(e => e.getClientRects().length)
      const first = elements[0], last = elements.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [modal])
  const go = (page: string) => { onClose(); onNavigate(page) }
  const copyCode = async () => {
    if(!order)return
    try { await navigator.clipboard.writeText(order.code); setCopied(true) }
    catch { setError('Nomor pesanan belum dapat disalin. Salin dari judul detail.') }
  }
  function branchHandover(current: Order) {
    if (count !== current.packageCount || !recipient.trim() || !proof.trim()) throw new Error('Cocokkan jumlah paket, isi nama penerima dan bukti penyerahan.')
    completeBranchHandover(current.id, { bags: count, recipient: recipient.trim(), proof: proof.trim() })
  }
  const authorize=(permission:string)=>!!order&&can(permission,order.branchId)
  const canAct=authorize('handover.release')||authorize('handover.return')||authorize('handover.branch')
  const packages = order ? getOrderContainers(order, 'package') : []
  const returning = authorize('handover.return') && order?.delivery?.status === 'failed' && order.custody?.holder === 'courier'
  const activeRoute=order&&state.batches.find(b=>!b.cancelled&&b.locked&&b.courier===order.assignedCourier&&b.orderIds.includes(order.id)&&!b.completedOrderIds?.includes(order.id))
  const runningReturn=authorize('handover.return')&&order&&[7,8].includes(order.stage)&&order.custody?.holder==='courier'&&activeRoute?.departed
  const interruptedPickup=authorize('scheduling.pickup')&&order&&order.stage<=1&&!order.pickupFailure&&order.custody?.holder==='customer'&&!!activeRoute
  const recalling = authorize('handover.return') && order?.stage === 7 && order.custody?.holder === 'courier' && state.batches.some(batch => batch.orderIds.includes(order.id) && !batch.completedOrderIds?.includes(order.id) && batch.locked && !batch.departed)
  const releasing = authorize('handover.release') && order?.stage === 7 && order.custody?.holder === 'branch'
  const branchPickup = authorize('handover.branch') && order?.stage === 6 && order.custody?.holder === 'branch' && (order.returnMethod === 'branch' || deliveryLost(order))
  const createdCaption=order&&/^\d{4}-\d{2}-\d{2}T/.test(order.createdAt)&&Number.isFinite(Date.parse(order.createdAt))?new Date(order.createdAt).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':order?.createdAt
  const activity=state.audit.filter(event=>event.target===order?.code||event.target===order?.id).slice(0,30)
  return createPortal(<div className="workspace-theme ws-drawer-layer" data-modal={modal} data-expanded={expanded} data-tab={tab} data-state={open?'open':'closing'}><button type="button" className="ws-drawer-backdrop" aria-label="Tutup detail pesanan" tabIndex={-1} onClick={open?onClose:undefined} /><div ref={dialog} className="ws-drawer" role="dialog" aria-modal={modal} aria-labelledby="ws-order-title" tabIndex={-1}>
    <header className="ws-drawer-header"><div className="ws-detail-breadcrumb"><Package size={14}/><span>{copied?'Nomor pesanan disalin':order?.code??'Detail pesanan'}</span></div><div className="ws-detail-tools"><button type="button" aria-label="Salin nomor pesanan" title="Salin nomor pesanan" disabled={!order} onClick={copyCode}>{copied?<Check size={16}/>:<Copy size={16}/>}</button><button type="button" aria-label={expanded?'Kecilkan panel detail':'Perbesar panel detail'} title={expanded?'Kecilkan panel detail':'Perbesar panel detail'} onClick={()=>setExpanded(value=>!value)}>{expanded?<Minimize2 size={16}/>:<Maximize2 size={16}/>}</button><button type="button" ref={closeButton} aria-label="Tutup detail" title="Tutup detail" onClick={onClose}><PanelRightClose size={18}/></button></div></header>
    <div className="ws-detail-tabs" role="group" aria-label="Tampilan detail pesanan"><button type="button" aria-pressed={tab==='detail'} onClick={()=>setTab('detail')}>Detail</button><button type="button" aria-pressed={tab==='history'} onClick={()=>setTab('history')}>Riwayat</button></div>
    <div className="ws-drawer-content" onChange={() => setError('')}>{error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">{error}</p>}{!order ? <p role="alert">Pesanan tidak ditemukan atau berada di luar cabang aktif.</p> : <>
      <div className="ws-detail-title"><h2 id="ws-order-title">{order.code}</h2><p>{order.customerName??'Pelanggan'}</p><Badge tone={order.cancelled?'neutral':order.stage===9?'green':'red'}>{order.cancelled?'Dibatalkan':pipelineColumns.find(c=>c.id===pipelineOf(order))?.label}</Badge></div>
      <p className="mt-2 text-xs text-ink/50">{branches.find(b => b.id === order.branchId)?.name} · {createdCaption}</p>
      <div className="ws-order-details">
      <div className="ws-detail-properties"><div className="ws-property"><span>Staf langkah berikutnya</span><span>{order.stage===9?'Selesai':eligibleOwners(state,order).map(u=>u.name).join(', ')||'Belum ada staf berizin'}</span></div><div className="ws-property"><span>Posisi barang</span><span>{custodyLabel(order)}</span></div><div className="ws-property"><span>Driver ditugaskan</span><span>{userName(state,order.assignedCourier)}</span></div><div className="ws-property"><span>Jadwal jemput</span><span>{order.pickupSlot}</span></div><div className="ws-property"><span>Metode penyerahan</span><span>{order.returnMethod==='branch'?'Ambil di cabang':'Diantar ke alamat'}</span></div><div className="ws-property"><span>Lokasi simpan</span><span>{order.storageLocation ?? 'Belum dicatat'}</span></div>{authorize('payments.read')&&<div className="ws-property"><span>Pembayaran</span><span><Badge tone={order.payment === 'paid' ? 'green' : 'amber'}>{order.payment === 'paid' ? 'Lunas' : order.payment === 'pending' ? 'Pending' : 'Belum lunas'}</Badge></span></div>}</div>
      {orderAttention(order) && <p className="mt-4 rounded-lg border border-amber-100 bg-amber-50 p-3 text-xs text-amber-900">{orderAttention(order)}</p>}
      {(authorize('intake.resolve')||authorize('scheduling.pickup')||authorize('qc.approve_rework'))&&<div className="mt-4"><OrderExceptions key={order.id} order={order} run={run} /></div>}
      {!order.cancelled && <section className="ws-detail-section"><h3>Langkah berikutnya</h3>
        {authorize('dispatch.create')&&order.stage<=1&&!order.pickupFailure&&<Action onClick={()=>go('batches')}>Atur rute penjemputan <ArrowUpRight size={15}/></Action>}
        {(order.stage===2&&(authorize('intake.read')||authorize('inspection.read'))||order.stage>=3&&order.stage<5&&authorize('inspection.read')||order.stage===5&&authorize('production.read'))&&<Action onClick={()=>go(order.stage<5?'intake':'jobs')}>{order.stage<5?'Buka penerimaan & inspeksi':'Buka produksi'} <ArrowUpRight size={15}/></Action>}
        {authorize('scheduling.delivery')&&order.stage===6&&!returning&&canScheduleDelivery(order)&&<Action onClick={()=>go('batches')}>Jadwalkan pengantaran <ArrowUpRight size={15}/></Action>}
        {interruptedPickup&&<div className="my-4 space-y-3 rounded-lg border border-amber-100 bg-amber-50 p-3"><p className="text-xs">Jika driver tidak dapat melanjutkan, hentikan kunjungan yang belum mengambil barang dan pilih jadwal baru. Barang harus masih pada pelanggan.</p><Field label="Jadwal jemput pengganti"><select className={inputClass} value={retrySlot} onChange={e=>setRetrySlot(e.target.value)}><option value="">Pilih slot tersedia</option>{state.slots.filter(s=>s.branchId===order.branchId&&slotAvailable(s,loadUnits(order),order.id)).map(s=><option key={s.id} value={s.id}>{dayLabel(s.day)}, {s.label}</option>)}</select></Field><Field label="Alasan penghentian kunjungan"><textarea className={inputClass} rows={2} value={note} onChange={e=>setNote(e.target.value)}/></Field><Action disabled={!retrySlot||note.trim().length<3} onClick={()=>run(()=>interruptPickupVisit(order.id,retrySlot,note.trim()))}>Atur ulang & lepaskan kunjungan lama</Action></div>}
        {canAct && (returning || recalling || runningReturn || releasing || branchPickup) && <div className="space-y-3">
          <p className="text-xs text-ink/60">{runningReturn?'Pastikan seluruh paket benar-benar tiba kembali. Penerimaan menutup kunjungan dengan alasan, bukan menyatakan pengantaran berhasil.':returning || recalling ? 'Hitung seluruh paket yang dibawa kembali oleh kurir.' : releasing ? 'Cocokkan seluruh paket dengan rute kurir yang sudah dikunci.' : 'Pastikan pembayaran lunas dan identitas penerima sesuai.'}</p>
          <Field label={`Jumlah paket ${returning||runningReturn||recalling ? 'diterima kembali' : 'diserahkan'}`}><input type="number" min={1} max={50} step={1} inputMode="numeric" className={inputClass} value={count || ''} onChange={e => setCount(Number(e.target.value))} /></Field>
          {branchPickup ? <><Field label="Nama penerima"><input className={inputClass} value={recipient} onChange={e => setRecipient(e.target.value)} /></Field><Field label="Bukti penyerahan"><input className={inputClass} value={proof} onChange={e => setProof(e.target.value)} placeholder="Referensi foto / bukti serah terima" /></Field></> : (returning || recalling || runningReturn) && <Field label={runningReturn?'Alasan pengembalian dari rute berjalan':recalling ? 'Alasan menarik kembali paket (wajib)' : 'Catatan penerimaan (opsional)'}><input className={inputClass} value={note} onChange={e => setNote(e.target.value)} /></Field>}
          <Action disabled={count !== packages.length || recalling && !note.trim() || runningReturn&&note.trim().length<3 || branchPickup && (order.payment !== 'paid' || !recipient.trim() || !proof.trim())} disabledReason="Cocokkan jumlah paket dan lengkapi persyaratan penyerahan." onClick={() => run(() => { if(runningReturn)receiveUnconfirmedCourierReturn(order.id,count,note.trim());else if (returning) acceptFailedDeliveryReturn(order.id, count, note); else if (recalling) recallDeliveryRelease(order.id, count, note.trim()); else if (releasing) releaseForDelivery(order.id, count); else branchHandover(order) })}><Check size={15} />{runningReturn?'Terima pengembalian dari rute berjalan':returning || recalling ? 'Terima kembali di cabang' : releasing ? 'Serahkan paket ke kurir' : 'Konfirmasi pengambilan'}</Action>
          {count !== packages.length && <p className="text-xs text-amber-800">Jumlah harus sesuai: {packages.length} paket.</p>}{branchPickup && order.payment !== 'paid' && <p className="text-xs text-amber-800">Pelunasan diperlukan sebelum penyerahan.</p>}
        </div>}
        {order.stage === 9 && <p className="text-xs text-ink/60">Pesanan sudah diserahkan. Riwayat tersimpan untuk tindak lanjut.</p>}
        {!canAct && <p className="text-xs text-ink/60">Tindakan penyerahan tersedia sesuai permission dan kondisi pesanan.</p>}
      </section>}
      <section className="ws-detail-section"><h3>Layanan</h3><div className="space-y-3">{order.serviceIds.map(id=>{const service=services.find(s=>s.id===id),job=order.jobs?.find(j=>j.serviceId===id),line=(order.final??order.estimate).find(l=>l.label===service?.name);return <div key={id} className="flex items-start justify-between gap-3 text-xs"><div><p className="font-semibold">{service?.name??id}</p><p className="mt-1 text-ink/50">{line?`${line.qty} ${line.unit} ${order.pricing==='finalized'?'aktual':'estimasi'}`:'Belum ditimbang'}</p>{job?.qc&&authorize('qc.read')&&<p className="mt-1 text-ink/50">QC {job.qc.passed?'lulus':'gagal'} · {job.qc.by}{job.qc.note?` · ${job.qc.note}`:''}</p>}</div>{authorize('production.read')&&<Badge>{job?productionLabels[job.status]:'Belum antre'}</Badge>}</div>})}</div></section>
      <section className="ws-detail-section"><h3>Identitas kantong & paket</h3><div className="space-y-2">{(['bag', 'package'] as const).flatMap(kind => getOrderContainers(order, kind).map(c => <div key={c.id} className={`flex items-center gap-2 rounded-md border p-2 text-xs ${highlight === c.id ? 'border-brand bg-brand-soft' : 'border-ink/10'}`}><Package size={14} /><span>{c.code}</span><span className="ml-auto text-ink/50">{kind === 'bag' ? 'Kantong masuk' : 'Paket keluar'}</span></div>))}</div>{authorize('labels.read')&&!order.cancelled&&<div className="mt-3"><OrderTicket order={order} run={run}/></div>}</section>
      {authorize('invoices.read')&&<section className="ws-detail-section"><h3>Tagihan {order.pricing==='finalized'?'final':'estimasi'}</h3>{(order.invoice?.lines??order.final??order.estimate).map((l,i)=><div className="flex justify-between gap-4 py-2 text-xs" key={i}><span>{l.label}</span><span>{rupiah(Math.round(l.qty*l.price))}</span></div>)}<div className="flex justify-between border-t border-ink/10 pt-3 text-sm font-semibold"><span>Total setelah promo</span><span>{rupiah(orderTotal(order))}</span></div></section>}
      <section className="ws-detail-section"><h3>Alamat & catatan</h3><p className="text-xs leading-relaxed">Jemput: {order.addressSnapshot?.line ?? 'Belum tersedia'}</p><p className="mt-2 text-xs leading-relaxed">{order.returnMethod === 'branch' ? 'Pengambilan di cabang' : `Antar: ${order.returnAddressSnapshot?.line ?? order.addressSnapshot?.line ?? 'Belum tersedia'}`}</p>{order.note && <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-ink/60">{order.note}</p>}</section>
      </div><div className="ws-order-history">
      <section className="ws-detail-section"><h3>Serah-terima fisik</h3><ul className="ws-history">{order.handoffs?.map(event => <li key={event.id}><span className="ws-dot mt-1.5 bg-brand" /><div>{handoffNames[event.kind]} · {event.count} {event.kind === 'pickup' || event.kind === 'intake' ? 'kantong' : 'paket'}<p className="mt-1 text-[11px] text-ink/45">{event.by} · {new Date(event.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</p>{event.recipientName&&<p>Penerima cabang: {event.recipientName}</p>}{event.batchId&&<p>Rute: {event.batchId}</p>}{event.note && <p className="mt-1">{event.note}</p>}</div></li>)}{!order.handoffs?.length && <li>Belum ada serah-terima tercatat untuk pesanan ini.</li>}</ul></section>
      {authorize('audit.read')&&<section className="ws-detail-section"><h3>Aktivitas pesanan</h3><ul className="ws-history">{activity.map(event => <li key={event.id}><span className="ws-dot mt-1.5 bg-ink/20" /><div>{event.action}<p className="mt-1 text-[11px] text-ink/45">{event.actor} · {new Date(event.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</p></div></li>)}{!activity.length&&<li>Belum ada aktivitas tercatat untuk pesanan ini.</li>}</ul></section>}
      </div>
    </>}</div>
  </div></div>, document.body)
}
