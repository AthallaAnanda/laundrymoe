/** Load the optional map on demand for address editing and courier tracking. */
export interface MapInstance {
  addControl(control: unknown, position: string): void
  on(event: string, handler: (event: any) => void): void
  loaded(): boolean
  getCenter(): { lat: number; lng: number }
  flyTo(options: { center: [number, number]; zoom: number }): void
  fitBounds(bounds: [[number, number], [number, number]], options: { padding: number; maxZoom: number; duration?: number }): void
  remove(): void
}
export interface MapMarker {
  setLngLat(coordinates: [number, number]): MapMarker
  setPopup(popup: unknown): MapMarker
  addTo(map: MapInstance): MapMarker
  remove(): void
}
type MapLibrary = {
  Map: new (options: Record<string, unknown>) => MapInstance
  NavigationControl: new (options: Record<string, unknown>) => unknown
  Popup: new (options: Record<string, unknown>) => { setText(text: string): unknown }
  Marker: new (options: Record<string, unknown>) => MapMarker
}
let pending: Promise<MapLibrary> | undefined
export function loadMapLibrary(): Promise<MapLibrary> {
  const current = (window as unknown as { maplibregl?: MapLibrary }).maplibregl
  if (current) return Promise.resolve(current)
  if (!pending) pending = new Promise<MapLibrary>((resolve, reject) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.1/dist/maplibre-gl.css'; document.head.appendChild(css)
    const script = document.createElement('script'); script.src = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.1/dist/maplibre-gl.js'; script.async = true
    const timeout = setTimeout(() => { script.remove(); pending = undefined; reject(new Error('Peta tidak tersedia')) }, 12000)
    script.onload = () => { clearTimeout(timeout); const library = (window as unknown as { maplibregl?: MapLibrary }).maplibregl; if (library) resolve(library); else reject(new Error('Peta gagal dimuat')) }
    script.onerror = () => { clearTimeout(timeout); pending = undefined; reject(new Error('Peta gagal dimuat')) }
    document.head.appendChild(script)
  })
  return pending
}
