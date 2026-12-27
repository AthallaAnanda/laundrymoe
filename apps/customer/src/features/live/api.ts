import { createBrowserClient, ApiError } from '@laundrymoe/api-client'

export const customerApi = createBrowserClient('customer')

export function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`
}

export function formatWIB(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return `${date.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })} WIB`
}

export function errorMessage(err: unknown, fallback = 'Terjadi kesalahan. Coba lagi.'): string {
  if (err instanceof ApiError) return err.message
  if (err instanceof Error && err.message) return err.message
  return fallback
}

export function handoverLabel(status: string): string {
  const labels: Record<string, string> = {
    not_ready: 'Sedang diproses',
    ready_unpaid: 'Siap, menunggu pembayaran',
    ready_for_delivery: 'Siap dijadwalkan antar',
    ready_for_branch_pickup: 'Siap diambil di cabang',
    scheduled: 'Pengantaran dijadwalkan',
    out_for_delivery: 'Sedang diantar kurir',
    delivery_failed: 'Pengantaran gagal, kembali ke cabang',
    self_pickup_required: 'Batas 24 jam lewat — ambil di cabang',
    handed_over: 'Sudah diterima',
    return_required: 'Dibatalkan — pengembalian cucian',
    returned: 'Cucian telah dikembalikan',
  }
  return labels[status] ?? status
}
