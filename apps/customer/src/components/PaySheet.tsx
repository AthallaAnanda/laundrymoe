import { useEffect, useRef, useState } from 'react'
import { ShieldCheck, Wallet } from 'lucide-react'
import { lineTotal, orderDiscount, rupiah, type Order } from '@laundrymoe/domain/data'
import { displayText } from '@laundrymoe/domain/displayText'
import { Button, Sheet } from '@laundrymoe/ui/ui'
import { paymentsClient, PAYMENT_UNAVAILABLE } from '@laundrymoe/domain/payments/client'
import { syncOrderPayment } from '@laundrymoe/domain/prototype'
import type { Checkout } from '@laundrymoe/domain/payments/contracts'
import DemoDokuCheckout from './DemoDokuCheckout'

export default function PaySheet({ order, total, open, onClose, onReceipt }: { order: Order; total: number; open: boolean; onClose: () => void; onReceipt: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [demoOpen, setDemoOpen] = useState(false)
  const [demoTitle, setDemoTitle] = useState('Pembayaran DOKU')
  const key = useRef<{ invoiceId: string; value: string }>()
  const request = useRef<AbortController>()
  const currentOrder = useRef(order.id)
  currentOrder.current = order.id
  useEffect(() => {
    setError(''); setBusy(false)
    // Preserve the current view until the sheet finishes sliding out.
    if (open) setDemoOpen(!paymentsClient.configured && order.paymentSource === 'demo' && order.checkout?.status === 'pending')
    return () => request.current?.abort()
  }, [open, order.id])
  const demo = !paymentsClient.configured && !!order.invoice?.id.startsWith('demo-invoice-')
  const available = (paymentsClient.configured || demo) && order.pricing === 'finalized' && !!order.invoice && !order.cancelled && !order.rejectedPrice && order.payment !== 'paid'
  const lines = order.invoice?.lines ?? order.final ?? order.estimate
  const subtotal = order.invoice?.subtotal ?? lineTotal(lines)
  const discount = order.invoice?.discount ?? orderDiscount(order)

  const pay = async () => {
    if (!available || busy || !order.invoice) return
    if (demo) { setDemoOpen(true); return }
    const orderId = order.id
    const controller = new AbortController()
    request.current = controller
    setBusy(true); setError('')
    try {
      const invoice = await paymentsClient.getInvoice(orderId, controller.signal)
      if (invoice.id !== order.invoice.id || invoice.total !== total) throw new Error('Tagihan berubah. Muat ulang pesanan dan periksa rinciannya sebelum membayar.')
      const snapshot = await paymentsClient.getPayment(orderId, controller.signal)
      syncOrderPayment(snapshot)
      if (snapshot.payment === 'paid') { onClose(); return }
      let checkout: Checkout | undefined = snapshot.checkout
      if (!checkout || checkout.status !== 'pending' || Date.parse(checkout.expiresAt) <= Date.now()) {
        if (!key.current || key.current.invoiceId !== invoice.id) key.current = { invoiceId: invoice.id, value: crypto.randomUUID() }
        checkout = await paymentsClient.createCheckout(orderId, key.current.value, controller.signal)
        key.current = undefined // Only discard the key after a definite server response.
      }
      if (checkout.invoiceId !== invoice.id || checkout.status !== 'pending' || !checkout.url || Date.parse(checkout.expiresAt) <= Date.now()) throw new Error('Pembayaran belum dapat dilanjutkan. Periksa kembali status tagihan.')
      if (controller.signal.aborted || currentOrder.current !== orderId) return
      window.location.assign(checkout.url)
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : PAYMENT_UNAVAILABLE)
    } finally { if (!controller.signal.aborted) setBusy(false) }
  }

  const showDemo = demo && demoOpen

  return <Sheet open={open} onClose={onClose} title={showDemo ? demoTitle : 'Bayar tagihan'} footer={!showDemo ? <>
    <Button className="w-full" disabled={!available || busy} onClick={pay}>{busy ? 'Menyiapkan pembayaran…' : order.payment === 'pending' ? 'Lanjutkan pembayaran' : 'Bayar melalui DOKU'}</Button>
  </> : undefined}>
    {showDemo ? <DemoDokuCheckout order={order} total={total} onBack={() => setDemoOpen(false)} onClose={onClose} onReceipt={onReceipt} onTitleChange={setDemoTitle} /> : <>
    <div className="payment-amount">
      <p>Tagihan final</p>
      <strong className="tabular-nums">{rupiah(total)}</strong>
      <small>{order.invoice?.number ?? order.code}</small>
    </div>
    <details className="disclosure mt-4"><summary>Rincian tagihan</summary><section className="disclosure-body" aria-label="Rincian harga">
      <dl className="space-y-3">
        {lines.map((line, index) => <div key={`${line.label}-${index}`} className="flex justify-between gap-4 text-xs">
          <dt className="min-w-0"><span className="block font-medium leading-5 text-ink/80">{displayText(line.label)}</span><span className="mt-0.5 block text-[11px] leading-4 text-ink/55">{line.qty.toLocaleString('id-ID')}{line.unit ? ` ${line.unit}` : ''} × {rupiah(line.price)}</span></dt>
          <dd className="shrink-0 pt-0.5 font-semibold tabular-nums">{rupiah(Math.round(line.qty * line.price))}</dd>
        </div>)}
      </dl>
      <dl className="mt-3 space-y-2 border-t border-ink/10 pt-3 text-xs">
        <div className="flex justify-between gap-3 text-ink/65"><dt>Subtotal</dt><dd className="tabular-nums">{rupiah(subtotal)}</dd></div>
        {discount > 0 && <div className="flex justify-between gap-3 text-brand"><dt>Diskon{order.promo?.code ? ` (${order.promo.code})` : ''}</dt><dd className="shrink-0 tabular-nums">−{rupiah(discount)}</dd></div>}
        <div className="flex items-center justify-between gap-3 font-bold"><dt>Total pembayaran</dt><dd className="text-base tabular-nums text-brand">{rupiah(total)}</dd></div>
      </dl>
    </section></details>
    <div className="mt-4 flex items-center gap-3 rounded-2xl bg-canvas p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-brand"><Wallet className="size-[18px]" /></span>
      <div className="min-w-0"><h3 className="text-xs font-bold">Pembayaran melalui DOKU</h3><p className="mt-1 text-[11px] leading-4 text-ink/60">{demo ? 'Simulasi pembayaran. Tidak ada uang yang ditransaksikan.' : 'Pilih metode pembayaran di halaman DOKU.'}</p></div>
    </div>
    <p className="mt-4 flex items-start gap-2 text-[15px] text-ink/60"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" />Cucian diserahkan setelah pembayaran lunas.</p>
    {!paymentsClient.configured && !demo && <p role="status" className="mt-4 rounded-2xl bg-brand-soft p-3 text-xs leading-5 text-brand">{PAYMENT_UNAVAILABLE}</p>}
    {error && <p role="alert" className="mt-4 text-xs leading-5 text-brand">{error}</p>}
    </>}
  </Sheet>
}
