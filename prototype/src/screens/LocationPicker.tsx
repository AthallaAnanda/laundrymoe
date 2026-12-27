import { useEffect, useState } from 'react'
import { MapPin, Search, X } from 'lucide-react'
import MapPicker, { type Pin } from '../components/MapPicker'
import { branches, coverage, useStore } from '../store'
import { Button, TopBar } from '../ui'
import { displayText } from '../displayText'

export default function LocationPicker({ value, initialFocus, onClose, onConfirm, onSkip }: { value?: Pin; initialFocus?: Pin; onClose: () => void; onConfirm: (pin: Pin) => void; onSkip?: () => void }) {
  useEffect(() => { document.querySelector('.customer-scroller')?.scrollTo({ top: 0, behavior: 'auto' }) }, [])
  const [pin, setPin] = useState(value)
  const [focusPoint, setFocusPoint] = useState<Pin | undefined>(initialFocus)
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const addresses = useStore(state => state.addresses)
  const points = [...addresses.filter(address => address.lat != null && address.lng != null).map(address => ({ id: address.id, title: address.label, detail: address.line, lat: address.lat!, lng: address.lng! })), ...branches.map(branch => ({ id: branch.id, title: branch.name, detail: branch.address, lat: branch.lat, lng: branch.lng }))]
  const matches = points.filter(point => `${point.title} ${point.detail}`.toLowerCase().includes(query.trim().toLowerCase()))
  const branch = pin ? coverage(pin.lat, pin.lng)?.b : undefined
  return <div className="location-picker-page">
    <TopBar title="Titik jemput" onBack={onClose} right={<button type="button" onClick={() => setSearching(!searching)} aria-label={searching ? 'Tutup pencarian lokasi' : 'Cari lokasi'} className="icon-button">{searching ? <X className="size-5" /> : <Search className="size-5" />}</button>}><p className="text-sm text-ink/60">Geser peta sampai titiknya sesuai alamatmu.</p></TopBar>
    {searching && <section className="location-search"><label className="search-field"><Search className="size-5" /><input type="search" autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Alamat tersimpan atau cabang" aria-label="Cari alamat tersimpan atau cabang" enterKeyHint="search" autoComplete="off" /></label><div className="location-results">{matches.map(point => <button type="button" key={point.id} onClick={() => { const next: Pin = { lat: point.lat, lng: point.lng, source: 'manual' }; setPin(next); setFocusPoint(next); setSearching(false) }}><MapPin className="size-5" /><span><strong>{displayText(point.title)}</strong><span>{displayText(point.detail)}</span></span></button>)}{matches.length === 0 && <p>Lokasi belum tersedia di daftar. Geser peta atau gunakan lokasi perangkat.</p>}</div></section>}
    <MapPicker value={pin} focusPoint={focusPoint} onChange={setPin} />
    <footer className="location-picker-footer"><p><MapPin className="size-5" /><span>{branch ? displayText(branch.name.replace('LaundryMoe ', '')) : pin ? 'Titik ini belum terjangkau jemput–antar' : 'Geser peta untuk memilih titik'}</span></p><Button className="w-full" disabled={!pin} onClick={() => pin && onConfirm(pin)}>Gunakan titik ini</Button>{onSkip && <button type="button" className="onboarding-text-button w-full mt-1" onClick={onSkip}>Isi alamat nanti</button>}</footer>
  </div>
}
