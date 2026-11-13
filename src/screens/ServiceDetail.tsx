import { useState } from 'react'
import { ArrowLeft, ChevronDown, Clock3, Info, Truck } from 'lucide-react'
import { PICKUP_FEE, rupiah, services } from '../data'
import { displayText } from '../displayText'
import { serviceDetailArtwork } from '../serviceArtwork'
import ServiceArt from '../components/ServiceArt'
import QuantityStepper from '../components/QuantityStepper'
import { Button } from '../ui'
import type { BookOpts } from './Booking'

const descriptions: Record<string, string> = {
  cks: 'Pakaian dicuci terpisah dari pelanggan lain dengan deterjen dan pewangi, lalu dikeringkan, disetrika, dan dikemas.',
  ckl: 'Pakaian dicuci terpisah dari pelanggan lain dengan deterjen dan pewangi, lalu dikeringkan, dilipat, dan dikemas.',
  str: 'Untuk pakaian yang sudah dicuci. Pakaian disetrika dan dikemas, tanpa proses pencucian.',
  bed: 'Bed cover diperiksa nodanya dan ditangani per item, lalu dikemas sesuai jenis cucian.',
  jeans: 'Denim dan jaket diperiksa nodanya dan ditangani per item, lalu dikemas sesuai jenis cucian.',
  shoe: 'Sol, bagian atas, dan tali sepatu dibersihkan secara manual dengan pembersih khusus. Kondisi sepatu diperiksa sebelum dan sesudah perawatan.',
}
export default function ServiceDetail({ id, onBack, onBook }: { id: string; onBack: () => void; onBook: (id: string, opts: BookOpts) => void }) {
  const service = services.find(item => item.id === id) ?? services[0]
  const artwork = serviceDetailArtwork[service.id]
  const isKg = service.unit === 'kg'
  const [qty, setQty] = useState(isKg ? Math.max(service.min ?? 1, 5) : 1)
  const billable = isKg ? Math.max(qty, service.min ?? 0) : qty
  const subtotal = billable * service.price
  const total = subtotal + PICKUP_FEE
  const category = { kiloan: 'Laundry kiloan', satuan: 'Laundry satuan', khusus: 'Perawatan khusus' }[service.category]
  return <div className="customer-page service-detail-page">
    <div className={`service-detail-art${artwork ? ' service-detail-art-photo' : ''}`}>
      <header className="service-detail-navigation"><button type="button" aria-label="Kembali" className="icon-button" onClick={onBack}><ArrowLeft className="size-5" /></button><span>Detail layanan</span></header>
      {artwork ? <img className="service-detail-photo" src={artwork.src} alt={artwork.alt} width={1280} height={720} draggable={false} decoding="async" /> : <ServiceArt id={service.id} art="size-40" />}
    </div>
    <div className="service-detail-content">
      <section className="service-detail-copy" aria-labelledby="service-detail-title">
        <span className="service-detail-category">{category}</span>
        <h1 id="service-detail-title">{displayText(service.name)}</h1>
        <p>{service.tagline}</p>
        <div className="service-detail-price"><strong>{rupiah(service.price)}<small> / {service.unit}</small></strong></div>
        <div className="service-detail-facts"><span><Clock3 />Estimasi {service.duration}</span>{isKg && service.min && <span>Min. tagihan {service.min} kg</span>}</div>
      </section>
      <section className="service-detail-section" aria-labelledby="service-quantity-title">
        <div className="service-quantity"><div><h2 id="service-quantity-title">{isKg ? 'Perkiraan berat' : 'Jumlah cucian'}</h2><p>{isKg ? 'Untuk menghitung estimasi biaya' : `Dihitung per ${service.unit}`}</p></div><QuantityStepper label={service.name} value={qty} min={1} unit={service.unit} onChange={setQty} /></div>
        {isKg && <p className="service-detail-note"><Info />{qty < (service.min ?? 0) ? `Berat di bawah minimum tetap ditagih ${service.min} kg.` : 'Berat final ditimbang saat tiba di cabang.'}</p>}
      </section>
      <section className="service-detail-section" aria-labelledby="service-includes-title"><h2 id="service-includes-title">Tentang layanan</h2><p className="service-detail-includes">{descriptions[service.id]}</p></section>
      <section className="service-detail-section service-estimate" aria-labelledby="service-estimate-title">
        <h2 id="service-estimate-title">Estimasi biaya</h2>
        <dl><div><dt>Layanan · {billable} {service.unit} × {rupiah(service.price)}</dt><dd>{rupiah(subtotal)}</dd></div><div><dt><Truck />Jemput & antar</dt><dd>{rupiah(PICKUP_FEE)}</dd></div><div className="service-estimate-total"><dt>Total estimasi</dt><dd aria-live="polite">{rupiah(total)}</dd></div></dl>
        <p>Tagihan final mengikuti {isKg ? 'berat' : 'jumlah'} aktual dan pemeriksaan di cabang. Bayar sebelum cucian diserahkan kembali.</p>
      </section>
        <details className="service-detail-terms"><summary>Ketentuan layanan<ChevronDown /></summary><div><p>Tarif ini memakai data demo. Tagihan tersedia setelah pemeriksaan. Cucian mulai dirawat tanpa menunggu persetujuan atau pembayaran.</p><p>Kondisi luntur atau rusak sebelumnya dicatat saat penerimaan. Batas klaim demo 48 jam sejak serah terima; setelah itu kamu bisa meminta peninjauan lanjutan.</p></div></details>
    </div>
    <footer className="action-dock service-detail-dock"><div className="service-detail-dock-row"><div><span>Total estimasi</span><strong className="tabular-nums">{rupiah(total)}</strong></div><Button onClick={() => onBook(service.id, { qty })}>Pesan jemput</Button></div><p>Tidak perlu bayar sekarang</p></footer>
  </div>
}
