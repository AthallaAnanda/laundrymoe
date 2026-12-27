import { displayText } from '@laundrymoe/domain/displayText'
import { dateKey, MAX_PICKUP_DAYS_AHEAD, orderTotal, usePrototype } from "@laundrymoe/domain/prototype"
import RepeatOrderPicker from '../components/RepeatOrderPicker'
import { repeatChoices, nextScheduleDate } from '@laundrymoe/domain/orderOptions'
import { pickupDateParts } from '../components/BookingDatePicker'
import { useLayoutEffect, useRef, useState } from "react"
import { useNow } from "@laundrymoe/domain/useNow"
import { paymentsClient } from "@laundrymoe/domain/payments/client"
import { syncOrderPayment } from "@laundrymoe/domain/prototype"
import { useEffect } from "react"
import { CheckCheck, ChevronRight, Headphones, FileText, History, X } from "lucide-react"
import {
  addresses,
  rupiah,
  type Order,
} from "@laundrymoe/domain/data"
import { Button, Sheet } from "@laundrymoe/ui/ui"
import PaySheet from "../components/PaySheet"
import ReceiptSheet from "../components/ReceiptSheet"
import OrderDetailsContent from '../components/OrderDetailsContent'
import CancelOrderSheet from '../components/CancelOrderSheet'
import CancelledOrder from '../components/CancelledOrder'
import PickupRescheduleSheet from '../components/PickupRescheduleSheet'
import { cancellationTimeLabel, getCancellationEligibility } from '@laundrymoe/domain/cancellationPolicy'
import Fulfillment, { type FSheet } from "../components/Fulfillment"
import OrderTracking, { TrackingContact, TrackingDestination, TrackingHero, TrackingHistory, TrackingPayment } from "../components/OrderTracking"
import { getOrderTrackingState, type TrackingAction } from "@laundrymoe/domain/orderTracking"
import { branches, useStore } from "@laundrymoe/domain/store"
import { CalendarClock, XCircle } from "lucide-react"

type DetailSheet = null | "details" | "history" | "pay" | "reschedule" | "cancel" | "receipt" | "repeat"

