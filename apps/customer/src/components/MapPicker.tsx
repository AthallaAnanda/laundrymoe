import { useEffect, useRef, useState } from 'react'
import { LocateFixed, Loader2, MapPinned, RotateCcw } from 'lucide-react'
import { loadMapLibrary, type MapInstance } from '@laundrymoe/domain/mapLibrary'

export type Pin = { lat: number; lng: number; source: 'manual' | 'gps'; accuracy?: number; address?: string }
const DEFAULT: [number, number] = [112.7383, -7.2808]

export default function MapPicker({ value, focusPoint, onChange }: { value?: Pin; focusPoint?: Pin; onChange: (pin: Pin) => void }) {
  const container = useRef<HTMLDivElement>(null)
  const instance = useRef<MapInstance | null>(null)
  const change = useRef(onChange)
  change.current = onChange
  const latestPin = useRef(value)
  latestPin.current = value
  const target = useRef<Pin>()
  const source = useRef<Pin['source']>(value?.source ?? 'manual')
  const accuracy = useRef(value?.accuracy)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!container.current) return
    let disposed = false
    let map: MapInstance | undefined
    const timeout = window.setTimeout(() => { if (!disposed) setFailed(true) }, 18000)
    setReady(false); setFailed(false)
    loadMapLibrary().then(library => {
      if (disposed || !container.current) return
      const point = target.current ?? latestPin.current
      map = new library.Map({ container: container.current, style: 'https://tiles.openfreemap.org/styles/liberty', center: point ? [point.lng, point.lat] : DEFAULT, zoom: 16, attributionControl: { compact: true } })
      instance.current = map
      map.addControl(new library.NavigationControl({ showCompass: false }), 'bottom-right')
      map.on('load', () => {
        if (disposed || !map) return
        clearTimeout(timeout); setReady(true); setFailed(false)
        const center = map.getCenter()
        change.current(target.current ?? { lat: center.lat, lng: center.lng, source: source.current, accuracy: accuracy.current })
      })
      map.on('error', event => { if (!disposed && !map?.loaded() && /fetch|network|style/i.test(String(event.error?.message ?? ''))) setFailed(true) })
      map.on('movestart', event => { if (event.originalEvent) { target.current = undefined; source.current = 'manual'; accuracy.current = undefined } setDragging(true) })
      map.on('moveend', () => {
        if (disposed || !map) return
        setDragging(false)
        const center = map.getCenter()
        change.current(target.current ?? { lat: center.lat, lng: center.lng, source: source.current, accuracy: accuracy.current })
      })
    }).catch(() => { if (!disposed) { clearTimeout(timeout); setFailed(true) } })
    return () => { disposed = true; clearTimeout(timeout); map?.remove(); instance.current = null }
  }, [attempt])
  useEffect(() => {
    if (!focusPoint) return
    target.current = focusPoint
    source.current = focusPoint.source
    accuracy.current = focusPoint.accuracy
    instance.current?.flyTo({ center: [focusPoint.lng, focusPoint.lat], zoom: 17 })
  }, [focusPoint])
  const locate = () => {
    setGeoError('')
    if (!navigator.geolocation) { setGeoError('Lokasi perangkat tidak tersedia. Geser peta untuk memilih titik.'); return }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(position => {
      setLocating(false); source.current = 'gps'; accuracy.current = position.coords.accuracy
      const pin: Pin = { lat: position.coords.latitude, lng: position.coords.longitude, source: 'gps', accuracy: position.coords.accuracy }
      target.current = pin
      change.current(pin)
      instance.current?.flyTo({ center: [pin.lng, pin.lat], zoom: 17 })
    }, error => { setLocating(false); setGeoError(error.code === 1 ? 'Lokasi perangkat belum diizinkan. Pilih titik jemput dengan menggeser peta.' : 'Lokasi perangkat belum ditemukan. Coba lagi atau geser peta.') }, { enableHighAccuracy: true, timeout: 10000 })
  }
  return <div className="pin-map" role="region" aria-label="Pilih titik penjemputan">
    <div ref={container} className="pin-map-canvas" />
    {!ready && !failed && <div className="pin-map-loading"><Loader2 className="size-5 animate-spin" /><span>Memuat peta…</span></div>}
    {failed ? <div className="pin-map-fallback"><MapPinned className="size-9" /><h2>Peta belum dapat dimuat</h2><p>Coba lagi atau pilih alamat tersimpan melalui pencarian.</p><button type="button" onClick={() => setAttempt(value => value + 1)} className="text-action"><RotateCcw className="size-4" />Coba lagi</button></div> : <div className={`pin-map-marker ${dragging ? 'is-dragging' : ''}`} aria-hidden="true"><span className="pin-map-tooltip">Cucian dijemput di sini</span><svg width="42" height="52" viewBox="0 0 42 52"><path d="M21 50S3 32 3 21a18 18 0 1 1 36 0c0 11-18 29-18 29Z" fill="var(--color-brand)" stroke="white" strokeWidth="3" /><circle cx="21" cy="21" r="6" fill="white" /></svg></div>}
    <button type="button" onClick={locate} disabled={locating} aria-label="Gunakan lokasi saya" className="pin-map-locate icon-button">{locating ? <Loader2 className="size-5 animate-spin" /> : <LocateFixed className="size-5" />}</button>
    {geoError && <p role="status" className="pin-map-error">{geoError}</p>}
  </div>
}
