import { useState } from 'react'
import { Check, Package } from 'lucide-react'
import { branches } from '@laundrymoe/domain/store'
import { can, handoverRouteAtBranch, usePrototype } from '@laundrymoe/domain/prototype'
import { pendingRoutePickups, routeProgress } from '@laundrymoe/domain/routeHandover'
import { Action, Field, inputClass, Modal } from '@laundrymoe/ui/kit'
import EvidenceField from './EvidenceField'
import type { Run } from './Workspace'
import './route-handover.css'

export default function RouteBranchHandover({batchId,branchId,courierId,onClose,run,open=true}:{batchId:string;branchId:string;courierId:string;onClose:()=>void;run:Run;open?:boolean}) {
  const state=usePrototype(value=>value)
  const batch=state.batches.find(item=>item.id===batchId&&item.branchId===branchId&&item.courier===courierId&&!item.cancelled)
  const loads=batch?pendingRoutePickups(state,batch):[]
  const recorded=batch?.branchHandover
  const [counts,setCounts]=useState<Record<string,number>>(()=>Object.fromEntries(loads.map(load=>[load.orderId,load.count])))
  const [notes,setNotes]=useState<Record<string,string>>({})
  const [recipient,setRecipient]=useState('')
  const [proof,setProof]=useState('')
  const [busy,setBusy]=useState(false)
  const valid=!!batch&&!recorded&&can('visits.execute',branchId)&&!routeProgress(state,batch).pendingStops&&loads.length>0&&!busy&&!!recipient.trim()&&!!proof.trim()&&loads.every(load=>Number.isInteger(counts[load.orderId])&&counts[load.orderId]>=1&&counts[load.orderId]<=50&&((counts[load.orderId]===load.order.bags&&counts[load.orderId]===load.count)||!!notes[load.orderId]?.trim()))
  const items=recorded?recorded.items:loads.map(load=>({orderId:load.orderId,count:counts[load.orderId]??load.count,pickupHandoffId:load.pickupHandoffId,note:notes[load.orderId]}))
  return <Modal open={open} title={`${recorded?'Riwayat penyerahan':'Serahkan kantong ke cabang'} · ${batchId}`} onClose={onClose} footer={<><Action secondary onClick={onClose}>{recorded?'Tutup':'Batal'}</Action>{!recorded&&<Action disabled={!valid} disabledReason="Selesaikan titik rute, cocokkan hitungan, isi catatan selisih, penerima dan bukti." onClick={()=>run(()=>{handoverRouteAtBranch(batchId,{recipientName:recipient,proof,items:items.map(({orderId,count,note})=>({orderId,count,note}))});onClose()},'Kantong diterima cabang. Pesanan siap diperiksa atau menunggu penyelesaian selisih.')}><Check size={15}/>Konfirmasi diterima cabang</Action>}</>}>
    <div className="pd-branch-handover"><div><h3 className="ws-job-title">{branches.find(branch=>branch.id===branchId)?.name??'Cabang tujuan'}</h3><p className="ws-job-context">{recorded?'Penyerahan tersimpan':'Serahkan seluruh kantong tertutup yang berhasil dijemput dari rute ini.'}</p></div>
      {recorded&&<dl className="ws-job-properties"><dt>Driver penyerah</dt><dd>{recorded.driverName}</dd><dt>Penerima cabang</dt><dd>{recorded.recipientName}</dd><dt>Waktu penerimaan</dt><dd>{new Date(recorded.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</dd></dl>}
      <div className="pd-branch-loads">{items.map(item=>{
        const order=state.orders.find(order=>order.id===item.orderId),load=loads.find(load=>load.orderId===item.orderId)
        const mismatch=!!load&&(item.count!==load.count||item.count!==load.order.bags)
        return <section key={item.orderId} className="pd-branch-load"><div className="pd-branch-load-title"><Package size={16}/><div><strong>{order?.code??item.orderId}</strong><span>{order?.customerName??'Pesanan jemput'}</span></div></div>{recorded?<p>{item.count} kantong diterima{item.note?` · ${item.note}`:''}</p>:<><p className="intake-form-hint">Tercatat {order?.bags} kantong · Dijemput {load?.count} kantong</p><Field label={`Jumlah diserahkan ${order?.code??item.orderId}`}><input type="number" inputMode="numeric" min={1} max={50} step={1} className={inputClass} value={item.count||''} onChange={event=>{const count=Number(event.target.value);setCounts(previous=>({...previous,[item.orderId]:count}))}}/></Field>{mismatch&&<Field label={`Catatan selisih ${order?.code??item.orderId}`} hint="Penerimaan tetap tercatat. Pemeriksaan menunggu keputusan petugas berizin."><textarea className={inputClass} rows={2} maxLength={1000} value={notes[item.orderId]??''} onChange={event=>{const note=event.target.value;setNotes(previous=>({...previous,[item.orderId]:note}))}}/></Field>}</>}</section>
      })}</div>
      {!batch&&<p role="alert">Rute tidak ditemukan dalam penugasan Anda.</p>}
      {!recorded?<><Field label="Nama petugas cabang penerima"><input className={inputClass} value={recipient} onChange={event=>setRecipient(event.target.value)} maxLength={120} autoComplete="off" placeholder="Nama yang menerima seluruh kantong"/></Field><EvidenceField appearance="attachment" label="Bukti penyerahan cabang" uploadLabel="Unggah foto penyerahan" value={proof} onChange={setProof} onBusyChange={setBusy}/><p className="intake-form-hint">Konfirmasi ini langsung mencatat penerimaan cabang. Petugas cabang melanjutkan inspeksi.</p></>:<section className="intake-form-section"><h4>Bukti penyerahan cabang</h4>{recorded.proof.startsWith('data:image/')?<img className="intake-history-proof" src={recorded.proof} alt="Bukti penyerahan cabang tersimpan"/>:<p className="intake-saved-note">{recorded.proof}</p>}</section>}
    </div>
  </Modal>
}
