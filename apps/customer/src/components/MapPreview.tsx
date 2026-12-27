import { useEffect, useRef, useState } from 'react'
import { Loader2, MapPin } from 'lucide-react'
import { loadMapLibrary, type MapInstance } from '@laundrymoe/domain/mapLibrary'

export default function MapPreview({ lat, lng, label, onEdit, showEditHint = true }: { lat?: number; lng?: number; label: string; onEdit: () => void; showEditHint?: boolean }) {
  const container = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (lat == null || lng == null || !container.current) { setReady(false); setFailed(false); return }
    let disposed = false
    let map: MapInstance | undefined
    setReady(false); setFailed(false)
    const timeout = window.setTimeout(() => { if (!disposed) setFailed(true) }, 12000)
    loadMapLibrary().then(library => {
      if (disposed || !container.current) return
      map = new library.Map({ container: container.current, style: 'https://tiles.openfreemap.org/styles/liberty', center: [lng, lat], zoom: 15, interactive: false, attributionControl: { compact: true } })
      const color = getComputedStyle(container.current).getPropertyValue('--color-brand').trim() || '#d92d20'
      new library.Marker({ color }).setLngLat([lng, lat]).addTo(map)
      map.on('load', () => { if (!disposed) { clearTimeout(timeout); setReady(true); setFailed(false) } })
    }).catch(() => { if (!disposed) { clearTimeout(timeout); setFailed(true) } })
    return () => { disposed = true; clearTimeout(timeout); map?.remove() }
  }, [lat, lng])
  return <div className="map-preview">
    <div ref={container} className="map-preview-canvas" aria-hidden="true" />
    <button type="button" className="map-preview-hit" onClick={onEdit} aria-label={`Ubah pin ${label.toLowerCase()}`}>
      {!ready && <span className="map-preview-placeholder">{lat != null && !failed ? <Loader2 className="size-5 animate-spin" /> : <MapPin className="size-7" />}<span>{lat == null ? 'Pilih titik penjemputan' : failed ? 'Preview peta belum tersedia' : 'Memuat peta…'}</span></span>}
      {showEditHint && <span className="map-preview-edit">Ubah titik peta</span>}
    </button>
  </div>
}
