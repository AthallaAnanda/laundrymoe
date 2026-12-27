import { claimExpired, type Claim, type Order } from './data'

export const claimReasons = ['Barang hilang', 'Barang rusak', 'Kurang bersih', 'Terlambat', 'Salah harga'] as const
export type ClaimDraft = { type: string; note: string; affectedServices: string[]; evidence?: Claim['evidence'] }

export function buildCustomerClaim(order: Order, ownerId: string | null, draft: ClaimDraft): Claim {
  if (!ownerId || order.customerId !== ownerId) throw new Error('Pesanan tidak tersedia untuk akun ini.')
  if (order.claim) throw new Error('Pesanan ini sudah memiliki permintaan bantuan. Buka permintaan yang ada.')
  if (order.stage !== 9 || order.cancelled || order.rejectedPrice) throw new Error('Klaim cucian tersedia setelah pesanan diserahkan.')
  if (!(claimReasons as readonly string[]).includes(draft.type)) throw new Error('Pilih jenis masalah yang tersedia.')
  const note = draft.note.trim()
  if (note.length < 5 || note.length > 2000) throw new Error('Tulis keterangan antara 5 dan 2.000 karakter.')
  const affected = [...new Set(draft.affectedServices)]
  if (!affected.length || affected.some(id => !order.serviceIds.includes(id))) throw new Error('Pilih layanan terkait dari pesanan ini.')
  if (draft.evidence && (draft.evidence.length > 1 || draft.evidence.some(photo => !photo.name.trim() || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo.dataUrl) || photo.dataUrl.length > 700000))) throw new Error('Foto bukti tidak valid atau terlalu besar.')
  return { type:draft.type, note, status:'submitted', escalation:claimExpired(order), affectedServices:affected, evidence:draft.evidence, extra:draft.evidence?.map(photo => `Foto: ${photo.name}`) }
}
