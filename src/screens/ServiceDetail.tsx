import { useState, type UIEvent } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { PICKUP_FEE, rupiah, services } from '../data'
import { displayText } from '../displayText'
import { serviceDetailArtwork } from '../serviceArtwork'
import ArtIcon from '../components/ArtIcon'
import ServiceArt from '../components/ServiceArt'
import QuantityStepper from '../components/QuantityStepper'
import { Button } from '../ui'
import type { BookOpts } from './Booking'

const descriptions: Record<string, string> = {
  cks: 'Pakaian dicuci terpisah dengan deterjen dan pewangi, lalu dikeringkan, disetrika, dan dikemas rapi.',
  ckl: 'Pakaian dicuci terpisah dengan deterjen dan pewangi, lalu dikeringkan, dilipat, dan dikemas rapi.',
  str: 'Khusus pakaian yang sudah dicuci. Pakaian disetrika dan dikemas rapi tanpa pencucian.',
  bed: 'Bed cover diperiksa nodanya dan ditangani per item, lalu dikemas sesuai jenis kain.',
  jeans: 'Denim dan jaket diperiksa nodanya dan ditangani per item, lalu dikemas sesuai jenis bahan.',
  shoe: 'Sol, bagian atas, dan tali sepatu dibersihkan manual dengan pembersih khusus serta diperiksa sebelum dan sesudah perawatan.',
}
const quantityFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 })

export default function ServiceDetail({ id, onBack, onBook }: { id: string; onBack: () => void; onBook: (id: string, opts: BookOpts) => void }) {
  const service = services.find(item => item.id === id) ?? services[0]
  const artwork = serviceDetailArtwork[service.id]
  const isKg = service.unit === 'kg'
  const [qty, setQty] = useState(isKg ? 5 : 1)
  const [scrolled, setScrolled] = useState(false)
  const subtotal = qty * service.price
  const total = subtotal + PICKUP_FEE
  const category = { kiloan: 'Laundry kiloan', satuan: 'Laundry satuan', khusus: 'Perawatan khusus' }[service.category]
  const title = displayText(service.name)

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const next = event.currentTarget.scrollTop > 140
    if (next !== scrolled) setScrolled(next)
  }

  return <div className="customer-page service-detail-page">
    <header className={`service-detail-nav${scrolled ? ' is-scrolled' : ''}`}>
      <button type="button" aria-label="Kembali" className="icon-button service-detail-back" onClick={onBack}>
        <ArrowLeft size={20} strokeWidth={2} absoluteStrokeWidth className="rtl:-scale-x-100" aria-hidden="true" />
      </button>
      <span className="service-detail-nav-title" aria-hidden={!scrolled}>{title}</span>
    </header>

    <div className="service-detail-scroll" onScroll={handleScroll}>
      <div className={`service-detail-art${artwork ? ' service-detail-art-photo' : ''}`}>
        {artwork
          ? <img className="service-detail-photo" src={artwork.src} alt={artwork.alt} width={1280} height={720} draggable={false} decoding="async" />
          : <ServiceArt id={service.id} art="size-40" />}
      </div>

      <div className="service-detail-cards">
        <section className="service-detail-summary-card" aria-labelledby="service-detail-title">
          <div className="service-detail-summary-top">
            <div className="service-detail-summary-head">
              <h1 id="service-detail-title">{title}</h1>
              <span className="service-detail-category">{category}</span>
            </div>
            <div className="service-detail-price-badge" aria-label={`Harga ${rupiah(service.price)} per ${service.unit}`}>
              <strong>{rupiah(service.price)}</strong>
              <span>per {service.unit}</span>
            </div>
          </div>

          <div className="service-detail-summary-row">
            <ArtIcon name="clock" className="service-detail-row-art" />
            <div className="service-detail-row-text">
              <strong>Estimasi {service.duration}</strong>
              <span>Jemput & antar {rupiah(PICKUP_FEE)}</span>
            </div>
          </div>
        </section>

        <section className="service-detail-info-card" aria-labelledby="service-quantity-title">
          <div className="service-detail-info-top">
            <p className="service-detail-desc">{descriptions[service.id]}</p>
            <div className="service-detail-qty-row">
              <h2 id="service-quantity-title">{isKg ? 'Perkiraan berat' : 'Jumlah cucian'}</h2>
              <QuantityStepper label={service.name} value={qty} min={1} unit={service.unit} onChange={setQty} />
            </div>
          </div>
        </section>

        <section className="service-detail-payment-card" aria-labelledby="service-payment-title">
          <h2 id="service-payment-title" className="service-detail-payment-title">Rincian estimasi</h2>
          <dl className="service-estimate-list">
            <div>
              <dt>
                <span>Biaya layanan</span>
                <small>{quantityFormat.format(qty)} {service.unit} × {rupiah(service.price)}</small>
              </dt>
              <dd>{rupiah(subtotal)}</dd>
            </div>
            <div>
              <dt><span>Jemput & antar</span></dt>
              <dd>{rupiah(PICKUP_FEE)}</dd>
            </div>
            <div className="service-estimate-total">
              <dt>Total estimasi</dt>
              <dd aria-live="polite">{rupiah(total)}</dd>
            </div>
          </dl>
          <p className="service-detail-payment-note">
            <Info size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />
            <span>{isKg ? 'Berat final ditimbang di cabang. Bayar setelah tagihan terbit.' : 'Bayar setelah cabang memeriksa cucian dan tagihan terbit.'}</span>
          </p>
        </section>
      </div>
    </div>

    <div className="service-detail-dock">
      <Button className="service-detail-cta" onClick={() => onBook(service.id, { qty })}>
        <span>Lanjut ke pemesanan</span>
        <span className="service-detail-cta-total" aria-live="polite">{rupiah(total)}</span>
      </Button>
    </div>
  </div>
}
