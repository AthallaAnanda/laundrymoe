import type { Claim, Order, SupportRequest, RequestEvent } from './data'

export const requestLabels: Record<RequestEvent['status'], string> = {submitted:'Terkirim',need_info:'Menunggu balasanmu',reviewing:'Sedang ditinjau',approved:'Klaim disetujui',rejected:'Tidak disetujui',refunded:'Dana sudah dikembalikan',resolved:'Selesai'}
export function requestClosed(claim: Claim | SupportRequest) { return ['rejected','refunded','resolved'].includes(claim.status) }

export function requestHistory(claim: Claim | SupportRequest): RequestEvent[] {
  if (claim.history?.length) return claim.history
  return [
    {id:'legacy-report',author:'Kamu',side:'customer',status:'submitted',text:claim.note},
    ...(claim.extra??[]).map((text,index)=>({id:`legacy-extra-${index}`,author:'Catatan tersimpan',side:'staff' as const,status:'reviewing' as const,text})),
    ...(claim.decision?[{id:'legacy-response',author:'Petugas LaundryMoe',side:'staff' as const,status:claim.status,text:claim.decision}]:[]),
  ]
}

export function appendRequestHistory(previous: Claim | undefined, next: Claim, author: string, at: string): Claim {
  if (JSON.stringify(previous) === JSON.stringify(next)) return next
  const customer=author==='Pelanggan'
  const text=!previous?next.note:customer?(next.extra??[]).slice(previous.extra?.length??0).join('\n'):next.decision || requestLabels[next.status]
  return {...next,history:[...(previous?requestHistory(previous):[]),{id:crypto.randomUUID(),at,author:customer?'Kamu':author,side:customer?'customer':'staff',status:next.status,text}]}
}

export function buildRequestReply(order: Order, ownerId: string | null, message: string): Claim {
  if (!ownerId || order.customerId !== ownerId || !order.claim) throw new Error('Permintaan tidak tersedia untuk akun ini.')
  if (order.claim.status!=='need_info') throw new Error('Balasan tersedia saat petugas meminta informasi tambahan.')
  const text=message.trim()
  if(text.length<3||text.length>2000) throw new Error('Tulis balasan antara 3 dan 2.000 karakter.')
  return {...order.claim,status:'reviewing',extra:[...(order.claim.extra??[]),text]}
}
