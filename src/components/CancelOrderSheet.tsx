import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { CalendarClock } from 'lucide-react'
import { Sheet } from '../ui'
import type { Order } from '../data'
import { displayText } from '../displayText'
import { cancelCustomerOrder } from '../prototype'
import { cancellationTimeLabel, type CancellationEligibility } from '../cancellationPolicy'

const reasons = ['Salah pilih jadwal', 'Tidak ada di alamat', 'Belum jadi laundry', 'Lainnya']
const HOLD_CONFIRM_MS = 1200

export default function CancelOrderSheet({ order, eligibility, open, onClose, onCancelled }: {
  order: Order; eligibility: CancellationEligibility; open: boolean; onClose: () => void; onCancelled: () => void
}) {
  const [phase, setPhase] = useState<'reason' | 'confirm'>('reason')
  const [phaseDir, setPhaseDir] = useState<'none' | 'forward' | 'backward'>('none')
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [holding, setHolding] = useState(false)
  const [holdPrompt, setHoldPrompt] = useState(false)
  const holdTimer = useRef<number | undefined>(undefined)
  const holdPointer = useRef<number | null>(null)
  const holdFired = useRef(false)

  const clearHold = (showHint = false) => {
    window.clearTimeout(holdTimer.current)
    holdTimer.current = undefined
    const wasHolding = holdPointer.current !== null
    holdPointer.current = null
    setHolding(false)
    if (showHint && wasHolding && !holdFired.current) setHoldPrompt(true)
  }

  useEffect(() => () => window.clearTimeout(holdTimer.current), [])
  useEffect(() => {
    if (open) {
      clearHold(false)
      holdFired.current = false
      setPhase('reason')
      setPhaseDir('none')
      setReason('')
      setOther('')
      setError('')
      setBusy(false)
      setHoldPrompt(false)
    }
  }, [open, order.id])
  const selected = reason === 'Lainnya' ? other.trim() : reason
  const ready = !!selected && (reason !== 'Lainnya' || selected.length >= 5) && selected.length <= 300 && eligibility.allowed && !busy
  const confirm = () => {
    if (!ready) return
    clearHold(false)
    setBusy(true); setError('')
    try { cancelCustomerOrder(order.id, selected); onCancelled() }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Pembatalan belum tersimpan. Coba lagi.'); setBusy(false) }
  }
  const startHold = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (phase !== 'confirm' || !ready || event.button !== 0 || !event.isPrimary) return
    holdFired.current = false
    setHoldPrompt(false)
    holdPointer.current = event.pointerId
    setHolding(true)
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* Optional */ }
    holdTimer.current = window.setTimeout(() => {
      holdFired.current = true
      holdPointer.current = null
      setHolding(false)
      confirm()
    }, HOLD_CONFIRM_MS)
  }
  const endHold = (event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) => {
    if (holdPointer.current !== event.pointerId) return
    clearHold(!cancelled)
  }
  const goConfirm = () => { setError(''); setHoldPrompt(false); setPhaseDir('forward'); setPhase('confirm') }
  const goReason = () => { clearHold(false); setError(''); setHoldPrompt(false); setPhaseDir('backward'); setPhase('reason') }
  const showOther = reason === 'Lainnya'

  return <Sheet open={open} onClose={onClose} title={phase === 'reason' ? 'Batalkan pesanan' : 'Batalkan pesanan?'} variant="verification" footer={<div className="cancel-sheet-actions"><button type="button" className="cancel-pill is-outline" onClick={onClose} disabled={busy}>Tetap lanjutkan</button>{phase === 'reason' ? <button type="button" className="cancel-pill is-primary" disabled={!ready} onClick={goConfirm}>Lanjutkan</button> : <button type="button" className="cancel-pill is-primary cancel-hold-button" data-holding={holding} disabled={!ready} onPointerDown={startHold} onPointerUp={event => endHold(event, false)} onPointerCancel={event => endHold(event, true)} onLostPointerCapture={event => endHold(event, true)} onClick={event => { if (holdFired.current) { holdFired.current = false; return } if (event.detail === 0) confirm() }}><span className="cancel-hold-label">{busy ? 'Membatalkan…' : 'Batalkan pesanan'}</span><span className="cancel-hold-fill" aria-hidden="true">{busy ? 'Membatalkan…' : 'Batalkan pesanan'}</span></button>}</div>}>
    <div className="cancel-sheet-content">
      <div key={phase} className="sheet-phase-body" data-direction={phaseDir}>
        <p className="cancel-sheet-intro">{phase === 'reason' ? 'Pilih alasan pembatalan pesananmu.' : 'Penjemputan untuk pesanan ini akan dibatalkan dan jadwalnya dilepas.'}</p>
        <div className="cancel-sheet-context"><CalendarClock size={19} aria-hidden="true" /><div><span>Jadwal jemput</span><strong>{displayText(order.pickupSlot)}</strong>{eligibility.deadline && <p>Batas pembatalan {cancellationTimeLabel(eligibility.deadline)}</p>}</div></div>
        {phase === 'reason' ? <><div className="cancel-reasons" role="radiogroup" aria-label="Alasan pembatalan">{reasons.map(item => <label key={item}><span>{item}</span><input type="radio" name="cancellation-reason" value={item} checked={reason === item} disabled={!eligibility.allowed || busy} onChange={() => { setReason(item); setError('') }} /></label>)}</div><div className="cancel-other-collapse" data-open={showOther} aria-hidden={!showOther} ref={el => { if (el) el.inert = !showOther }}><div className="cancel-other-collapse-inner"><label className="cancel-other"><span>Alasanmu</span><textarea aria-label="Alasan pembatalan lainnya" value={other} onChange={event => { setOther(event.target.value); setError('') }} rows={3} maxLength={300} placeholder="Ceritakan alasannya, minimal 5 karakter" disabled={!eligibility.allowed || busy} /></label></div></div></> : <dl className="cancel-confirm-summary"><div><dt>No. pesanan</dt><dd>{order.code}</dd></div><div><dt>Alasan</dt><dd>{selected}</dd></div><div><dt>Pembayaran</dt><dd>Belum ada pembayaran</dd></div></dl>}
        {phase === 'confirm' && <div className="cancel-confirm-meta"><button type="button" className="cancel-edit-reason" onClick={goReason} disabled={busy}>Ubah alasan</button><p role="status" aria-live="polite" className={`cancel-hold-hint${holdPrompt ? ' is-emphasized' : ''}`}>{holdPrompt ? 'Tahan tombol “Batalkan pesanan” selama 1 detik untuk mengonfirmasi.' : 'Tahan tombol “Batalkan pesanan” selama 1 detik untuk mengonfirmasi.'}</p></div>}
        {((open && !order.cancelled && !eligibility.allowed) || error) && <p role="alert" className="cancel-sheet-error">{error || eligibility.reason}</p>}
        {phase === 'reason' && eligibility.allowed && <p className="cancel-sheet-policy">Pembatalan mandiri tersedia paling lambat 2 jam sebelum awal jadwal jemput, selama penjemputan belum berjalan atau masuk jadwal pelaksanaan kurir.</p>}
      </div>
    </div>
  </Sheet>
}
