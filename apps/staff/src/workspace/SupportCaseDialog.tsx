import { useState } from 'react'
import { ArrowUpRight, LifeBuoy, Send } from 'lucide-react'
import type { SupportRequest } from '@laundrymoe/domain/data'
import { TIMELINE } from '@laundrymoe/domain/data'
import { can, handleSupportRequest } from '@laundrymoe/domain/prototype'
import { Action, Field, inputClass, Modal } from '@laundrymoe/ui/kit'
import { CaseContentTabs, CaseConversation, CaseEvidence } from './CaseContent'
import { caseBranch, caseStamp, supportCode, supportStates } from './caseView'
import type { Run } from './Workspace'

export default function SupportCaseDialog({request,run,onClose,onSelect,open=true}:{request:SupportRequest;run:Run;onClose:()=>void;onSelect?:()=>void;open?:boolean}){
  const [tab,setTab]=useState<'conversation'|'evidence'>('conversation'),[reply,setReply]=useState(''),[action,setAction]=useState<'reviewing'|'need_info'|'resolved'>('reviewing')
  const editable=request.status!=='resolved'&&can('support.update',request.branchId??'*'),valid=reply.trim().length>=3&&reply.trim().length<=2000,status=supportStates.find(status=>status.id===request.status)!
  const actionLabel=action==='resolved'?'Tandai selesai':action==='need_info'?'Minta informasi':'Kirim tanggapan'
  function submit(){run(()=>{handleSupportRequest(request.id,action,reply);setReply('');setTab('conversation')},action==='resolved'?'Laporan selesai. Riwayat tetap tersimpan.':'Tanggapan terkirim kepada pelanggan.')}
  return <Modal open={open} title={`Laporan bantuan · ${supportCode(request)}`} onClose={onClose} footer={<><Action secondary onClick={onClose}>{editable?'Tutup':'Tutup laporan'}</Action>{editable&&<Action disabled={!valid} disabledReason="Isi tanggapan antara 3 dan 2.000 karakter." onClick={submit}><Send size={15}/>{actionLabel}</Action>}</>}>
    <div className="case-detail-form"><div className="case-detail-heading"><span className="case-detail-symbol"><LifeBuoy size={21}/></span><div><h3>{request.type}</h3><p>{supportCode(request)} · {caseBranch(request.branchId)}</p></div><span className="case-state"><i style={{background:status.color}}/>{status.label}</span></div>
      <dl className="case-properties"><dt>Pesanan terkait</dt><dd>{request.orderCode??'Tanpa pesanan'}</dd>{request.stageSnapshot!==undefined&&<><dt>Saat dilaporkan</dt><dd>{TIMELINE[request.stageSnapshot]??'Tahap belum tercatat'}</dd></>}<dt>Diajukan</dt><dd>{caseStamp(request.createdAt)??'Waktu belum tercatat'}</dd><dt>Aktivitas terakhir</dt><dd>{caseStamp(request.updatedAt)??'Waktu belum tercatat'}</dd></dl>
      <CaseContentTabs tab={tab} onChange={setTab} count={request.evidence?.length??0}/>
      {tab==='conversation'?<CaseConversation events={request.history.length?request.history:[{id:'original',author:'Pelanggan',side:'customer',status:'submitted',text:request.note,at:request.createdAt}]} states={supportStates}/>:<CaseEvidence items={request.evidence}/>}
      {editable?<section className="case-form-section case-composer"><div className="case-section-heading"><h4>Tanggapan kepada pelanggan</h4><span>{reply.length}/2.000</span></div><Field label="Tindakan laporan"><select className={inputClass} value={action} onChange={event=>setAction(event.target.value as typeof action)}><option value="reviewing">Kirim tanggapan / tinjau laporan</option><option value="need_info">Minta informasi pelanggan</option><option value="resolved">Tandai laporan selesai</option></select></Field><Field label="Tanggapan kepada pelanggan"><textarea className={inputClass} rows={4} maxLength={2000} value={reply} onChange={event=>setReply(event.target.value)} placeholder="Tulis hasil pemeriksaan, pertanyaan, atau langkah penyelesaian."/></Field><p className="case-form-hint">Tanggapan dan perubahan status akan terlihat pada permintaan bantuan pelanggan.</p></section>:request.status==='resolved'&&<p className="case-closed-note">Laporan selesai. Percakapan dan bukti tetap tersedia untuk ditinjau.</p>}
      {onSelect&&<section className="case-form-section"><button className="case-order-link" onClick={onSelect}>Buka detail pesanan<ArrowUpRight size={14}/></button></section>}
    </div>
  </Modal>
}
