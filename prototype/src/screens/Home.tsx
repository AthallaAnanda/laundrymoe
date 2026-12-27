import { useState } from 'react'
import pickupHeadline from '../assets/brand/headline-jemput.svg'
import { ArrowRight, Bell, ChevronDown, ChevronRight, LayoutGrid, MapPin, Search, Ticket } from 'lucide-react'
import ArtIcon from '../components/ArtIcon'
import OrderSummaryCard from '../components/OrderSummaryCard'
import ServiceArt from '../components/ServiceArt'
import HomePromos from '../components/HomePromos'
import { rupiah, services, statusOf, type Order } from '../data'
import { serviceShort } from '../illustrations'
import { useStore } from '../store'
import { vouchers } from '../orderOptions'
import { Sheet } from '../ui'
import type { BookOpts } from './Booking'

export default function Home({ orders, onBook, onService, onOpenOrder, onServices, onNotifications }: {
  orders: Order[]; onBook: (serviceId?: string, opts?: BookOpts) => void; onService: (id: string) => void
  onOpenOrder: (id: string) => void; onServices: (query?: string) => void; onNotifications: () => void
}) {
  const address = useStore(state => state.addresses[0])
  const unread = useStore(state => state.notifs.filter(item => !item.read).length)
  const [query, setQuery] = useState('')
  const [showVouchers, setShowVouchers] = useState(false)
  const active = orders.filter(order => order.stage < 9 && !order.cancelled && order.disposition !== 'returned')
  const featured = active.find(order => statusOf(order).action) ?? active[0]
  const firstOrder = !orders.some(order => !order.cancelled)
  const availableVouchers = vouchers.filter(voucher => !voucher.newUser || firstOrder)
  const highlightedVoucher = availableVouchers[0]
  const chooseVoucher = (code: string) => { setShowVouchers(false); onBook(undefined, { promo: code }) }
  return <div className="customer-page home-page">
    <header className="home-brand-header">
      <div className="home-address-row">
        <button onClick={() => onBook()} className="home-address" aria-label={`Pilih alamat jemput, ${address?.label ?? 'belum ada alamat'}`}>
          <MapPin className="size-4 shrink-0" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          <span>Jemput di <strong>{address?.label ?? 'Pilih alamat'}</strong></span>
          <ChevronDown className="size-4 shrink-0" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
        </button>
        <button onClick={onNotifications} aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ''}`} className="icon-button relative">
          <Bell className="size-5" strokeWidth={2} absoluteStrokeWidth />
          {unread > 0 && <span className="notification-dot" />}
        </button>
      </div>
      <form className="home-search" onSubmit={event => { event.preventDefault(); onServices(query.trim()) }} role="search">
        <Search className="size-[18px] shrink-0" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
        <input type="search" aria-label="Cari layanan laundry" placeholder="Mau cuci apa hari ini?" value={query} onChange={event => setQuery(event.target.value)} enterKeyHint="search" autoComplete="off" />
        <button type="submit" aria-label="Buka hasil pencarian" className="search-submit"><ArrowRight className="size-[18px]" strokeWidth={2.2} absoluteStrokeWidth /></button>
      </form>
      <div className="home-brand-campaign"><h1><img src={pickupHeadline} width={1784} height={337} alt="Tinggal pesan, kami jemput." /></h1></div>
    </header>
    <main className="home-content">
      <section className="home-category-grid" aria-label="Layanan laundry">
        {services.map(service => <button key={service.id} onClick={() => onService(service.id)} className="home-category">
          <span className="home-category-well">
            {(service.id === 'cks' || service.id === 'str') && <span className="home-category-badge">{service.id === 'cks' ? 'Favorit' : service.duration}</span>}
            <ServiceArt id={service.id} art="home-category-image" />
          </span>
          <span>{serviceShort[service.id] ?? service.name}</span>
        </button>)}
        <button className="home-category" onClick={() => onBook()}>
          <span className="home-category-well"><ArtIcon name="truck" className="home-category-image" /></span>
          <span>Jemput</span>
        </button>
        <button className="home-category" onClick={() => onServices()}>
          <span className="home-category-well is-more"><LayoutGrid className="home-category-more" strokeWidth={2} absoluteStrokeWidth /></span>
          <span>Semua</span>
        </button>
      </section>
      {featured && <section className="home-featured-order" aria-label="Pesanan aktif">
        <div className="home-section-heading">
          <h2>Pesanan aktifmu</h2>
          <span className="home-active-count tabular-nums">{active.length} aktif</span>
        </div>
        <OrderSummaryCard order={featured} onOpen={() => onOpenOrder(featured.id)} featured />
      </section>}
      <HomePromos voucher={highlightedVoucher} onBook={() => onBook()} onVoucher={() => chooseVoucher(highlightedVoucher.code)} onService={onService} />
      <section className="home-shortcuts" aria-labelledby="home-shortcuts-title">
        <div className="home-section-heading"><h2 id="home-shortcuts-title">Cucian beres, lebih hemat</h2></div>
        <div className="home-shortcut-grid">
          <button onClick={() => setShowVouchers(true)}>
            <span className="home-shortcut-art"><Ticket className="size-5" strokeWidth={2} absoluteStrokeWidth /></span>
            <span><strong>Voucher untukmu</strong><small>{availableVouchers.length} promo tersedia</small></span>
            <ChevronRight className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </button>
          <button onClick={() => onServices()}>
            <span className="home-shortcut-art"><LayoutGrid className="size-5" strokeWidth={2} absoluteStrokeWidth /></span>
            <span><strong>Semua layanan</strong><small>Lihat perawatan</small></span>
            <ChevronRight className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </button>
        </div>
      </section>
    </main>
    <div className="home-pickup-dock">
      <button onClick={() => onBook()} aria-label="Pesan jemput cucian">
        <ArtIcon name="courier" />
        <span><strong>Cucian menumpuk? <mark>Kami jemput.</mark></strong><small>Pilih jadwalmu sekarang</small></span>
        <span className="home-dock-arrow"><ArrowRight className="size-[18px]" strokeWidth={2.2} absoluteStrokeWidth /></span>
      </button>
    </div>
    <Sheet open={showVouchers} onClose={() => setShowVouchers(false)} title="Promo untuk cucianmu">
      <p className="home-voucher-intro">Pilih promo untuk pesananmu. Syarat dan potongan dicek kembali sebelum konfirmasi.</p>
      <div className="home-voucher-list">{availableVouchers.map(voucher => <button key={voucher.code} onClick={() => chooseVoucher(voucher.code)} className="home-voucher-card"><span className="home-voucher-icon"><Ticket className="size-5" strokeWidth={2} absoluteStrokeWidth /></span><span><strong>{voucher.title}</strong><span>Min. {rupiah(voucher.min)}{voucher.max ? ` · maks. ${rupiah(voucher.max)}` : ''}{voucher.newUser ? ' · pesanan pertama' : ''}</span><b>{voucher.code}</b></span><ArrowRight className="size-[18px]" strokeWidth={2} absoluteStrokeWidth /></button>)}</div>
    </Sheet>
  </div>
}
