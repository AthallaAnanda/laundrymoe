import { useEffect, useState } from 'react'
import { ChevronRight, CircleAlert, Send } from 'lucide-react'
import { rupiah, services, type Order, type SupportRequest } from '@laundrymoe/domain/data'
import { requestClosed, requestHistory, requestLabels } from '@laundrymoe/domain/requestTracking'
import { replyToCustomerRequest, replyToSupportRequest } from '@laundrymoe/domain/prototype'
import { Button, TopBar } from '@laundrymoe/ui/ui'
import EmptyState from '../components/EmptyState'
import '../request-tracking.css'

const time=(at?:string)=>at&&Number.isFinite(Date.parse(at))?new Date(at).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':undefined
export default function RequestTracking({ orders, supportRequests=[], onBack, onBrowseOrders, onOpenOrder }: {orders:Order[];supportRequests?:SupportRequest[];onBack:()=>void;onBrowseOrders:()=>void;onOpenOrder:(id:string)=>void}) {
  const [filter,setFilter]=useState<'all'|'active'|'closed'>('all')
  const [selectedId,setSelectedId]=useState<string>()
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const requests=[...supportRequests.map(request=>({id:`support:${request.id}`,kind:'support' as const,request,order:orders.find(order=>order.id===request.orderId)})),...orders.filter(order=>order.claim).map(order=>({id:`claim:${order.id}`,kind:'claim' as const,request:order.claim!,order}))]
  const selected=requests.find(item=>item.id===selectedId)
  useEffect(()=>{document.querySelector('.customer-scroller')?.scrollTo({top:0})},[selectedId])
  const select=(id:string)=>{setSelectedId(id);setMessage('');setError('');setNotice('')}
  if(selected) {
    const c=selected.request
    const history=requestHistory(c)
    const closed=requestClosed(c)
    return <div className="customer-page support-page request-detail-page"><TopBar title={c.type} onBack={()=>setSelectedId(undefined)}/><div className="page-body">
      {selected.order?<button className="request-context" onClick={()=>onOpenOrder(selected.order!.id)}><span><strong>{selected.order.code}</strong><span>{selected.order.serviceIds.map(id=>services.find(s=>s.id===id)?.name??id).join(' · ')}</span></span><ChevronRight size={18}/></button>:<div className="request-context"><span><strong>Bantuan umum</strong><span>Laporan tanpa pesanan</span></span></div>}
      <p className="request-started">{history[0]?.at?`Diajukan ${time(history[0].at)}`:'Waktu pengajuan belum tercatat pada data lama'}</p>
      <div className="request-status-box" data-status={c.status}><CircleAlert size={20}/><div><strong>{requestLabels[c.status]}</strong><p>{c.status==='need_info'?'Tim kami perlu informasi tambahan. Lihat pertanyaannya dan kirim balasan di bawah.':c.status==='rejected'?'Pengajuan tidak disetujui. Lihat alasan keputusan pada riwayat di bawah.':closed?'Permintaan ini sudah ditutup. Riwayatnya tetap bisa kamu baca.':c.status==='approved'?'Pengembalian dana sudah disetujui, tetapi belum selesai dilaksanakan.':'Informasimu sudah tercatat untuk ditinjau tim kami.'}</p></div></div>
      <section className="request-thread" aria-label="Riwayat permintaan">{history.map(item=><article key={item.id} className="request-message" data-side={item.side}><div><p>{item.text}</p>{item.status==='submitted'&&c.evidence?.map((photo,i)=><img key={i} src={photo.dataUrl} alt={`Bukti ${photo.name}`}/>)}</div><span>{item.author}{item.at?` · ${time(item.at)}`:''}</span></article>)}</section>
      {c.refund!=null&&<div className="request-refund"><strong>{rupiah(c.refund)}</strong><span>{('refundApproved' in c&&c.refundApproved)||c.status==='refunded'?'Nominal pengembalian dana disetujui':'Usulan pengembalian dana · menunggu persetujuan'}</span>{c.refundProof&&<p>Bukti pelaksanaan: {c.refundProof}</p>}</div>}
      {c.escalation&&<p className="request-note">Pengajuan ini mendapat peninjauan lanjutan karena batas klaim biasa sudah lewat.</p>}
      {notice&&<p role="status" className="request-notice">{notice}</p>}
      {error&&<p role="alert" className="request-error">{error}</p>}
      {(c.status==='need_info'||selected.kind==='support'&&!closed)?<form className="request-composer" onSubmit={event=>{event.preventDefault();setError('');setNotice('');try{if(selected.kind==='support')replyToSupportRequest(selected.id.slice('support:'.length),message);else replyToCustomerRequest(selected.order!.id,message);setMessage('');setNotice('Balasan terkirim. Informasi tambahan akan ditinjau petugas.')}catch(e){setError(e instanceof Error?e.message:'Balasan belum terkirim.')}}}><label><span>{selected.kind==='support'?'Tambahkan informasi atau perkembangan terbaru':'Balas permintaan petugas'}</span><textarea aria-label="Balasan permintaan bantuan" rows={2} maxLength={2000} placeholder="Tulis informasi tambahan…" value={message} onChange={e=>setMessage(e.target.value)}/></label><button type="submit" className="request-send" aria-label="Kirim balasan" disabled={message.trim().length<3}><Send size={20}/></button></form>:<p className="request-note">{closed?'Permintaan ditutup; balasan baru tidak tersedia.':'Kamu dapat membalas ketika petugas meminta informasi tambahan.'}</p>}
    </div></div>
  }
  const visible=requests.filter(item=>filter==='all'||(filter==='closed'?requestClosed(item.request):!requestClosed(item.request)))
  return <div className="customer-page support-page request-list-page"><TopBar title="Permintaan bantuan" onBack={onBack}/><div className="page-body">
    {!!requests.length&&<div className="filter-chips" role="group" aria-label="Saring permintaan bantuan">{(['all','active','closed'] as const).map(item=><button key={item} aria-pressed={filter===item} onClick={()=>setFilter(item)}>{item==='all'?'Semua':item==='active'?'Dalam proses':'Selesai'}</button>)}</div>}
    {!requests.length?<EmptyState title="Belum ada permintaan bantuan" description="Laporan, klaim, dan tanggapan tim kami akan muncul di sini."><Button onClick={onBack}>Kembali ke pusat bantuan</Button></EmptyState>:!visible.length?<div className="request-empty"><p>Belum ada permintaan pada filter ini.</p><button className="text-action" onClick={()=>setFilter('all')}>Lihat semua permintaan</button></div>:visible.map(item=>{const c=item.request;const first=c.history?.[0];return <button className="request-card" key={item.id} onClick={()=>select(item.id)}><span className="request-card-top"><span>{first?.at?`Diajukan ${time(first.at)}`:'Permintaan tercatat'}</span><span className="request-badge" data-status={c.status}>{requestLabels[c.status]}</span></span><span className="request-card-main"><strong>{c.type}</strong><ChevronRight size={20}/></span><span className="request-card-order">{item.order?.code??'Bantuan umum'} · {item.kind==='support'?'Laporan bantuan':'Klaim'}</span></button>})}
    <button className="text-action" onClick={onBrowseOrders}>Laporkan masalah pesanan <ChevronRight size={16}/></button>
  </div></div>
}
