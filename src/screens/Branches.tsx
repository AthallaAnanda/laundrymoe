import { useState } from 'react'
import { displayText } from '../displayText'
import { Check, ChevronDown, ChevronRight, Clock, ExternalLink, MapPin, Phone, Store, Truck } from 'lucide-react'
import { branches, coverage, distanceKm, fmtKm, useStore } from '../store'
import { branchOpenStatus, type SupportLink } from '../support'
import { Sheet, TopBar } from '../ui'
import { useNow } from '../useNow'
import '../branches.css'

export default function Branches({ onBack, onNavigate }: { onBack: () => void; onNavigate?: (target: SupportLink) => void }) {
  const addresses = useStore(state => state.addresses)
  const [addressId, setAddressId] = useState(addresses[0]?.id)
  const [chooseAddress, setChooseAddress] = useState(false)
  const [region, setRegion] = useState('Semua')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const now = useNow()
  const address = addresses.find(item => item.id === addressId) ?? addresses[0]
  const hasPin = !!address && Number.isFinite(address.lat) && Number.isFinite(address.lng) && Math.abs(address.lat!) <= 90 && Math.abs(address.lng!) <= 180
  const match = hasPin ? coverage(address.lat!, address.lng!) : null
  const selected = branches.find(item => item.id === selectedId)
  const visible = branches.filter(branch => region === 'Semua' || branch.name.includes(region))
  const proximity = (branch: typeof branches[number]) => {
    if (!hasPin) return null
    const km = distanceKm(address!.lat!, address!.lng!, branch.lat, branch.lng)
    return { km, covered: km <= branch.radiusKm }
  }
  return <div className="customer-page support-page branches-page">
    <TopBar title="Cabang LaundryMoe" onBack={onBack} />
    <div className="page-body branches-body">
      <button className="branches-address" onClick={() => addresses.length ? setChooseAddress(true) : onNavigate?.('addresses')}>
        <span className="branches-address-icon" aria-hidden="true"><MapPin size={15} strokeWidth={2.3} absoluteStrokeWidth /></span>
        <span className="branches-address-copy">
          <strong>{address?.label ?? 'Pilih alamat jemput'}</strong>
          {address && <span className="branches-address-line">{displayText(address.line)}</span>}
        </span>
        <ChevronDown size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
      </button>
      {!match && <p className="branches-context" role="status">{!hasPin ? 'Lengkapi titik jemput pada alamatmu untuk mengecek jangkauan.' : 'Alamat ini belum terjangkau jemput–antar. Kamu tetap bisa melihat lokasi cabang.'}</p>}
      <div className="services-tabs branches-filters" role="group" aria-label="Saring area cabang">{['Semua', 'Surabaya', 'Sidoarjo'].map(item => <button key={item} type="button" aria-pressed={region === item} onClick={() => setRegion(item)}>{item}</button>)}</div>
      <div className="branches-list">{visible.map(branch => {
        const near = proximity(branch)
        const isMatched = match?.b.id === branch.id
        return <button key={branch.id} className={`branches-item ${isMatched ? 'is-matched' : ''}`} onClick={() => setSelectedId(branch.id)} aria-haspopup="dialog">
          <div className="branches-item-main">
            <strong>{branch.name.replace('LaundryMoe ', '')}</strong>
            <span className="branches-location">{branch.address.split(' · ')[0].replace(/^Area /, '')}</span>
            {isMatched ? (
              <span className="branches-matched">Melayani alamat ini</span>
            ) : near && !near.covered ? (
              <span className="branches-outside">Di luar jangkauan</span>
            ) : near ? (
              <span className="branches-covered">Dalam jangkauan</span>
            ) : null}
          </div>
          <div className="branches-item-trail">
            {near && <span className="branches-range" data-covered={near.covered}>{near.km < .1 ? 'Dekat' : fmtKm(near.km)}<span className="sr-only"> dari {address!.label}</span></span>}
            <ChevronRight className="branches-chevron" size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </div>
        </button>
      })}</div>
      <p className="branches-demo-note">Lokasi dan jam layanan di halaman ini adalah data demo.</p>
    </div>
    <Sheet open={!!selected} onClose={() => setSelectedId(null)} title="Informasi cabang" footer={selected && <div className="branches-sheet-actions">
      {selected.phone && <a className="branches-call-button" href={`tel:${selected.phone.replace(/[^+\d]/g, '')}`}><Phone size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />Hubungi</a>}
      <a className="branches-directions" href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`} target="_blank" rel="noreferrer" aria-label={`Petunjuk arah ke ${selected.name} di Google Maps`}>Petunjuk arah <ExternalLink size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></a>
    </div>}>
      {selected && (() => {
        const detailStatus = branchOpenStatus(selected.hours, new Date(now))
        const detailNear = proximity(selected)
        return <>
          <div className="branches-detail-identity">
            <span className="branches-symbol" aria-hidden="true"><Store size={22} strokeWidth={2} absoluteStrokeWidth /></span>
            <div className="branches-detail-copy">
              <h3>{selected.name}</h3>
              <p className="branches-detail-status" data-open={detailStatus.open}>
                <i aria-hidden="true" />
                {displayText(detailStatus.label)}
              </p>
            </div>
          </div>
          <dl className="branches-facts">
            <div><dt><MapPin size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> Lokasi</dt><dd>{selected.address.split(' · ')[0]}</dd></div>
            <div><dt><Clock size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> Jam layanan</dt><dd className="tabular-nums">{selected.hours.replace(/\s*[–—]\s*/g, '-')}</dd></div>
            <div>
              <dt><Truck size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> Jemput-antar</dt>
              <dd className={hasPin ? detailNear?.covered ? 'is-covered' : 'is-outside' : ''}>
                {hasPin ? detailNear?.covered ? 'Alamat ini dalam jangkauan' : 'Alamat ini di luar jangkauan' : `Radius ${selected.radiusKm} km`}
              </dd>
            </div>
          </dl>
          <section className="branches-services">
            <h3>Layanan tersedia</h3>
            <div className="branches-service-chips">
              {selected.services.map(item => <span key={item} className="branches-service-chip">{item}</span>)}
            </div>
          </section>
          <p className="branches-detail-note">Cabang otomatis mengikuti alamat jemput saat memesan. Lokasi ini adalah data demo.</p>
        </>
      })()}
    </Sheet>
    <Sheet open={chooseAddress} onClose={() => setChooseAddress(false)} title="Alamat jemput">
      <div className="branches-address-options">{addresses.map(item => <button key={item.id} aria-pressed={address?.id === item.id} onClick={() => { setAddressId(item.id); setChooseAddress(false) }}><MapPin size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span><strong>{item.label}</strong><span>{displayText(item.line)}</span></span>{address?.id === item.id && <Check size={18} strokeWidth={2.4} absoluteStrokeWidth aria-hidden="true" />}</button>)}</div>
      <button className="text-action branches-manage-link" onClick={() => { setChooseAddress(false); onNavigate?.('addresses') }}>Kelola alamat <ChevronRight size={16} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></button>
    </Sheet>
  </div>
}
