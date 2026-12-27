import { useState } from 'react'
import { ChevronRight, Search, X } from 'lucide-react'
import ServiceArt from '../components/ServiceArt'
import EmptyState from '../components/EmptyState'
import { rupiah, services, type ServiceCategory } from '@laundrymoe/domain/data'
import { displayText } from '@laundrymoe/domain/displayText'
import { TopBar } from '@laundrymoe/ui/ui'

const categories: { id: ServiceCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' }, { id: 'kiloan', label: 'Kiloan' }, { id: 'satuan', label: 'Satuan' }, { id: 'khusus', label: 'Khusus' },
]
export default function Services({ onOpen, onBack, initialQuery = '' }: { onOpen: (id: string) => void; onBack: () => void; initialQuery?: string }) {
  const [category, setCategory] = useState<ServiceCategory | 'all'>('all')
  const [query, setQuery] = useState(initialQuery)
  const list = services.filter(service => (category === 'all' || service.category === category) && service.name.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="customer-page services-page">
    <TopBar title="Layanan laundry" onBack={onBack}><label className="search-field"><Search className="size-5 shrink-0" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari layanan" aria-label="Cari layanan" />{query && <button onClick={() => setQuery('')} aria-label="Hapus pencarian layanan" className="grid size-11 shrink-0 place-items-center"><X className="size-4" /></button>}</label></TopBar>
    <div className="page-body"><div className="filter-chips" aria-label="Kategori layanan">{categories.map(item => <button key={item.id} onClick={() => setCategory(item.id)} aria-pressed={category === item.id}>{item.label}</button>)}</div>
      <section aria-label="Daftar layanan">{list.map(service => <button key={service.id} onClick={() => onOpen(service.id)} className="catalog-card"><div className="catalog-copy"><h2>{displayText(service.name)}</h2><p>{service.duration}{service.popular ? ' · Favorit' : ''}</p><strong className="tabular-nums">{rupiah(service.price)}<span> / {service.unit}</span></strong></div><span className="catalog-art"><ServiceArt id={service.id} art="size-20" /><span className="catalog-open"><ChevronRight className="size-5" /></span></span></button>)}</section>
      {list.length === 0 && <EmptyState title="Layanan tidak ditemukan" description="Coba kata lain atau pilih kategori berbeda."><button onClick={() => { setQuery(''); setCategory('all') }} className="text-action">Lihat semua layanan</button></EmptyState>}
    </div>
  </div>
}
