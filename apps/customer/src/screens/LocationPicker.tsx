import { useEffect, useMemo, useRef, useState } from 'react'
import { Bookmark, Loader2, MapPin, Navigation, Search, X } from 'lucide-react'
import MapPicker, { type Pin } from '../components/MapPicker'
import { branches, coverage, useStore } from '@laundrymoe/domain/store'
import { Button, TopBar } from '@laundrymoe/ui/ui'
import { displayText } from '@laundrymoe/domain/displayText'
import { distanceKm, reverseGeocode, searchPlaces, type PlaceResult } from '../features/geo/reverseGeocode'

const DEFAULT_BIAS = { lat: -7.2808, lng: 112.7383 }

function formatDistance(km?: number): string {
  if (km == null || !Number.isFinite(km)) return ''
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`
  return `${km.toFixed(km < 10 ? 1 : 0).replace('.', ',')} km`
}

export default function LocationPicker({ value, initialFocus, onClose, onConfirm, onSkip }: { value?: Pin; initialFocus?: Pin; onClose: () => void; onConfirm: (pin: Pin) => void; onSkip?: () => void }) {
  useEffect(() => { document.querySelector('.customer-scroller')?.scrollTo({ top: 0, behavior: 'auto' }) }, [])
  const [pin, setPin] = useState(value)
  const [focusPoint, setFocusPoint] = useState<Pin | undefined>(initialFocus)
  const [resolvedAddress, setResolvedAddress] = useState<string>(value?.address ?? '')
  const [resolving, setResolving] = useState(false)
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const [remoteResults, setRemoteResults] = useState<PlaceResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchDone, setSearchDone] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const addresses = useStore(state => state.addresses)

  const bias = useMemo(
    () => (pin ? { lat: pin.lat, lng: pin.lng } : branches[0] ? { lat: branches[0].lat, lng: branches[0].lng } : DEFAULT_BIAS),
    [pin?.lat, pin?.lng],
  )

  const localPoints = useMemo(() => {
    const saved = addresses
      .filter(address => address.lat != null && address.lng != null)
      .map(address => ({
        id: `saved:${address.id}`,
        kind: 'saved' as const,
        title: address.label,
        detail: address.line,
        address: address.street ?? address.line,
        lat: address.lat!,
        lng: address.lng!,
        distanceKm: distanceKm(bias.lat, bias.lng, address.lat!, address.lng!),
      }))
    const branchPoints = branches.map(branch => ({
      id: `branch:${branch.id}`,
      kind: 'branch' as const,
      title: branch.name,
      detail: branch.address,
      address: branch.address,
      lat: branch.lat,
      lng: branch.lng,
      distanceKm: distanceKm(bias.lat, bias.lng, branch.lat, branch.lng),
    }))
    return [...saved, ...branchPoints]
  }, [addresses, bias.lat, bias.lng])

  const trimmedQuery = query.trim()
  const localMatches = useMemo(() => {
    if (!trimmedQuery) return localPoints
    const q = trimmedQuery.toLowerCase()
    return localPoints.filter(point => `${point.title} ${point.detail}`.toLowerCase().includes(q))
  }, [localPoints, trimmedQuery])

  useEffect(() => {
    if (!searching || trimmedQuery.length < 2) {
      setRemoteResults([])
      setSearchLoading(false)
      setSearchDone(false)
      return
    }
    const controller = new AbortController()
    setSearchLoading(true)
    setSearchDone(false)
    const timer = window.setTimeout(() => {
      void searchPlaces(trimmedQuery, bias, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) {
            setRemoteResults(results)
            setSearchDone(true)
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearchLoading(false)
        })
    }, 280)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [searching, trimmedQuery, bias.lat, bias.lng])

  useEffect(() => {
    if (!pin) {
      setResolvedAddress('')
      setResolving(false)
      return
    }
    if (pin.address) {
      setResolvedAddress(pin.address)
      setResolving(false)
      return
    }
    const controller = new AbortController()
    setResolving(true)
    const timer = window.setTimeout(() => {
      void reverseGeocode(pin.lat, pin.lng, controller.signal)
        .then((addr) => {
          if (!controller.signal.aborted) setResolvedAddress(addr ?? '')
        })
        .finally(() => {
          if (!controller.signal.aborted) setResolving(false)
        })
    }, 350)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [pin?.lat, pin?.lng, pin?.address])

  const selectLocation = (lat: number, lng: number, address?: string) => {
    const next: Pin = { lat, lng, source: 'manual', address: address || undefined }
    setPin(next)
    setFocusPoint(next)
    if (address) setResolvedAddress(address)
    setSearching(false)
  }

  const branch = pin ? coverage(pin.lat, pin.lng)?.b : undefined
  const areaText = branch
    ? displayText(branch.name.replace('LaundryMoe ', ''))
    : pin
      ? 'Titik ini belum terjangkau jemput–antar'
      : 'Geser peta untuk memilih titik'

  const firstOption = remoteResults[0] ?? localMatches[0]

  return <div className="location-picker-page">
    <TopBar
      title="Titik jemput"
      onBack={onClose}
      right={
        <button
          type="button"
          onClick={() => setSearching(open => !open)}
          aria-label={searching ? 'Tutup pencarian lokasi' : 'Cari lokasi'}
          className="icon-button"
        >
          {searching ? <X className="size-5" /> : <Search className="size-5" />}
        </button>
      }
    >
      <p className="text-sm text-ink/60">Geser peta atau cari nama jalan, perumahan, atau tempat.</p>
    </TopBar>
    {searching && (
      <>
        <button
          type="button"
          aria-label="Tutup panel pencarian"
          className="location-search-backdrop"
          onClick={() => setSearching(false)}
        />
        <section className="location-search" aria-label="Pencarian lokasi peta">
          <form
            onSubmit={event => {
              event.preventDefault()
              if (firstOption) selectLocation(firstOption.lat, firstOption.lng, firstOption.address)
            }}
          >
            <label className="search-field location-search-field">
              {searchLoading ? <Loader2 className="size-5 animate-spin text-brand" /> : <Search className="size-5" />}
              <input
                ref={searchInputRef}
                autoFocus
                type="search"
                enterKeyHint="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Escape') setSearching(false)
                }}
                placeholder="Cari jalan, perumahan, apartemen, atau tempat…"
                aria-label="Cari jalan, perumahan, apartemen, atau tempat"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Hapus kata kunci"
                  className="location-search-clear"
                  onClick={() => {
                    setQuery('')
                    setRemoteResults([])
                    setSearchDone(false)
                    searchInputRef.current?.focus()
                  }}
                >
                  <X className="size-4" />
                </button>
              )}
            </label>
          </form>

          <div className="location-results">
            {trimmedQuery.length >= 2 && (
              <>
                {searchLoading && remoteResults.length === 0 && (
                  <p className="location-search-status">
                    <Loader2 className="size-4 animate-spin" />
                    <span>Mencari “{trimmedQuery}”…</span>
                  </p>
                )}
                {remoteResults.length > 0 && (
                  <>
                    <div className="location-results-heading">Hasil peta</div>
                    {remoteResults.map(place => {
                      const cov = coverage(place.lat, place.lng)?.b
                      const dist = formatDistance(place.distanceKm)
                      return (
                        <button
                          type="button"
                          key={place.id}
                          onClick={() => selectLocation(place.lat, place.lng, place.address)}
                        >
                          <MapPin className="size-5 text-brand" />
                          <span className="location-result-copy">
                            <strong>{displayText(place.title)}</strong>
                            <span>{displayText(place.detail)}</span>
                            <span className="location-result-meta" data-covered={!!cov}>
                              {cov ? `Terjangkau · ${cov.name.replace(/^LaundryMoe\s*/, '')}` : 'Di luar area layanan'}
                              {dist ? ` · ${dist}` : ''}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </>
                )}
              </>
            )}

            {localMatches.length > 0 && (
              <>
                <div className="location-results-heading">
                  {trimmedQuery ? 'Alamat tersimpan & cabang' : 'Pilih cepat'}
                </div>
                {localMatches.map(point => {
                  const dist = formatDistance(point.distanceKm)
                  return (
                    <button
                      type="button"
                      key={point.id}
                      onClick={() => selectLocation(point.lat, point.lng, point.address)}
                    >
                      {point.kind === 'saved' ? <Bookmark className="size-5 text-brand" /> : <Navigation className="size-5 text-ink/55" />}
                      <span className="location-result-copy">
                        <strong>{displayText(point.title)}</strong>
                        <span>{displayText(point.detail)}</span>
                        {dist && <span className="location-result-meta" data-covered="true">{point.kind === 'saved' ? 'Tersimpan' : 'Cabang'} · {dist}</span>}
                      </span>
                    </button>
                  )
                })}
              </>
            )}

            {trimmedQuery.length === 1 && localMatches.length === 0 && (
              <p>Ketik minimal 2 huruf untuk mencari nama jalan, perumahan, atau gedung.</p>
            )}
            {trimmedQuery.length >= 2 && searchDone && !searchLoading && remoteResults.length === 0 && localMatches.length === 0 && (
              <p>Lokasi “{trimmedQuery}” belum ditemukan. Coba tambahkan nama jalan/kecamatan (contoh: “Sakura Residence Surabaya”) atau geser peta langsung.</p>
            )}
          </div>
        </section>
      </>
    )}
    <MapPicker value={pin} focusPoint={focusPoint} onChange={setPin} />
    <footer className="location-picker-footer">
      <p>
        <MapPin className="size-5" />
        <span>
          <strong>{areaText}</strong>
          {pin && (resolvedAddress || resolving) && (
            <small className="block text-xs text-ink/60">{resolvedAddress || 'Mencari alamat titik peta…'}</small>
          )}
        </span>
      </p>
      <Button className="w-full" disabled={!pin} onClick={() => pin && onConfirm({ ...pin, address: resolvedAddress || pin.address })}>
        Gunakan titik ini
      </Button>
      {onSkip && <button type="button" className="onboarding-text-button w-full mt-1" onClick={onSkip}>Isi alamat nanti</button>}
    </footer>
  </div>
}
