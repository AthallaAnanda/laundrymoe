import { useState } from 'react'
import { Search, Star, X } from 'lucide-react'
import ServiceArt from '../components/ServiceArt'
import EmptyState from '../components/EmptyState'
import { services, type Service, type ServiceCategory } from '../data'
import { displayText } from '../displayText'
import { TopBar } from '../ui'

const categories: { id: ServiceCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'kiloan', label: 'Kiloan' },
  { id: 'satuan', label: 'Satuan' },
  { id: 'khusus', label: 'Khusus' },
]

const sectionOrder: { id: ServiceCategory; label: string }[] = [
  { id: 'kiloan', label: 'Kiloan' },
  { id: 'satuan', label: 'Satuan' },
  { id: 'khusus', label: 'Khusus' },
]

function CatalogRow({ service, onOpen }: { service: Service; onOpen: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onOpen(service.id)} className="catalog-card">
      <div className="catalog-copy">
        <h2>{displayText(service.name)}</h2>
        <p className="catalog-tagline">{service.tagline}</p>
        <strong className="catalog-price tabular-nums">
          <span className="catalog-price-currency">Rp</span>
          <span className="catalog-price-value">{service.price.toLocaleString('id-ID')}</span>
          <span className="catalog-price-unit">per {service.unit}</span>
        </strong>
      </div>
      <span className="catalog-media">
        {service.popular && (
          <span className="catalog-badge">
            <Star size={10} fill="currentColor" strokeWidth={2} aria-hidden="true" />
            Favorit
          </span>
        )}
        <span className="catalog-art">
          <ServiceArt id={service.id} art="size-16" />
        </span>
        <span className="catalog-pick" aria-hidden="true">Pilih</span>
      </span>
    </button>
  )
}

export default function Services({ onOpen, onBack, initialQuery = '' }: { onOpen: (id: string) => void; onBack: () => void; initialQuery?: string }) {
  const [category, setCategory] = useState<ServiceCategory | 'all'>('all')
  const [query, setQuery] = useState(initialQuery)
  const trimmed = query.trim().toLowerCase()
  const list = services.filter(service => (category === 'all' || service.category === category) && (service.name.toLowerCase().includes(trimmed) || service.tagline.toLowerCase().includes(trimmed)))
  const showGrouped = category === 'all' && !trimmed

  return (
    <div className="customer-page services-page">
      <TopBar title="Layanan laundry" onBack={onBack}>
        <label className="search-field services-search">
          <Search className="size-4 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Cari layanan..."
            aria-label="Cari layanan"
            enterKeyHint="search"
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Hapus pencarian layanan" className="orders-search-clear grid size-9 shrink-0 place-items-center">
              <X className="size-4" />
            </button>
          )}
        </label>
        <div className="services-tabs" role="group" aria-label="Kategori layanan">
          {categories.map(item => (
            <button key={item.id} type="button" onClick={() => setCategory(item.id)} aria-pressed={category === item.id}>
              {item.label}
            </button>
          ))}
        </div>
      </TopBar>
      <div className="page-body services-body">
        {showGrouped ? (
          <div className="services-sections" aria-label="Daftar layanan">
            {sectionOrder.map(group => {
              const items = list.filter(service => service.category === group.id)
              if (!items.length) return null
              return (
                <section key={group.id} className="services-section" aria-label={group.label}>
                  <div className="services-section-head">
                    <h2 className="services-section-title">{group.label}</h2>
                  </div>
                  <div className="catalog-list">
                    {items.map(service => <CatalogRow key={service.id} service={service} onOpen={onOpen} />)}
                  </div>
                </section>
              )
            })}
          </div>
        ) : (
          <section className="catalog-list" aria-label="Daftar layanan">
            {list.map(service => <CatalogRow key={service.id} service={service} onOpen={onOpen} />)}
          </section>
        )}
        {list.length === 0 && (
          <EmptyState title="Layanan tidak ditemukan" description="Coba kata lain atau pilih kategori berbeda.">
            <button type="button" onClick={() => { setQuery(''); setCategory('all') }} className="text-action">Lihat semua layanan</button>
          </EmptyState>
        )}
      </div>
    </div>
  )
}
