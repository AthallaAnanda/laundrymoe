import { useEffect, useRef, useState } from 'react'
import { CheckCheck, ChevronRight } from 'lucide-react'
import { claimExpired, services, statusOf, type Claim, type Order } from '@laundrymoe/domain/data'
import { claimReasons } from '@laundrymoe/domain/claimSubmission'
import { recommendedSupportReasons, supportReasons } from '@laundrymoe/domain/supportRequests'
import { submitCustomerClaim, submitCustomerSupportRequest } from '@laundrymoe/domain/prototype'
import { Button, TopBar } from '@laundrymoe/ui/ui'
import ClaimPhoto from '../components/ClaimPhoto'

export default function ReportIssue({ order, mode='support', onBack, onHome, onRequests }: {order?:Order;mode?:'support'|'claim';onBack:()=>void;onHome:()=>void;onRequests:()=>void}) {
  const [reason,setReason]=useState('')
  const [note,setNote]=useState('')
  const [affected,setAffected]=useState<string[]>([])
  const [photo,setPhoto]=useState<NonNullable<Claim['evidence']>[number]>()
  const [sent,setSent]=useState(false)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const pending=useRef(false)
  const claim=mode==='claim'
  const late=claim&&!!order&&claimExpired(order)
  const suggested=recommendedSupportReasons(order)
  useEffect(()=>{document.querySelector('.customer-scroller')?.scrollTo({top:0})},[reason,sent])
  const send=()=>{
    if(pending.current)return
    pending.current=true;setBusy(true);setError('')
    try {
      if(claim){if(!order)throw new Error('Pilih pesanan untuk klaim.');submitCustomerClaim(order.id,{type:reason,note,affectedServices:affected,evidence:photo?[photo]:undefined})}
      else submitCustomerSupportRequest(order?.id,{type:reason,note,evidence:photo?[photo]:undefined})
      setSent(true)
    }catch(e){setError(e instanceof Error?e.message:'Laporan belum terkirim.')}
    finally{pending.current=false;setBusy(false)}
  }
  if(sent)return <div className="customer-page support-page report-page"><TopBar title="Permintaan terkirim" onBack={onHome}/><div className="page-body report-success"><span className="report-success-mark" aria-hidden="true"><CheckCheck size={52}/></span><h2>{claim?(late?'Pengajuanmu sudah terkirim':'Klaimmu sudah terkirim'):'Laporanmu sudah terkirim'}</h2><p>{order?`Pesanan ${order.code}. `:''}Tim kami akan meninjau informasi yang kamu kirim. Lihat tanggapannya di Permintaan bantuan.</p><Button className="w-full" onClick={onRequests}>Lihat permintaan bantuan</Button><Button variant="ghost" className="w-full" onClick={onHome}>Kembali ke pusat bantuan</Button></div></div>
  const reasonRow=(item:string)=><button key={item} className="report-reason" onClick={()=>setReason(item)}><span>{item}</span><ChevronRight size={18}/></button>
  return <div className="customer-page support-page report-page"><TopBar title={reason?(claim?(late?'Peninjauan lanjutan':'Ajukan klaim'):'Laporkan masalah'):'Pilih masalah'} onBack={()=>reason?setReason(''):onBack()}/><div className="page-body">
    <div className="report-context"><strong>{order?.code??'Bantuan umum'}</strong><span>{order?`${statusOf(order).label} · ${order.eta}`:'Tanpa pesanan · akun, aplikasi, atau kendala lainnya'}</span></div>
    {!reason?<><p className="report-intro">Ada yang bisa kami bantu?</p>{claim?claimReasons.map(reasonRow):<><h3 className="report-section-title">{order?'Terkait pesananmu':'Topik umum'}</h3>{suggested.map(reasonRow)}<h3 className="report-section-title">Topik lainnya</h3>{supportReasons.filter(item=>!suggested.includes(item)).map(reasonRow)}</>}</>:<>
      <h2 className="report-form-title">{reason}</h2>
      <p className="report-intro">{claim?(late?'Batas klaim 48 jam sejak serah terima sudah lewat. Kamu tetap bisa meminta peninjauan lanjutan. Keputusan mengikuti hasil pemeriksaan tim kami.':'Maaf ada kendala dengan cucianmu. Ajukan klaim dalam 48 jam sejak serah terima. Pengembalian dana mengikuti hasil pemeriksaan tim kami.'):'Ceritakan yang terjadi dan bantuan yang kamu perlukan. Tim kami akan meninjau laporanmu.'}</p>
      {claim&&order&&<fieldset className="report-services"><legend>Layanan terkait</legend>{order.serviceIds.map(id=><label key={id}><input type="checkbox" checked={affected.includes(id)} onChange={e=>setAffected(e.target.checked?[...affected,id]:affected.filter(item=>item!==id))}/><span>{services.find(s=>s.id===id)?.name??id}</span></label>)}</fieldset>}
      <h3 className="report-section-title">Foto bukti (opsional)</h3><ClaimPhoto value={photo} onChange={setPhoto}/>
      <label className="report-note"><span>Ceritakan yang terjadi</span><textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={2000} rows={4} placeholder={claim?'Jelaskan masalah pada cucian yang diterima.':'Contoh: status sudah diambil, tetapi cucian masih di rumah dan kurir belum datang.'}/><small>Minimal 5 karakter · {note.length}/2.000</small></label>
      {error&&<p role="alert" className="report-error">{error}</p>}
      {claim&&!affected.length&&<p className="report-intro">Pilih layanan yang mengalami kendala sebelum mengirim.</p>}
      <Button className="w-full report-submit" disabled={busy||note.trim().length<5||(claim&&!affected.length)} onClick={send}>{busy?'Mengirim…':late?'Kirim pengajuan':claim?'Kirim klaim':'Kirim laporan'}</Button>
    </>}
  </div></div>
}
