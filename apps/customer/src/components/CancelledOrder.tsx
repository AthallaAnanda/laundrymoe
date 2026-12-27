import { ChevronRight, Headphones, ShoppingBag, X } from 'lucide-react'
import { services, type Address, type Order } from '@laundrymoe/domain/data'
import { displayText } from '@laundrymoe/domain/displayText'
import { cancellationTimeLabel } from '@laundrymoe/domain/cancellationPolicy'
import ServiceArt from './ServiceArt'
import { TrackingDestination } from './OrderTracking'
import { getOrderTrackingState } from '@laundrymoe/domain/orderTracking'

export default function CancelledOrder({ order, address, onBack, onHelp, onDetails, onReorder }: {
  order: Order; address: Address; onBack: () => void; onHelp: () => void; onDetails: () => void; onReorder: () => void
}) {
  const cancellation = order.cancelled!
  const selected = services.filter(service => order.serviceIds.includes(service.id))
  const paid = order.payment === 'paid'
  return <div className="cancelled-order">
    <header className="cancelled-order-hero"><div className="cancelled-order-controls"><button type="button" onClick={onBack} aria-label="Kembali" className="icon-button"><X size={23} /></button><span>{order.code}</span><button type="button" onClick={onHelp} aria-label="Bantuan pesanan" className="icon-button"><Headphones size={20} /></button></div></header>
    <section className="cancelled-order-status" role="status"><div><span className="tracking-order-icon" aria-hidden="true"><ShoppingBag size={23} /></span><h1>Pesanan dibatalkan</h1></div><p>{cancellation.by === 'customer' ? 'Atas permintaanmu.' : cancellation.by === 'staff' ? 'Pembatalan dicatat oleh cabang.' : 'Pembatalan pesanan tercatat.'}</p></section>
    <main className="cancelled-order-main">
      <section className="cancelled-order-summary" aria-label="Informasi pembatalan"><dl><div><dt>Alasan pembatalan</dt><dd>{displayText(cancellation.reason)}</dd></div>{cancellation.at && Number.isFinite(Date.parse(cancellation.at)) && <div><dt>Dibatalkan pada</dt><dd>{cancellationTimeLabel(cancellation.at)}</dd></div>}{cancellation.by === 'customer' && <div><dt>Slot penjemputan</dt><dd className="cancelled-released">Dilepas</dd></div>}<div><dt>Pembayaran</dt><dd>{paid ? 'Lunas' : order.payment === 'pending' ? 'Menunggu konfirmasi' : 'Belum ada pembayaran'}</dd></div></dl>{(paid || order.payment === 'pending') && <p className="cancelled-payment-note">Hubungi cabang untuk tindak lanjut pembayaran pada pesanan ini.</p>}</section>
      <TrackingDestination order={{ ...order, addressSnapshot: order.addressSnapshot ?? address }} presentation={getOrderTrackingState(order)} />
      <section className="cancelled-order-items"><h2>Cucian yang dibatalkan</h2>{selected.map(service => { const line = (order.invoice?.lines ?? order.final ?? order.estimate).find(line => line.label === service.name); return <div key={service.id}><ServiceArt id={service.id} className="size-11 rounded-lg" art="size-9" /><span><strong>{service.name}</strong><small>{line && line.qty > 0 ? `${order.pricing === 'estimated' && line.unit === 'kg' ? 'Perkiraan ' : ''}${line.qty.toLocaleString('id-ID')} ${line.unit}` : service.unit === 'kg' ? 'Berat belum ditentukan' : 'Jumlah belum ditentukan'}</small></span></div> })}</section>
      <button type="button" onClick={onHelp} className="cancelled-order-help"><Headphones size={18} /><span>Bantuan pembatalan</span><ChevronRight size={18} /></button>
    </main>
    <footer className="tracking-actions cancelled-order-actions"><button type="button" onClick={onDetails} className="cancel-pill is-outline">Detail pesanan</button><button type="button" onClick={onReorder} className="cancel-pill is-primary">Pesan lagi</button></footer>
  </div>
}
