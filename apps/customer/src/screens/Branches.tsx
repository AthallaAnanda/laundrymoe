import { useState } from 'react'
import { Check, ChevronDown, ChevronRight, Clock, ExternalLink, MapPin, Phone, Store, Truck } from 'lucide-react'
import { branches, coverage, distanceKm, fmtKm, useStore } from '@laundrymoe/domain/store'
import { branchOpenStatus, type SupportLink } from '@laundrymoe/domain/support'
import { Sheet, TopBar } from '@laundrymoe/ui/ui'
import { useNow } from '@laundrymoe/domain/useNow'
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
    <div className="page-body">
      <button className="branches-address" onClick={() => addresses.length ? setChooseAddress(true) : onNavigate?.('addresses')}>
        <MapPin size={20} aria-hidden="true" /><span><span className="branches-eyebrow">Cek layanan jemput–antar</span><strong>{address?.label ?? 'Pilih alamat jemput'}</strong>{address && <span className="branches-address-line">{address.line}</span>}</span><ChevronDown size={18} aria-hidden="true" />
      </button>
      <p className="branches-context" role="status">{!hasPin ? 'Lengkapi titik jemput pada alamatmu untuk mengecek jangkauan.' : match ? `${match.b.name.replace('LaundryMoe ', '')} melayani alamat ini.` : 'Alamat ini belum terjangkau jemput–antar. Kamu tetap bisa melihat lokasi cabang.'}</p>
      <div className="filter-chips branches-filters" role="group" aria-label="Saring area cabang">{['Semua', 'Surabaya', 'Sidoarjo'].map(item => <button key={item} aria-pressed={region === item} onClick={() => setRegion(item)}>{item}</button>)}</div>
      <div className="branches-list-heading"><h2>{region === 'Semua' ? 'Semua cabang' : `Cabang ${region}`}</h2><span>{visible.length} lokasi</span></div>
      <div className="branches-list">{visible.map(branch => {
        const status = branchOpenStatus(branch.hours, new Date(now))
        const near = proximity(branch)
        return <button key={branch.id} className="branches-item" onClick={() => setSelectedId(branch.id)} aria-haspopup="dialog">
          <span className="branches-symbol" aria-hidden="true"><Store size={28} /></span>
          <span className="branches-copy"><strong>{branch.name.replace('LaundryMoe ', '')}</strong><span className="branches-location">{branch.address.split(' · ')[0].replace(/^Area /, '')}</span><span className="branches-hours"><span data-open={status.open}>{status.open ? 'Buka' : 'Tutup'}</span> · {branch.hours}</span>{near && <span className="branches-range" data-covered={near.covered}>{near.km < .1 ? 'Dekat alamatmu' : `${fmtKm(near.km)} dari ${address!.label}`} · {near.covered ? 'Dalam jangkauan' : 'Di luar jangkauan'}</span>}{match?.b.id === branch.id && <span className="branches-matched"><Check size={13} /> Melayani alamat ini</span>}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      })}</div>
      <p className="branches-demo-note">Lokasi dan jam layanan di halaman ini adalah data demo.</p>
    </div>
    <Sheet open={!!selected} onClose={() => setSelectedId(null)} title="Informasi cabang" footer={selected && <a className="branches-directions" href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`} target="_blank" rel="noreferrer" aria-label={`Petunjuk arah ke ${selected.name} di Google Maps`}>Petunjuk arah <ExternalLink size={17} /></a>}>
      {selected && <>
        <div className="branches-detail-identity"><span className="branches-symbol"><Store size={28} /></span><div><h3>{selected.name}</h3><p>{branchOpenStatus(selected.hours, new Date(now)).label}</p></div></div>
        <dl className="branches-facts">
          <div><dt><MapPin size={18} /> Lokasi</dt><dd>{selected.address.split(' · ')[0]}</dd></div>
          <div><dt><Clock size={18} /> Jam layanan</dt><dd>{selected.hours}</dd></div>
          <div><dt><Truck size={18} /> Jemput–antar</dt><dd>{hasPin ? proximity(selected)?.covered ? 'Alamat ini dalam jangkauan' : 'Alamat ini di luar jangkauan' : `Radius ${selected.radiusKm} km`}</dd></div>
        </dl>
        <section className="branches-services"><h3>Layanan tersedia</h3><p>{selected.services.join(' · ')}</p></section>
        <p className="branches-detail-note">Cabang yang menangani pesanan mengikuti alamat jemput saat memesan.</p>
        {selected.phone && <a className="text-action" href={`tel:${selected.phone.replace(/[^+\d]/g, '')}`}><Phone size={18} /> Hubungi cabang</a>}
        <p className="branches-demo-note">Lokasi demo, bukan alamat cabang resmi.</p>
      </>}
    </Sheet>
    <Sheet open={chooseAddress} onClose={() => setChooseAddress(false)} title="Alamat jemput">
      <div className="branches-address-options">{addresses.map(item => <button key={item.id} aria-pressed={address?.id === item.id} onClick={() => { setAddressId(item.id); setChooseAddress(false) }}><MapPin size={20} /><span><strong>{item.label}</strong><span>{item.line}</span></span>{address?.id === item.id && <Check size={18} />}</button>)}</div>
      <button className="text-action" onClick={() => { setChooseAddress(false); onNavigate?.('addresses') }}>Kelola alamat <ChevronRight size={16} /></button>
    </Sheet>
  </div>
}