export default function OrderDetail({
  order,
  onBack,
  onUpdate,
  onReorder,
  onHelpCenter,
  initialAction,
}: {
  order: Order
  onBack: () => void
  onUpdate: (o: Order) => void
  onReorder: (repeatNext?: boolean) => void
  onHelpCenter: () => void
  initialAction?: 'pay' | 'pickup' | 'reschedule' | 'track' | 'reorder' | 'help'
}) {
  const now = useNow()
  useEffect(() => {
    if (!paymentsClient.configured || order.pricing !== "finalized" || order.payment === "paid" || order.cancelled || order.rejectedPrice) return
    const controller = new AbortController()
    const refresh = () => { if (!document.hidden && navigator.onLine) paymentsClient.getPayment(order.id, controller.signal).then(syncOrderPayment).catch(() => { /* Keep last known state; never infer payment success. */ }) }
    refresh()
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener("focus", refresh)
    window.addEventListener("online", refresh)
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener("focus", refresh); window.removeEventListener("online", refresh) }
  }, [order.id, order.pricing, order.payment, order.cancelled, order.rejectedPrice])
   const [sheet, setSheet] = useState<DetailSheet>(initialAction === 'pay' || initialAction === 'reschedule' ? initialAction : null)
  const [repeatDraft, setRepeatDraft] = useState(order.repeat)
  const [repeatError, setRepeatError] = useState('')
  const allOrders = usePrototype(state => state.orders)
  const nextDay = order.repeat && order.repeatSchedule ? nextScheduleDate(order.repeatSchedule, order.repeat, dateKey(-1)) : undefined
  const nextCreated = allOrders.some(item => item.repeatParentId === order.id && !item.cancelled)
  const nextBookable = !!nextDay && nextDay <= dateKey(MAX_PICKUP_DAYS_AHEAD) && !order.repeatPaused && !nextCreated
   const [fsheet, setFsheet] = useState<FSheet>(initialAction === 'pickup' ? 'pickup' : null)
  const tracking = getOrderTrackingState(order)
  const page = useRef<HTMLDivElement>(null)
  const badgeState = tracking.exception ? 'exception' : tracking.state === 'complete' ? 'complete' : tracking.phaseIndex
  const previousBadge = useRef(badgeState)
  useLayoutEffect(() => {
    if (previousBadge.current === badgeState) return
    previousBadge.current = badgeState
    const badge = page.current?.querySelector('.tracking-phase-badge')
    const fade = badge?.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 150, easing: 'cubic-bezier(.23,1,.32,1)' })
    return () => fade?.cancel()
  }, [badgeState])
  const batches = usePrototype(state => state.batches)
  const locked = batches.some(batch => batch.locked && batch.orderIds.includes(order.id) && !batch.completedOrderIds?.includes(order.id))
  const branch = branches.find((b) => b.id === order.branchId) ?? branches[0]
  const slots = usePrototype(st => st.slots)
  const cancellation = getCancellationEligibility(order, slots, batches, now)
  const stored = useStore((st) => st.addresses)
  const address =
    order.addressSnapshot ??
    stored.find((a) => a.id === order.addressId) ??
    addresses.find((a) => a.id === order.addressId) ??
    stored[0] ?? addresses[0]
  const editable = order.stage === 0 && !order.cancelled && !order.rejectedPrice && !locked
  const returnAddress = order.returnAddressSnapshot ?? (order.returnAddressId && order.returnAddressId !== order.addressId ? stored.find(item => item.id === order.returnAddressId) : address)
  const total = orderTotal(order)

  const openSheet = (next: DetailSheet) => { setFsheet(null); setSheet(next) }
  const openFulfillment = (next: FSheet) => { setSheet(null); setFsheet(next) }
  const act = (action: TrackingAction) => {
    if (action === 'pay' || action === 'reschedule') openSheet(action)
    else if (action === 'pickup') openFulfillment(action)
    else if (action === 'help') onHelpCenter()
    else if (action === 'reorder') onReorder()
  }
  const claimLabels = { submitted: 'Klaim sudah terkirim', need_info: 'Klaim menunggu balasanmu', reviewing: 'Klaim sedang ditinjau', approved: order.claim?.refundApproved ? 'Pengembalian dana disetujui' : 'Klaim disetujui', rejected: 'Klaim tidak disetujui', refunded: 'Dana sudah dikembalikan' }
  const invoiceCard = <TrackingPayment order={order} presentation={tracking} onInvoice={() => openSheet('receipt')} />
  const paymentFirst = ['unpaid', 'pending'].includes(tracking.payment)

  return (
    <div ref={page} className="customer-page tracking-page" data-state={tracking.state} data-exception={tracking.exception} data-map={!!tracking.mapLeg} data-primary={!!tracking.primary}>
      {tracking.state === 'cancelled' ? <CancelledOrder order={order} address={address} onBack={onBack} onHelp={onHelpCenter} onDetails={() => openSheet('details')} onReorder={() => onReorder()} /> : <>
        <header className={`tracking-hero ${tracking.mapLeg ? 'tracking-hero-map' : ''}`}>
          <div className="tracking-hero-top"><button type="button" onClick={onBack} aria-label="Kembali" className="icon-button"><X size={23} /></button><div className="tracking-page-identity"><h1>Lacak pesanan</h1><span>{order.code}</span></div><button type="button" onClick={onHelpCenter} aria-label="Bantuan pesanan" className="icon-button"><Headphones className="size-5" /></button></div>
          {tracking.state === 'complete' && <CheckCheck className="tracking-complete-decoration" aria-hidden="true" />}
          {!tracking.mapLeg && <TrackingHero order={order} presentation={tracking} onJourney={() => openSheet('history')} />}
          {!tracking.mapLeg && <svg className="tracking-header-wave" viewBox="0 0 400 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H400V6C344 4 322 1 290 6S234 10 205 6S134 1 103 6S44 10 0 6Z" fill="currentColor" /></svg>}
        </header>
        <main className="tracking-main">
          {tracking.mapLeg && <OrderTracking order={order} presentation={tracking} onJourney={() => openSheet('history')} />}
          <TrackingContact order={order} presentation={tracking} onHelp={onHelpCenter} />
          {paymentFirst && invoiceCard}
          {!tracking.mapLeg && <OrderTracking order={order} presentation={tracking} onJourney={() => openSheet('history')} />}
          <TrackingDestination order={order} presentation={tracking} onHelp={onHelpCenter} onChange={editable && !order.pickupFailure ? () => openSheet('reschedule') : tracking.phase === 'ready' && !tracking.exception && order.stage === 6 ? () => openFulfillment('return') : undefined} />
          {!paymentFirst && invoiceCard}
        {tracking.state === 'complete' && <>
          {order.repeat && <section className="rounded-2xl bg-brand-soft/70 p-4"><p className="text-xs font-bold text-brand">Jadwal rutin</p><p className="mt-1 text-xs leading-5 text-ink/55">{order.repeatPaused ? 'Jadwal rutin sedang dijeda.' : nextCreated ? 'Pesanan berikutnya sudah dibuat.' : nextDay ? `Jadwal berikutnya ${pickupDateParts(nextDay).full}. Konfirmasi sebelum penjemputan.` : 'Jadwal rutin tersimpan di detail pesanan.'}</p>{nextBookable && <button type="button" onClick={() => onReorder(true)} className="mt-2 min-h-11 text-xs font-bold text-brand">Konfirmasi penjemputan berikutnya</button>}</section>}
          {order.claim && <section className="rounded-2xl bg-amber-50 p-4"><p className="text-xs font-bold text-amber-900">{claimLabels[order.claim.status]}</p><p className="mt-1 text-xs leading-5 text-amber-800/70">{order.claim.decision || 'Lihat tanggapan tim kami di Permintaan bantuan pada Pusat bantuan.'}</p></section>}
        </>}
          <section className="tracking-order-actions tracking-shortcuts" aria-label="Aksi pesanan">
            <button type="button" onClick={() => openSheet('details')} className="tracking-action-row"><FileText size={19} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Detail pesanan</span><ChevronRight size={19} aria-hidden="true" /></button>
            <button type="button" onClick={() => openSheet('history')} className="tracking-action-row"><History size={19} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Rincian perjalanan</span><ChevronRight size={19} aria-hidden="true" /></button>
            {order.stage === 0 && !order.cancelled && !order.rejectedPrice && <div className="cancel-order-entry"><button type="button" onClick={() => openSheet('cancel')} disabled={!cancellation.allowed} aria-describedby="cancellation-cutoff" className="tracking-action-row"><XCircle size={19} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Batalkan pesanan</span><ChevronRight size={19} aria-hidden="true" /></button><p id="cancellation-cutoff">{cancellation.allowed && cancellation.deadline ? `Bisa dibatalkan hingga ${cancellationTimeLabel(cancellation.deadline)}.` : cancellation.reason}</p></div>}
          </section>
      </main>
        {tracking.primary && <footer className="tracking-actions">{tracking.primary.action === 'pay' && <div className="tracking-action-summary"><span>Tagihan final</span><strong>{rupiah(total)}</strong></div>}<Button className="w-full" onClick={() => act(tracking.primary!.action)}>{tracking.primary.label}</Button></footer>}
      </>}

      <Fulfillment order={order} onUpdate={onUpdate} sheet={fsheet} setSheet={openFulfillment} />
      <Sheet open={sheet === 'details'} onClose={() => setSheet(null)} title="Detail pesanan">
        <OrderDetailsContent order={order} address={address} returnAddress={returnAddress} branchName={branch.name} branchReturn={tracking.branchReturn} onInvoice={() => openSheet('receipt')} onPay={tracking.payment !== 'hidden' && ['unpaid', 'pending'].includes(tracking.payment) ? () => openSheet('pay') : undefined} routine={order.repeat ?
              <div className="order-details-repeat">
                <div className="order-details-repeat-top"><CalendarClock size={18} /><div><strong>Jadwal rutin</strong><p>{repeatChoices.find(choice => choice.value === order.repeat)?.description} · {order.repeatPaused ? 'dijeda' : 'aktif'}</p></div><button type="button" aria-label="Atur jadwal rutin" onClick={() => { setRepeatDraft(order.repeat); setRepeatError(''); setSheet('repeat') }}>Atur</button></div>
                {nextDay && <p className="mt-3 text-xs leading-5 text-ink/65">Jadwal berikutnya {pickupDateParts(nextDay).full}</p>}
                {!order.repeatPaused && !nextCreated && <><button type="button" disabled={!nextBookable} onClick={() => onReorder(true)} className="mt-3 min-h-11 w-full rounded-xl bg-brand px-3 text-xs font-semibold text-white disabled:opacity-40">Konfirmasi penjemputan berikutnya</button>{!nextBookable && <p className="mt-2 text-xs leading-5 text-ink/55">Pemesanan dibuka 7 hari sebelum jadwal berikutnya</p>}</>}
                {nextCreated && <p className="mt-2 text-xs leading-5 text-ink/55">Pesanan berikutnya sudah dibuat. Pengulangan dilanjutkan dari pesanan tersebut</p>}
              </div>
            : undefined} />
      </Sheet>
       <Sheet open={sheet === 'history'} onClose={() => setSheet(null)} title="Perjalanan cucianmu" variant="verification"><TrackingHistory order={order} /></Sheet>
      <PaySheet order={order} total={total} open={sheet === "pay"} onClose={() => setSheet(null)} onReceipt={() => setSheet('receipt')} />
      <ReceiptSheet order={order} open={sheet === "receipt"} onClose={() => setSheet(null)} showBrandMark={false} />
      <Sheet open={sheet === 'repeat'} onClose={() => setSheet(null)} title="Atur jadwal rutin">
        <RepeatOrderPicker value={repeatDraft} onChange={setRepeatDraft} day={order.repeatSchedule?.day} lastDay={order.repeatSchedule?.lastDay} time={order.pickupSlot.split(',').pop()?.trim()} />
        {repeatError && <p role="alert" className="mt-3 text-xs leading-5 text-brand">{repeatError}</p>}
        <Button className="mt-4 w-full" onClick={() => {
          try {
            const schedule = order.repeatSchedule
            const repeatSchedule = repeatDraft && schedule ? { ...schedule, day: repeatDraft === order.repeat ? schedule.day : schedule.lastDay ?? schedule.day } : undefined
            onUpdate({ ...order, repeat: repeatDraft, repeatPaused: repeatDraft ? order.repeatPaused : undefined, repeatSchedule }); setSheet(null)
          }
          catch (error) { setRepeatError(error instanceof Error ? error.message : 'Gagal menyimpan pengulangan') }
        }}>{repeatDraft ? 'Simpan jadwal rutin' : 'Hentikan jadwal rutin'}</Button>
        {order.repeat && <Button variant="ghost" className="mt-3 w-full" onClick={() => {
          try { onUpdate({ ...order, repeatPaused: !order.repeatPaused }); setSheet(null) }
          catch (error) { setRepeatError(error instanceof Error ? error.message : 'Gagal mengubah pengulangan') }
        }}>{order.repeatPaused ? 'Lanjutkan jadwal rutin' : 'Jeda jadwal rutin'}</Button>}
      </Sheet>
      <PickupRescheduleSheet order={order} slots={slots} open={sheet === 'reschedule'} allowed={!locked && (editable || tracking.state === 'pickup-failed')} onClose={() => setSheet(null)} onUpdate={onUpdate} />

      <CancelOrderSheet order={order} eligibility={cancellation} open={sheet === 'cancel'} onClose={() => setSheet(null)} onCancelled={() => { setSheet(null); document.querySelector('.customer-scroller')?.scrollTo({ top:0, behavior:'auto' }) }} />
    </div>
  )
}
