import { useState } from 'react'
import pickupHeadline from '@laundrymoe/ui/assets/brand/headline-jemput.svg'
import { ArrowRight, Bell, ChevronDown, ChevronRight, LayoutGrid, Search, Ticket } from 'lucide-react'
import ArtIcon from '@laundrymoe/ui/components/ArtIcon'
import OrderSummaryCard from '../components/OrderSummaryCard'
import ServiceArt from '../components/ServiceArt'
import HomePromos from '../components/HomePromos'
import { rupiah, services, statusOf, type Order } from '@laundrymoe/domain/data'
import { serviceShort } from '@laundrymoe/ui/illustrations'
import { useStore } from '@laundrymoe/domain/store'
import { vouchers } from '@laundrymoe/domain/orderOptions'
import { Sheet } from '@laundrymoe/ui/ui'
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
      <div className="home-address-row"><button onClick={() => onBook()} className="home-address" aria-label={`Pilih alamat jemput, ${address?.label ?? 'belum ada alamat'}`}><span>Jemput di <strong>{address?.label ?? 'Pilih alamat'}</strong></span><ChevronDown className="size-4" /></button><button onClick={onNotifications} aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ''}`} className="icon-button relative"><Bell className="size-5" />{unread > 0 && <span className="notification-dot" />}</button></div>
      <form className="home-search" onSubmit={event => { event.preventDefault(); onServices(query.trim()) }} role="search"><Search className="size-5 shrink-0" /><input aria-label="Cari layanan laundry" placeholder="Mau cuci apa hari ini?" value={query} onChange={event => setQuery(event.target.value)} enterKeyHint="search" /><button type="submit" aria-label="Buka hasil pencarian" className="search-submit"><ArrowRight className="size-5" /></button></form>
      <div className="home-brand-campaign"><h1><img src={pickupHeadline} width={1784} height={337} alt="Tinggal pesan, kami jemput." /></h1></div>
      <svg className="home-brand-wave" viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H400V8C345 4 332 3 300 7S238 12 208 7S130 2 100 7S44 11 0 7Z" fill="currentColor" /></svg>
    </header>
    <main className="home-content">
      <section className="home-category-grid" aria-label="Layanan laundry">{services.map(service => <button key={service.id} onClick={() => onService(service.id)} className="home-category">
        {(service.id === 'cks' || service.id === 'str') && <span className="home-category-badge">{service.id === 'cks' ? 'Favorit' : service.duration}</span>}
        <ServiceArt id={service.id} art="home-category-image" /><span>{serviceShort[service.id] ?? service.name}</span>
      </button>)}<button className="home-category" onClick={() => onBook()}><ArtIcon name="truck" className="home-category-image" /><span>Jemput</span></button><button className="home-category" onClick={() => onServices()}><LayoutGrid className="home-category-more" /><span>Semua</span></button></section>
      {featured && <section className="home-featured-order" aria-label="Pesanan aktif"><div className="home-section-heading"><div><h2>Pesanan aktifmu</h2><p>{active.length} pesanan aktif</p></div></div><OrderSummaryCard order={featured} onOpen={() => onOpenOrder(featured.id)} featured /></section>}
      <HomePromos voucher={highlightedVoucher} onBook={() => onBook()} onVoucher={() => chooseVoucher(highlightedVoucher.code)} onService={onService} />
      <section className="home-shortcuts" aria-labelledby="home-shortcuts-title"><div className="home-section-heading"><h2 id="home-shortcuts-title">Cucian beres, lebih hemat</h2></div><div className="home-shortcut-grid"><button onClick={() => setShowVouchers(true)}><span className="home-shortcut-art"><Ticket /></span><span><strong>Voucher untukmu</strong><small>{availableVouchers.length} promo tersedia</small></span><ChevronRight size={16} /></button><button onClick={() => onServices()}><span className="home-shortcut-art"><LayoutGrid /></span><span><strong>Semua layanan</strong><small>Temukan perawatan</small></span><ChevronRight size={16} /></button></div></section>
    </main>
    <div className="home-pickup-dock"><button onClick={() => onBook()} aria-label="Pesan jemput cucian"><ArtIcon name="courier" /><span><strong>Cucian menumpuk? <mark>Kami jemput.</mark></strong><small>Pilih jadwalmu sekarang</small></span><span className="home-dock-arrow"><ArrowRight size={20} /></span></button></div>
    <Sheet open={showVouchers} onClose={() => setShowVouchers(false)} title="Promo untuk cucianmu"><p className="home-voucher-intro">Pilih promo untuk pesananmu. Syarat dan potongan dicek kembali sebelum konfirmasi.</p><div className="home-voucher-list">{availableVouchers.map(voucher => <button key={voucher.code} onClick={() => chooseVoucher(voucher.code)} className="home-voucher-card"><span className="home-voucher-icon"><Ticket /></span><span><strong>{voucher.title}</strong><span>Min. {rupiah(voucher.min)}{voucher.max ? ` · maks. ${rupiah(voucher.max)}` : ''}{voucher.newUser ? ' · pesanan pertama' : ''}</span><b>{voucher.code}</b></span><ArrowRight size={18} /></button>)}</div></Sheet>
  </div>
}
