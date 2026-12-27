import { useEffect, useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { Sheet } from '@laundrymoe/ui/ui'
import type { Order } from '@laundrymoe/domain/data'
import { displayText } from '@laundrymoe/domain/displayText'
import { cancelCustomerOrder } from '@laundrymoe/domain/prototype'
import { cancellationTimeLabel, type CancellationEligibility } from '@laundrymoe/domain/cancellationPolicy'

const reasons = ['Salah pilih jadwal', 'Tidak ada di alamat', 'Belum jadi laundry', 'Lainnya']

export default function CancelOrderSheet({ order, eligibility, open, onClose, onCancelled }: {
  order: Order; eligibility: CancellationEligibility; open: boolean; onClose: () => void; onCancelled: () => void
}) {
  const [phase, setPhase] = useState<'reason' | 'confirm'>('reason')
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) { setPhase('reason'); setReason(''); setOther(''); setError(''); setBusy(false) } }, [open, order.id])
  const selected = reason === 'Lainnya' ? other.trim() : reason
  const ready = !!selected && (reason !== 'Lainnya' || selected.length >= 5) && selected.length <= 300 && eligibility.allowed && !busy
  const confirm = () => {
    if (!ready) return
    setBusy(true); setError('')
    try { cancelCustomerOrder(order.id, selected); onCancelled() }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Pembatalan belum tersimpan. Coba lagi.'); setBusy(false) }
  }
  return <Sheet open={open} onClose={onClose} title={phase === 'reason' ? 'Batalkan pesanan' : 'Batalkan pesanan?'} variant="verification" footer={<div className="cancel-sheet-actions"><button type="button" className="cancel-pill is-outline" onClick={onClose} disabled={busy}>Tetap lanjutkan</button><button type="button" className="cancel-pill is-primary" disabled={!ready} onClick={phase === 'reason' ? () => { setError(''); setPhase('confirm') } : confirm}>{busy ? 'Membatalkan…' : phase === 'reason' ? 'Lanjutkan' : 'Batalkan pesanan'}</button></div>}>
    <div className="cancel-sheet-content">
      <p className="cancel-sheet-intro">{phase === 'reason' ? 'Pilih alasan pembatalan pesananmu.' : 'Penjemputan untuk pesanan ini akan dibatalkan dan jadwalnya dilepas.'}</p>
      <div className="cancel-sheet-context"><CalendarClock size={19} aria-hidden="true" /><div><span>Jadwal jemput</span><strong>{displayText(order.pickupSlot)}</strong>{eligibility.deadline && <p>Batas pembatalan {cancellationTimeLabel(eligibility.deadline)}</p>}</div></div>
      {phase === 'reason' ? <><div className="cancel-reasons" role="radiogroup" aria-label="Alasan pembatalan">{reasons.map(item => <label key={item}><span>{item}</span><input type="radio" name="cancellation-reason" value={item} checked={reason === item} disabled={!eligibility.allowed || busy} onChange={() => { setReason(item); setError('') }} /></label>)}</div>{reason === 'Lainnya' && <label className="cancel-other"><span>Alasanmu</span><textarea aria-label="Alasan pembatalan lainnya" value={other} onChange={event => { setOther(event.target.value); setError('') }} rows={3} maxLength={300} placeholder="Ceritakan alasannya, minimal 5 karakter" disabled={!eligibility.allowed || busy} /></label>}</> : <dl className="cancel-confirm-summary"><div><dt>No. pesanan</dt><dd>{order.code}</dd></div><div><dt>Alasan</dt><dd>{selected}</dd></div><div><dt>Pembayaran</dt><dd>Belum ada pembayaran</dd></div></dl>}
      {phase === 'confirm' && <button type="button" className="cancel-edit-reason" onClick={() => { setError(''); setPhase('reason') }} disabled={busy}>Ubah alasan</button>}
      {((open && !order.cancelled && !eligibility.allowed) || error) && <p role="alert" className="cancel-sheet-error">{error || eligibility.reason}</p>}
      {phase === 'reason' && eligibility.allowed && <p className="cancel-sheet-policy">Pembatalan mandiri tersedia paling lambat 2 jam sebelum awal jadwal jemput, selama penjemputan belum berjalan atau masuk jadwal pelaksanaan kurir.</p>}
    </div>
  </Sheet>
}
