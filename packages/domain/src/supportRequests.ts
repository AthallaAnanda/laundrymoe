import type { Order, SupportRequest } from './data'

export const supportReasons = [
  'Kurir belum datang',
  'Status diambil, tetapi cucian masih di saya',
  'Kendala alamat atau jadwal jemput',
  'Kendala komunikasi atau perilaku kurir',
  'Proses cucian terlalu lama',
  'Harga atau berat tidak sesuai',
  'Pembayaran bermasalah',
  'Kendala pengantaran',
  'Status diserahkan, tetapi cucian belum diterima',
  'Barang atau jumlah cucian tidak sesuai',
  'Status pesanan tidak sesuai',
  'Masalah akun atau aplikasi',
  'Masalah lainnya',
] as const
export type SupportDraft = {type:string;note:string;evidence?:SupportRequest['evidence']}
export function recommendedSupportReasons(order?:Order):readonly string[] {
  if(!order)return ['Masalah akun atau aplikasi','Pembayaran bermasalah','Masalah lainnya']
  if(order.cancelled)return ['Pembayaran bermasalah','Status pesanan tidak sesuai','Masalah lainnya']
  if(order.stage<=1)return supportReasons.slice(0,4)
  if(order.stage===2)return ['Status diambil, tetapi cucian masih di saya','Barang atau jumlah cucian tidak sesuai','Status pesanan tidak sesuai']
  if(order.stage<=5)return ['Proses cucian terlalu lama','Harga atau berat tidak sesuai','Pembayaran bermasalah','Status pesanan tidak sesuai']
  return ['Kendala pengantaran','Status diserahkan, tetapi cucian belum diterima','Barang atau jumlah cucian tidak sesuai','Pembayaran bermasalah']
}
export function buildSupportRequest(ownerId:string|null,order:Order|undefined,draft:SupportDraft):SupportRequest {
  if(!ownerId||(order&&order.customerId!==ownerId))throw new Error('Masuk ke akun pemilik pesanan untuk melapor.')
  if(!(supportReasons as readonly string[]).includes(draft.type))throw new Error('Pilih jenis masalah yang tersedia.')
  const note=draft.note.trim()
  if(note.length<5||note.length>2000)throw new Error('Tulis keterangan antara 5 dan 2.000 karakter.')
  if(draft.evidence&&(draft.evidence.length>1||draft.evidence.some(photo=>!photo.name.trim()||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo.dataUrl)||photo.dataUrl.length>700000)))throw new Error('Foto bukti tidak valid atau terlalu besar.')
  const at=new Date().toISOString()
  return {id:crypto.randomUUID(),customerId:ownerId,orderId:order?.id,orderCode:order?.code,branchId:order?.branchId,stageSnapshot:order?.stage,type:draft.type,note,status:'submitted',createdAt:at,updatedAt:at,evidence:draft.evidence,history:[{id:crypto.randomUUID(),at,author:'Kamu',side:'customer',status:'submitted',text:note}]}
}
export function replySupportRequest(request:SupportRequest,ownerId:string|null,text:string):SupportRequest {
  if(!ownerId||request.customerId!==ownerId)throw new Error('Permintaan tidak tersedia untuk akun ini.')
  if(request.status==='resolved')throw new Error('Laporan sudah selesai. Buat laporan baru bila ada kendala lain.')
  const message=text.trim()
  if(message.length<3||message.length>2000)throw new Error('Tulis balasan antara 3 dan 2.000 karakter.')
  const at=new Date().toISOString()
  const status=request.status==='need_info'?'reviewing':request.status
  return {...request,status,updatedAt:at,history:[...request.history,{id:crypto.randomUUID(),at,author:'Kamu',side:'customer',status,text:message}]}
}
