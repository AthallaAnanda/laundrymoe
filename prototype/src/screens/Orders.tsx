import { useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { services, type Order, type StatusInfo } from '../data'
import OrderSummaryCard from '../components/OrderSummaryCard'
import EmptyState from '../components/EmptyState'
import { Button } from '../ui'

export default function Orders({ orders, onOpen, onBook, onReorder }: { orders: Order[]; onOpen: (id: string, action?: StatusInfo['action']) => void; onBook: () => void; onReorder: (order: Order) => void }) {
  const [tab, setTab] = useState<'all' | 'active' | 'history'>('all')
  const [query, setQuery] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)
  const clearSearch = () => {
    setQuery('')
    searchInput.current?.focus({ preventScroll: true })
  }
  const list = orders.filter(order => {
    const terminal = order.stage >= 9 || !!order.cancelled || order.disposition === 'returned'
    const inTab = tab === 'all' || (tab === 'active' ? !terminal : terminal)
    const text = `${order.code} ${services.filter(service => order.serviceIds.includes(service.id)).map(service => service.name).join(' ')}`
    return inTab && text.toLowerCase().includes(query.trim().toLowerCase())
  }).sort((a, b) => (a.demoSequence ?? Number.MAX_SAFE_INTEGER) - (b.demoSequence ?? Number.MAX_SAFE_INTEGER))
  return <div className="customer-page orders-page">
    <header className="customer-header">
      <div className="page-body">
        <div className="customer-title-row">
          <h1 className="customer-title">Pesanan</h1>
        </div>
        <form role="search" className="search-field orders-search-field" onSubmit={event => { event.preventDefault(); searchInput.current?.blur() }}>
          <Search className="size-4 shrink-0" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          <input ref={searchInput} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari nomor pesanan atau layanan" aria-label="Cari nomor pesanan atau layanan" enterKeyHint="search" autoComplete="off" />
          {query && <button type="button" onClick={clearSearch} aria-label="Hapus pencarian pesanan" className="orders-search-clear"><X className="size-4" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></button>}
        </form>
      </div>
    </header>
    <nav className="orders-tabs" aria-label="Status pesanan">
      {([['all', 'Semua'], ['active', 'Aktif'], ['history', 'Riwayat']] as const).map(([value, label]) => (
        <button key={value} type="button" onClick={() => setTab(value)} aria-pressed={tab === value}>{label}</button>
      ))}
    </nav>
    <main className="orders-body">
      <div className="orders-list">{list.map(order => <OrderSummaryCard key={order.id} order={order} onOpen={() => onOpen(order.id)} onAction={action => onOpen(order.id, action)} onReorder={() => onReorder(order)} />)}</div>
        {list.length === 0 && <EmptyState title={query ? 'Pesanan tidak ditemukan' : tab === 'all' ? 'Belum ada pesanan' : tab === 'active' ? 'Belum ada pesanan aktif' : 'Belum ada riwayat pesanan'} description={query ? 'Coba nomor pesanan atau nama layanan lain.' : tab === 'history' ? 'Pesanan yang selesai atau dibatalkan akan muncul di sini.' : tab === 'active' ? 'Pesanan yang masih berjalan akan muncul di sini.' : 'Pilih layanan dan jadwal jemput. Pesananmu akan muncul di sini.'}>{query ? <button type="button" onClick={clearSearch} className="text-action">Hapus pencarian</button> : <Button onClick={onBook}>Pesan jemput</Button>}</EmptyState>}
    </main>
  </div>
}
