import type { ReactNode } from 'react'
import { FileText } from 'lucide-react'
import { estimateIncomplete, lineTotal, orderDiscount, rupiah, services, type Address, type Order } from '@laundrymoe/domain/data'
import { displayText } from '@laundrymoe/domain/displayText'
import { orderTotal } from '@laundrymoe/domain/prototype'

function createdLabel(value: string) {
  const local = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2})[.:](\d{2}))?/)
  if (local && Number(local[2]) >= 1 && Number(local[2]) <= 12) {
    const [, day, month, year, hour, minute] = local
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    return `${Number(day)} ${months[Number(month) - 1]} ${year}${hour ? ` · ${hour.padStart(2, '0')}.${minute}` : ''}`
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value))) return new Date(value).toLocaleString('id-ID', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit', timeZone:'Asia/Jakarta' })
  return displayText(value)
}

const addressLabel = (address?: Address) => [displayText(address?.line?.replace(/\s*[·,]\s*alamat demo\s*$/i, '') ?? 'Detail alamat belum tersedia'), address?.unit ? `Unit ${address.unit}` : '', address?.floor ? `Lantai ${address.floor}` : ''].filter(Boolean).join(' · ')

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return <div className="order-details-info"><dt>{label}</dt><dd>{children}</dd></div>
}

export default function OrderDetailsContent({ order, address, returnAddress, branchName, branchReturn, routine, onInvoice, onPay }: {
  order: Order; address: Address; returnAddress?: Address; branchName: string; branchReturn: boolean
  routine?: ReactNode; onInvoice: () => void; onPay?: () => void
}) {
  const sameAddress = !!returnAddress && (returnAddress.id === address.id && returnAddress.line === address.line)
  const lines = order.invoice?.lines ?? order.final ?? order.estimate
  const total = orderTotal(order)
  const discount = order.invoice?.discount ?? orderDiscount(order)
  const estimated = order.pricing === 'estimated'
  const unknown = estimateIncomplete(order)
  const unweighed = estimated ? services.filter(service => order.serviceIds.includes(service.id) && !lines.some(line => line.label === service.name)) : []
  const estTotal = lineTotal(order.estimate) - Math.min(order.promo?.amount ?? 0, lineTotal(order.estimate))
  const state = estimated ? 'estimated' : order.payment === 'paid' ? 'paid' : order.payment === 'pending' ? 'pending' : 'unpaid'
  const note = order.note
  return <div className="order-details-content">
    <header className="order-details-identity"><strong>{order.code}</strong><p>{createdLabel(order.createdAt)}</p></header>
    <section className="order-details-section" aria-label="Jemput dan penyerahan"><h3>Jemput & penyerahan</h3><dl className="order-details-fulfillment">
      <DetailRow label="Alamat jemput"><strong>{address.label}</strong><p className="order-details-address">{addressLabel(address)}</p></DetailRow>
      <DetailRow label="Setelah selesai">{branchReturn ? `Ambil di ${branchName}` : sameAddress ? 'Diantar ke alamat jemput' : <><strong>Diantar ke {returnAddress?.label ?? 'alamat tujuan'}</strong><p className="order-details-address">{addressLabel(returnAddress)}</p></>}</DetailRow>
      <DetailRow label="Jadwal jemput">{displayText(order.pickupSlot)}</DetailRow>
      <DetailRow label="Kantong">{order.bags} kantong</DetailRow>
      {note && <DetailRow label="Catatan"><p className="order-details-note">{displayText(note)}</p></DetailRow>}
    </dl>{routine}</section>
    <section className="order-details-section order-details-billing" aria-label={estimated ? 'Estimasi biaya' : 'Rincian tagihan'}><div className="order-details-section-heading"><h3>{estimated ? 'Estimasi biaya' : 'Rincian tagihan'}</h3>{!estimated && <span className="order-details-status" data-state={state}>{state === 'paid' ? 'Lunas' : state === 'pending' ? 'Belum terkonfirmasi' : 'Belum lunas'}</span>}</div>
      <dl className="order-details-lines">{unweighed.map(service => <div key={service.id} className="order-details-price-line" data-service="true"><dt>{service.name}</dt><dd className="order-details-unweighed">Ditimbang di cabang</dd></div>)}{lines.map((line, index) => <div key={`${line.label}-${index}`} className="order-details-price-line" data-service={!!line.unit}><dt>{displayText(line.label)}{line.unit && line.qty > 0 && <small>{line.qty.toLocaleString('id-ID')} {line.unit}</small>}</dt><dd>{estimated && line.unit && line.qty === 0 ? 'Ditimbang di cabang' : rupiah(Math.round(line.qty * line.price))}</dd></div>)}</dl>
      {order.promo && <div className="order-details-discount"><span>Promo <b>{order.promo.code}</b></span><strong>−{rupiah(discount)}</strong></div>}
      <div className="order-details-total"><span>{unknown ? 'Subtotal sementara' : estimated ? 'Estimasi total' : 'Total tagihan'}</span><strong>{rupiah(total)}</strong></div>
      {unknown && <p className="order-details-price-note">Belum termasuk layanan yang perlu ditimbang.</p>}
      {order.final && total !== estTotal && <p className="order-details-estimate-diff">Estimasi awal {rupiah(estTotal)}<span>{total >= estTotal ? '+' : '−'}{rupiah(Math.abs(total - estTotal))}</span></p>}
    </section>
    {(onPay || !estimated) && <div className="order-details-actions">{onPay && <button type="button" className="order-details-action is-primary" onClick={onPay}>{order.payment === 'pending' ? 'Lanjutkan pembayaran' : 'Bayar tagihan'}</button>}{!estimated && <button type="button" className="order-details-action is-outline" onClick={onInvoice}><FileText size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />{order.payment === 'paid' ? 'Lihat bukti pembayaran' : 'Lihat tagihan'}</button>}</div>}
  </div>
}
