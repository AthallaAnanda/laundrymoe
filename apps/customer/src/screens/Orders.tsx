import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { services, type Order, type StatusInfo } from '@laundrymoe/domain/data'
import OrderSummaryCard from '../components/OrderSummaryCard'
import EmptyState from '../components/EmptyState'
import { Button, TopBar } from '@laundrymoe/ui/ui'

export default function Orders({ orders, onOpen, onBook, onReorder }: { orders: Order[]; onOpen: (id: string, action?: StatusInfo['action']) => void; onBook: () => void; onReorder: (order: Order) => void }) {
  const [tab, setTab] = useState<'all' | 'active' | 'history'>('all')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const list = orders.filter(order => {
    const terminal = order.stage >= 9 || !!order.cancelled || order.disposition === 'returned'
    const inTab = tab === 'all' || (tab === 'active' ? !terminal : terminal)
    const text = `${order.code} ${services.filter(service => order.serviceIds.includes(service.id)).map(service => service.name).join(' ')}`
    return inTab && text.toLowerCase().includes(query.trim().toLowerCase())
  }).sort((a, b) => (a.demoSequence ?? Number.MAX_SAFE_INTEGER) - (b.demoSequence ?? Number.MAX_SAFE_INTEGER))
  return <div className="customer-page orders-page">
    <TopBar title="Pesanan">
      {searching && <label className="search-field"><Search className="size-5 shrink-0" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari nomor atau layanan" aria-label="Cari pesanan" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Hapus pencarian pesanan" className="grid size-11 shrink-0 place-items-center"><X className="size-4" /></button>}</label>}
    </TopBar>
    <main className="page-body"><div className="orders-filter-row"><div className="filter-chips" aria-label="Status pesanan">{([['all', 'Semua'], ['active', 'Aktif'], ['history', 'Riwayat']] as const).map(([value, label]) => <button key={value} onClick={() => setTab(value)} aria-pressed={tab === value}>{label}</button>)}</div><button onClick={() => { setSearching(!searching); setQuery('') }} aria-label="Cari pesanan" className="icon-button"><Search className="size-5" /></button></div>
      <div className="page-grid">{list.map(order => <OrderSummaryCard key={order.id} order={order} onOpen={() => onOpen(order.id)} onAction={action => onOpen(order.id, action)} onReorder={() => onReorder(order)} />)}</div>
      {list.length === 0 && <EmptyState title={query ? 'Pesanan tidak ditemukan' : tab === 'all' ? 'Belum ada pesanan' : tab === 'active' ? 'Belum ada pesanan aktif' : 'Belum ada riwayat pesanan'} description={query ? 'Coba nomor pesanan atau nama layanan lain.' : tab === 'history' ? 'Pesanan yang selesai atau dibatalkan akan muncul di sini.' : tab === 'active' ? 'Pesanan yang masih berjalan akan muncul di sini.' : 'Pilih layanan dan jadwal jemput. Pesananmu akan muncul di sini.'}>{query ? <button onClick={() => setQuery('')} className="text-action">Hapus pencarian</button> : <Button onClick={onBook}>Pesan jemput</Button>}</EmptyState>}
    </main>
  </div>
}
