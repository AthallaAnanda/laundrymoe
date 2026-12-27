import { useEffect, useRef, useState } from 'react'
import { LocateFixed, Loader2, Radio, Square } from 'lucide-react'
import { publishCourierPosition, stopCourierSharing, useCourierPosition } from '@laundrymoe/domain/courierTracking'

export default function CourierLocationSharing({ courierId, visitIds }: { courierId: string; visitIds: string[] }) {
  const [sharing, setSharing] = useState(false)
  const [error, setError] = useState('')
  const position = useCourierPosition(courierId)
  const activeVisits = useRef(visitIds)
  activeVisits.current = visitIds
  const hasOrders = visitIds.length > 0

  useEffect(() => {
    if (!hasOrders) { setSharing(false); return }
    if (!sharing) return
    const sessionId = crypto.randomUUID()
    let watch: number | undefined
    let stopped = false
    const stop = () => {
      stopped = true
      if (watch !== undefined) navigator.geolocation.clearWatch(watch)
      stopCourierSharing(courierId, sessionId)
    }
    watch = navigator.geolocation.watchPosition(
      next => {
        if (stopped) return
        setError('')
        publishCourierPosition({ courierId, sessionId, visitIds: activeVisits.current, lat: next.coords.latitude, lng: next.coords.longitude, accuracy: next.coords.accuracy, updatedAt: next.timestamp, sharing: true })
      },
      failure => {
        if (failure.code === 1) { stop(); setSharing(false) }
        setError(failure.code === 1 ? 'Izin lokasi ditolak. Izinkan lokasi di pengaturan browser untuk berbagi posisi.' : 'Lokasi belum didapat. Pastikan GPS aktif dan coba kembali.')
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    )
    window.addEventListener('pagehide', stop)
    return () => { stop(); window.removeEventListener('pagehide', stop) }
  }, [sharing, hasOrders, courierId])

  return (
    <section className="mb-5 rounded-3xl border border-ink/8 bg-white p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand"><Radio className="size-5" /></span>
        <div className="min-w-40 flex-1"><h3 className="text-sm font-bold">Lokasi untuk pelanggan</h3><p className="mt-1 text-xs leading-5 text-ink/55">{sharing && hasOrders ? position?.sharing ? 'Lokasi dibagikan selama tab ini terbuka.' : 'Mencari posisi GPS...' : 'Bagikan posisi saat menuju penjemputan atau pengantaran.'}</p></div>
        <button type="button" disabled={!hasOrders && !sharing} onClick={() => {
          setError('')
          if (!navigator.geolocation) { setError('Browser ini tidak mendukung lokasi GPS.'); return }
          setSharing(value => !value)
        }} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-xs font-bold text-white disabled:opacity-40">
          {sharing ? <Square className="size-4" /> : <LocateFixed className="size-4" />}{sharing ? 'Hentikan berbagi' : 'Bagikan lokasi'}
        </button>
      </div>
      {sharing && !position?.sharing && !error && <p className="mt-3 flex items-center gap-2 text-xs text-ink/50"><Loader2 className="size-3.5 animate-spin" />Menunggu lokasi dari perangkat</p>}
      {!hasOrders && <p className="mt-3 text-xs text-ink/45">Aktif setelah ada tugas penjemputan atau pengantaran yang sedang dijalankan.</p>}
      {error && <p role="alert" className="mt-3 text-xs leading-5 text-brand">{error}</p>}
    </section>
  )
}
