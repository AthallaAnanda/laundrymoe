import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock3, Copy, Landmark, QrCode, XCircle } from 'lucide-react'
import { rupiah, type Order } from '@laundrymoe/domain/data'
import { DEMO_PAYMENT_METHODS, type DemoPaymentMethod, type DemoPaymentOutcome } from '@laundrymoe/domain/payments/demo'
import { resolvePrototypePayment, startPrototypePayment } from '@laundrymoe/domain/prototype'
import { getOrderTrackingState } from '@laundrymoe/domain/orderTracking'
import { useNow } from '@laundrymoe/domain/useNow'
import { Button } from '@laundrymoe/ui/ui'

export default function DemoDokuCheckout({ order, total, onBack, onClose, onReceipt, onTitleChange }: {
  order: Order; total: number; onBack: () => void; onClose: () => void; onReceipt: () => void; onTitleChange: (title: string) => void
}) {
  const [step, setStep] = useState<'methods' | 'payment' | 'result'>(order.payment === 'paid' ? 'result' : order.paymentSource === 'demo' && order.checkout?.status === 'pending' ? 'payment' : 'methods')
  const [method, setMethod] = useState<DemoPaymentMethod>(order.demoPaymentMethod ?? 'qris')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const expiredAttempt = useRef('')
  const now = useNow()
  const checkout = order.paymentSource === 'demo' ? order.checkout : undefined
  const remaining = checkout ? Math.max(0, Math.ceil((Date.parse(checkout.expiresAt) - now) / 1000)) : 0
  const selected = DEMO_PAYMENT_METHODS.find(item => item.id === method)!
  const paid = order.payment === 'paid'
  const expired = checkout?.status === 'expired'
  const reference = `${method === 'bca-va' ? '3901' : '89008'}${(checkout?.id ?? '').replace(/\D/g, '').padEnd(12, '0').slice(0, 12)}`
  const tracking = getOrderTrackingState(order)

  useEffect(() => {
    if (!checkout || checkout.status !== 'pending' || remaining > 0 || paid || expiredAttempt.current === checkout.id) return
    expiredAttempt.current = checkout.id
    try { resolvePrototypePayment(order.id, checkout.id, 'expired'); setStep('result') }
    catch (error) { setError(error instanceof Error ? error.message : 'Status pembayaran belum diperbarui.') }
  }, [checkout, remaining, paid, order.id])

  const start = () => {
    if (busy) return
    setBusy(true); setError(''); setCopied(false)
    try {
      const next = startPrototypePayment(order.id, total, method)
      setStep(next.payment === 'paid' ? 'result' : 'payment')
    } catch (error) { setError(error instanceof Error ? error.message : 'Pembayaran belum dapat dibuat.') }
    finally { setBusy(false) }
  }
  const finish = (outcome: DemoPaymentOutcome) => {
    if (!checkout || busy) return
    setBusy(true); setError('')
    try { resolvePrototypePayment(order.id, checkout.id, outcome); setStep('result') }
    catch (error) { setError(error instanceof Error ? error.message : 'Status pembayaran belum diperbarui.') }
    finally { setBusy(false) }
  }
  const result = step === 'result' || paid || step === 'payment' && (checkout?.status === 'failed' || expired)

  const title = result ? paid ? 'Pembayaran berhasil' : expired ? 'Sesi kedaluwarsa' : 'Pembayaran gagal' : 'Pembayaran DOKU'
  useEffect(() => { onTitleChange(title) }, [title, onTitleChange])

  return <>
    <div className="mb-4 flex items-center justify-between gap-3">
      <span className="text-xl font-extrabold tracking-tight text-brand">DOKU</span>
      <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-semibold text-brand">Simulasi · tanpa transaksi nyata</span>
    </div>
    {result ? <>
      <div role="status" className={`rounded-[20px] p-5 text-center ${paid ? 'bg-emerald-50' : expired ? 'bg-canvas' : 'bg-brand-soft'}`}>
        {paid ? <CheckCircle2 className="mx-auto size-11 text-emerald-700" /> : expired ? <Clock3 className="mx-auto size-11 text-ink/55" /> : <XCircle className="mx-auto size-11 text-brand" />}
        <p className="mt-3 text-sm font-semibold">{paid ? 'Tagihan sudah lunas' : 'Tagihan belum dibayar'}</p>
        <p className="mt-1 text-[28px] font-bold tabular-nums">{rupiah(order.invoice?.total ?? total)}</p>
        <p className="mt-1 text-xs text-ink/60">{paid ? order.paidVia?.method : expired ? 'Buat sesi baru untuk melanjutkan pembayaran.' : 'Silakan coba lagi atau pilih metode lain.'}</p>
      </div>
      {paid && <>
        <dl className="mt-4 space-y-2 text-xs">
          <div className="flex justify-between gap-4"><dt className="text-ink/55">Nomor tagihan</dt><dd className="break-all text-right font-mono text-[11px]">{order.invoice?.number}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-ink/55">Referensi</dt><dd className="break-all text-right font-mono text-[11px]">{order.paidVia?.receiptNo}</dd></div>
        </dl>
        <p className="mt-4 text-xs leading-5 text-ink/65">{order.stage < 6 ? 'Cucianmu sedang diproses. Cek pembaruannya di Notifikasi.' : tracking.branchReturn ? 'Cucianmu bisa diambil di cabang. Lihat kode ambil di pesananmu.' : 'Cucianmu sudah siap. Cabang akan mengatur pengantaran. Pantau jadwal di pesanan dan Notifikasi.'}</p>
      </>}
      {error && <p role="alert" className="mt-3 text-xs leading-5 text-brand">{error}</p>}
      <Button className="mt-5 w-full" disabled={busy} onClick={paid ? onClose : () => { setError(''); setStep('methods') }}>{paid ? 'Kembali ke pesanan' : 'Coba pembayaran lagi'}</Button>
      {paid && <button type="button" onClick={onReceipt} className="mt-1 min-h-11 w-full text-xs font-semibold text-brand">Lihat bukti pembayaran</button>}
    </> : <>
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-canvas p-3.5"><div><p className="text-[11px] text-ink/55">Total pembayaran</p><p className="mt-1 text-xl font-bold tabular-nums">{rupiah(order.invoice?.total ?? total)}</p></div><span className="text-[11px] font-medium text-ink/55">LaundryMoe</span></div>
      {step === 'methods' ? <>
        <fieldset className="space-y-2">
          <legend className="mb-3 text-sm font-bold">Pilih metode pembayaran</legend>
          {DEMO_PAYMENT_METHODS.map(item => {
            const Icon = item.id === 'qris' ? QrCode : Landmark
            return <label key={item.id} className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border p-3 ${method === item.id ? 'border-brand bg-brand-soft/50' : 'border-ink/10 bg-white'}`}>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-brand"><Icon className="size-5" /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{item.label}</span><span className="mt-1 block text-[11px] leading-4 text-ink/55">{item.description}</span></span>
              <input type="radio" name="demo-doku-method" value={item.id} checked={method === item.id} onChange={() => setMethod(item.id)} className="size-4 shrink-0 accent-brand" />
            </label>
          })}
        </fieldset>
        {error && <p role="alert" className="mt-3 text-xs leading-5 text-brand">{error}</p>}
        <Button className="mt-5 w-full" disabled={busy} onClick={start}>Lanjutkan pembayaran</Button>
        <button type="button" onClick={onBack} className="mt-1 flex min-h-11 w-full items-center justify-center gap-1.5 text-xs font-medium text-ink/60"><ArrowLeft className="size-3.5" />Rincian tagihan</button>
      </> : <>
        <div className="rounded-[20px] border border-ink/10 p-4 text-center">
          <h3 className="text-sm font-bold">{selected.label}</h3>
          {method === 'qris' ? <>
            <div className="mx-auto my-4 grid size-36 place-items-center rounded-2xl border border-ink/10 bg-white"><QrCode aria-label="Ilustrasi QRIS prototype" className="size-28 text-ink" strokeWidth={1.5} /></div>
            <p className="text-xs text-ink/60">QRIS demo, bukan untuk pembayaran nyata.</p>
          </> : <>
            <p className="mt-4 text-[11px] text-ink/55">Nomor virtual account demo</p>
            <p className="mt-2 break-all font-mono text-lg font-bold tracking-wide">{reference}</p>
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(reference); setCopied(true) } catch { setError('Nomor belum tersalin. Salin nomor virtual account secara manual.') } }} className="mx-auto mt-1 flex min-h-11 items-center gap-1.5 px-3 text-xs font-semibold text-brand"><Copy className="size-3.5" />{copied ? 'Tersalin' : 'Salin nomor'}</button>
          </>}
          <p role="timer" aria-label="Sisa waktu pembayaran" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-[11px] font-medium tabular-nums text-ink/65"><Clock3 className="size-3.5" />Selesaikan dalam {Math.floor(remaining / 60).toString().padStart(2, '0')}:{(remaining % 60).toString().padStart(2, '0')}</p>
        </div>
        {error && <p role="alert" className="mt-3 text-xs leading-5 text-brand">{error}</p>}
        <Button className="mt-4 w-full" disabled={busy || remaining === 0} onClick={() => finish('succeeded')}>Simulasikan pembayaran berhasil</Button>
        <details className="mt-3 rounded-2xl border border-ink/10 px-3">
          <summary className="cursor-pointer py-3 text-[11px] font-medium text-ink/60">Skenario pengujian lainnya</summary>
          <div className="grid grid-cols-2 gap-2 pb-3">
            <button type="button" disabled={busy} onClick={() => finish('failed')} className="min-h-11 rounded-xl bg-brand-soft px-2 text-[11px] font-semibold text-brand">Pembayaran gagal</button>
            <button type="button" disabled={busy} onClick={() => finish('expired')} className="min-h-11 rounded-xl bg-canvas px-2 text-[11px] font-semibold text-ink/65">Sesi kedaluwarsa</button>
          </div>
        </details>
        <button type="button" onClick={() => { setError(''); setStep('methods') }} className="mt-1 min-h-11 w-full text-xs font-medium text-ink/60">Ganti metode pembayaran</button>
      </>}
    </>}
  </>
}
