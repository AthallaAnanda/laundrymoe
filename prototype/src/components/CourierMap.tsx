import { useEffect, useRef, useState } from 'react'
import { Loader2, LocateFixed, MapPinned, RotateCcw } from 'lucide-react'
import { loadMapLibrary, type MapInstance, type MapMarker } from '../mapLibrary'
import { isPositionLive, type CourierPosition } from '../courierTracking'
import courierArt from '../assets/art/courier.webp'

type Point = { lat: number; lng: number }

export default function CourierMap({ destination, position, label, className }: { destination?: Point; position?: CourierPosition; label: string; className?: string }) {
  const container = useRef<HTMLDivElement>(null)
  const instance = useRef<MapInstance | null>(null)
  const driverMarker = useRef<MapMarker | null>(null)
  const userMoved = useRef(false)
  const library = useRef<Awaited<ReturnType<typeof loadMapLibrary>>>()
  const latest = useRef(position)
  latest.current = position
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const lat = destination?.lat
  const lng = destination?.lng

  const fit = () => {
    const map = instance.current
    if (!map) return
    const driver = latest.current
    if (lat != null && lng != null && driver) {
      map.fitBounds([[Math.min(lng, driver.lng), Math.min(lat, driver.lat)], [Math.max(lng, driver.lng), Math.max(lat, driver.lat)]], { padding: 65, maxZoom: 16, duration: 700 })
    } else if (driver) map.flyTo({ center: [driver.lng, driver.lat], zoom: 15 })
    else if (lat != null && lng != null) map.flyTo({ center: [lng, lat], zoom: 15 })
  }

  useEffect(() => {
    if (!container.current || lat == null || lng == null) return
    let disposed = false
    let map: MapInstance | undefined
    const timeout = window.setTimeout(() => { if (!disposed) setFailed(true) }, 18000)
    setReady(false)
    setFailed(false)
    userMoved.current = false
    loadMapLibrary().then(nextLibrary => {
      if (disposed || !container.current) return
      library.current = nextLibrary
      map = new nextLibrary.Map({ container: container.current, style: 'https://tiles.openfreemap.org/styles/liberty', center: [lng, lat], zoom: 15, attributionControl: { compact: true } })
      instance.current = map
      map.addControl(new nextLibrary.NavigationControl({ showCompass: false }), 'top-right')
      map.on('movestart', event => { if (event.originalEvent) userMoved.current = true })
      const brandColor = getComputedStyle(container.current).getPropertyValue('--color-brand').trim() || '#d92d20'
      new nextLibrary.Marker({ color: brandColor }).setLngLat([lng, lat]).setPopup(new nextLibrary.Popup({ offset: 24 }).setText(label)).addTo(map)
      map.on('load', () => {
        if (disposed) return
        const attrib = container.current?.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact')
        attrib?.classList.remove('maplibregl-compact-show')
        attrib?.removeAttribute('open')
        clearTimeout(timeout)
        setFailed(false)
        setReady(true)
      })
      map.on('error', event => {
        if (!disposed && !map?.loaded() && /fetch|network|style/i.test(String(event.error?.message ?? ''))) setFailed(true)
      })
    }).catch(() => { if (!disposed) { clearTimeout(timeout); setFailed(true) } })
    return () => {
      disposed = true
      clearTimeout(timeout)
      driverMarker.current?.remove()
      driverMarker.current = null
      map?.remove()
      instance.current = null
    }
    // Map location updates are handled independently without resetting the user's viewport.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, label, attempt])

  useEffect(() => {
    const map = instance.current
    const mapLibrary = library.current
    if (!ready || !map || !mapLibrary) return
    if (!position) { driverMarker.current?.remove(); driverMarker.current = null; return }
    if (!driverMarker.current) {
      const element = document.createElement('div')
      element.className = 'courier-map-marker'
      const image = document.createElement('img')
      image.src = courierArt
      image.alt = 'Lokasi kurir'
      element.appendChild(image)
      driverMarker.current = new mapLibrary.Marker({ element }).setLngLat([position.lng, position.lat]).addTo(map)
      if (!userMoved.current) fit()
    } else driverMarker.current.setLngLat([position.lng, position.lat])
    // Keep map panning available while the live marker moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, position])

  const unavailable = !destination || failed
  return (
    <div className={`relative overflow-hidden bg-canvas ${className ?? 'h-72 rounded-[24px] border border-ink/8 sm:h-80'}`} role="region" aria-label="Peta lokasi kurir dan alamat tujuan">
      <div ref={container} className="courier-map-canvas absolute inset-0" />
      {!ready && !unavailable && <div className="absolute inset-0 grid place-items-center bg-canvas"><div className="flex items-center gap-2 text-xs text-ink/55"><Loader2 className="size-4 animate-spin" />Memuat peta</div></div>}
      {unavailable && <div className="absolute inset-0 flex flex-col items-center justify-center bg-canvas px-8 text-center"><MapPinned className="size-9 text-brand/60" /><p className="mt-3 text-sm font-bold">{destination ? 'Peta belum dapat dimuat' : 'Titik alamat belum tersedia'}</p><p className="mt-2 text-xs leading-5 text-ink/55">{destination ? 'Periksa koneksi internet. Informasi perjalanan tetap tersedia di bawah.' : 'Alamat penjemputan tetap tercatat pada pesananmu.'}</p>{destination && <button type="button" onClick={() => setAttempt(value => value + 1)} className="mt-3 flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-brand"><RotateCcw className="size-4" />Coba lagi</button>}</div>}
      {ready && !failed && <>
        <span className="absolute left-3 top-3 max-w-[65%] rounded-xl bg-white/95 px-3 py-2 text-[11px] font-semibold text-ink/70 shadow-soft">{position ? isPositionLive(position) ? 'Lokasi kurir diperbarui' : 'Lokasi terakhir kurir' : 'Alamat tujuan'}</span>
        <button type="button" onClick={fit} aria-label="Tampilkan lokasi kurir dan alamat" className="absolute bottom-9 right-3 grid size-11 place-items-center rounded-2xl bg-white text-brand shadow-soft"><LocateFixed className="size-5" /></button>
      </>}
    </div>
  )
}
