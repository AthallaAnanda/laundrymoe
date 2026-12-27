import { useState } from 'react'
import { Image, MessageSquare, Paperclip, ZoomIn } from 'lucide-react'
import type { RequestEvent } from '@laundrymoe/domain/data'
import { Action, Modal, ModalPresence } from '@laundrymoe/ui/kit'
import { caseStamp } from './caseView'

export function CaseContentTabs({tab,onChange,count}:{tab:'conversation'|'evidence';onChange:(tab:'conversation'|'evidence')=>void;count:number}){
  return <div className="case-content-tabs" role="group" aria-label="Isi kasus"><button aria-pressed={tab==='conversation'} onClick={()=>onChange('conversation')}><MessageSquare size={14}/>Percakapan</button><button aria-pressed={tab==='evidence'} onClick={()=>onChange('evidence')}><Paperclip size={14}/>Bukti<span>{count}</span></button></div>
}
export function CaseConversation({events,states}:{events:RequestEvent[];states:{id:string;label:string;color:string}[]}){
  return <section className="case-conversation" aria-label="Riwayat percakapan">{events.length?events.map(event=>{const customer=event.side==='customer',name=customer?'Pelanggan':event.author,status=states.find(state=>state.id===event.status);return <article key={event.id} className="case-message" data-side={event.side}><span className="case-message-avatar">{name.split(' ').map(part=>part[0]).slice(0,2).join('')}</span><div className="case-message-main"><header><strong>{name}</strong><time dateTime={event.at}>{caseStamp(event.at)??'Waktu belum tercatat'}</time></header><p>{event.text}</p>{status&&<span className="case-event-status"><i style={{background:status.color}}/>{status.label}</span>}</div></article>}):<p className="case-form-hint">Belum ada riwayat percakapan tersimpan.</p>}</section>
}
export function CaseEvidence({items=[]}:{items?:{name:string;dataUrl:string}[]}){
  const [preview,setPreview]=useState<{name:string;dataUrl:string}>()
  return <><section className="case-evidence-grid" aria-label="Bukti kasus">{items.length?items.map((item,index)=><button key={`${item.name}:${index}`} onClick={()=>setPreview(item)} aria-label={`Perbesar bukti ${item.name}`}><span><img src={item.dataUrl} alt={item.name}/><ZoomIn size={18}/></span><strong>{item.name}</strong></button>):<div className="case-evidence-empty"><Image size={25}/><p>Tidak ada foto bukti pada kasus ini.</p></div>}</section><ModalPresence>{preview&&<Modal title={`Bukti · ${preview.name}`} onClose={()=>setPreview(undefined)} footer={<Action secondary onClick={()=>setPreview(undefined)}>Tutup pratinjau</Action>}><img className="case-evidence-full" src={preview.dataUrl} alt={`Pratinjau ${preview.name}`}/></Modal>}</ModalPresence></>
}
