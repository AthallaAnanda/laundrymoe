import { useState } from 'react'
import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import { rupiah, services, type Order } from '@laundrymoe/domain/data'
import { approveClaimRefund, can, updateOrder } from '@laundrymoe/domain/prototype'
import { Action, Field, inputClass, Modal } from '@laundrymoe/ui/kit'
import EvidenceField from './EvidenceField'
import { CaseContentTabs, CaseConversation, CaseEvidence } from './CaseContent'
import { caseBranch, caseStamp, claimActions, claimClosed, claimCreated, claimNextStep, claimStates, claimUpdated, visibleClaimHistory, type ClaimAction } from './caseView'
import type { Run } from './Workspace'
import './intake.css'

export default function ClaimCaseDialog({order,run,onClose,onSelect,open=true}:{order:Order;run:Run;onClose:()=>void;onSelect?:()=>void;open?:boolean}){
  const claim=order.claim!,actions=claimActions(order)
  const [tab,setTab]=useState<'conversation'|'evidence'>('conversation'),[selectedAction,setSelectedAction]=useState<ClaimAction>(),[decision,setDecision]=useState(''),[refund,setRefund]=useState(claim.refund??0),[proof,setProof]=useState(''),[busy,setBusy]=useState(false)
  const action=actions.find(action=>action.id===selectedAction)??actions.find(action=>action.id===(claim.status==='approved'?claim.refundApproved?'record_refund':'approve_refund':'review'))??actions.find(action=>!action.blocked)??actions[0]
  const financial=can('refunds.read',order.branchId),status=claimStates.find(status=>status.id===claim.status)!
  const propose=!!action&&['review','approve','proposal'].includes(action.id)&&can('refunds.propose',order.branchId)&&!claim.refundApproved
  const validRefund=!propose||Number.isSafeInteger(refund)&&refund>=0&&refund<=(order.paidVia?.amount??order.invoice?.total??0)&&(refund===0||order.payment==='paid')
  const valid=!!action&&!action.blocked&&!!decision.trim()&&validRefund&&!busy&&(action.id!=='record_refund'||!!proof.trim())
  const evidence=[...(claim.evidence??[]),...(financial&&claim.refundProof?.startsWith('data:image/')?[{name:'Bukti pelaksanaan refund',dataUrl:claim.refundProof}]:[])]
  function submit(){
    if(!action)return
    run(()=>{
      if(action.id==='approve_refund')approveClaimRefund(order.id,decision.trim())
      else{
        const nextStatus=action.id==='info'?'need_info':action.id==='approve'?'approved':action.id==='reject'?'rejected':action.id==='record_refund'?'refunded':action.id==='proposal'?'approved':'reviewing'
        const nextClaim={...claim,status:nextStatus,decision:decision.trim(),...(action.id==='escalate'?{escalation:true}:{}),...(propose?{refund:refund>0?refund:undefined}:{}),...(action.id==='record_refund'?{refundProof:proof.trim(),extra:[...(claim.extra??[]),proof.startsWith('data:image/')?'Bukti refund: foto pelaksanaan tersimpan':`Bukti refund: ${proof.trim()}`]}:{})} as NonNullable<Order['claim']>
        updateOrder({...order,claim:nextClaim},'Staf',`Klaim: ${action.label}`)
      }
      setDecision('');setProof('');setSelectedAction(undefined);setTab('conversation')
    },action.id==='record_refund'?'Pelaksanaan refund demo tercatat beserta bukti.':'Penanganan klaim tersimpan dan riwayat diperbarui.')
  }
  return <Modal open={open} title={`Klaim · ${order.code}`} onClose={onClose} footer={<><Action secondary onClick={onClose}>Tutup klaim</Action>{action&&<Action disabled={!valid} disabledReason={action.blocked??'Lengkapi catatan, nominal yang valid, dan bukti sesuai tindakan.'} onClick={submit}>{action.label}</Action>}</>}>
    <div className="case-detail-form"><div className="case-detail-heading"><span className="case-detail-symbol"><ShieldCheck size={21}/></span><div><h3>{claim.type}</h3><p>{order.code} · {order.customerName??'Pelanggan'} · {caseBranch(order.branchId)}</p></div><span className="case-state"><i style={{background:status.color}}/>{status.label}</span></div>
      <dl className="case-properties"><dt>Layanan terkait</dt><dd>{(claim.affectedServices??order.serviceIds).map(id=>services.find(service=>service.id===id)?.name??id).join(' · ')}</dd><dt>Eskalasi</dt><dd>{claim.escalation?'Eskalasi tercatat':'Belum dieskalasi'}</dd><dt>Diajukan</dt><dd>{caseStamp(claimCreated(order))??'Waktu belum tercatat'}</dd><dt>Aktivitas terakhir</dt><dd>{caseStamp(claimUpdated(order))??'Waktu belum tercatat'}</dd><dt>Langkah berikutnya</dt><dd>{claimNextStep(order)}</dd></dl>
      {financial&&<section className="case-refund-summary" aria-label="Status nominal refund"><div><span>{claim.status==='refunded'?'Nominal refund tercatat':'Usulan refund'}</span><strong>{claim.refund?rupiah(claim.refund):'Belum diusulkan'}</strong></div><div><span>Persetujuan nominal</span><span>{claim.refundApproved?'Disetujui':claim.refund?'Menunggu persetujuan':'Belum ada usulan nominal'}</span></div>{claim.refundApproved&&<small>{claim.refundApproved.by} · {caseStamp(claim.refundApproved.at)??'Waktu belum tercatat'} · {rupiah(claim.refundApproved.amount)}</small>}{claim.refundProof&&<div><span>Bukti pelaksanaan</span><span>{claim.refundProof.startsWith('data:image/')?'Foto tersimpan pada tab Bukti':claim.refundProof}</span></div>}</section>}
      <CaseContentTabs tab={tab} onChange={setTab} count={evidence.length}/>
      {tab==='conversation'?<CaseConversation events={visibleClaimHistory(order)} states={claimStates}/>:<CaseEvidence items={evidence}/>}
      {action&&<section className="case-form-section case-composer"><div className="case-section-heading"><h4>Penanganan klaim</h4><span>Sesuai izin & tahap kasus</span></div><Field label="Tindakan klaim"><select className={inputClass} value={action.id} onChange={event=>setSelectedAction(event.target.value as ClaimAction)}>{actions.map(action=><option key={action.id} value={action.id}>{action.label}{action.blocked?' · Menunggu persetujuan':''}</option>)}</select></Field>{action.blocked&&<p className="case-action-blocked">{action.blocked}</p>}<Field label="Catatan keputusan"><textarea className={inputClass} rows={4} value={decision} onChange={event=>setDecision(event.target.value)} placeholder="Catat hasil investigasi, alasan keputusan, atau tindak lanjut."/></Field>{propose&&<Field label="Usulan refund (Rp)" hint="Bilangan bulat; nominal tidak boleh melebihi pembayaran." error={!validRefund?'Isi nominal bulat yang valid dan tidak melebihi pembayaran.':undefined}><input className={inputClass} type="number" min={0} step={1} inputMode="numeric" value={refund||''} onChange={event=>setRefund(Number(event.target.value))}/></Field>}{action.id==='record_refund'&&<EvidenceField label="Bukti pelaksanaan refund" appearance="attachment" uploadLabel="Unggah bukti refund" referencePlaceholder="Nomor transaksi / referensi pengembalian dana" value={proof} onChange={setProof} onBusyChange={setBusy}/>}<p className="case-form-hint">Keputusan klaim, persetujuan nominal, dan pencatatan pelaksanaan mengikuti kewenangan masing-masing.</p></section>}
      {claimClosed(order)&&<p className="case-closed-note">{claim.status==='refunded'?'Pelaksanaan refund demo sudah tercatat.':'Keputusan penolakan sudah tersimpan.'} Riwayat dan bukti tetap tersedia untuk ditinjau.</p>}
      {onSelect&&<section className="case-form-section"><button className="case-order-link" onClick={onSelect}>Buka detail pesanan<ArrowUpRight size={14}/></button></section>}
    </div>
  </Modal>
}
