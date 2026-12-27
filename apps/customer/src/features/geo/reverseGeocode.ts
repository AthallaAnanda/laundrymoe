const reverseCache = new Map<string, string | null>()
const searchCache = new Map<string, PlaceResult[]>()

export type PlaceResult = {
  id: string
  title: string
  detail: string
  address: string
  lat: number
  lng: number
  distanceKm?: number
  source: 'nominatim' | 'photon' | 'coords'
}

function dedupeJoin(parts: (string | undefined | null)[]): string {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of parts) {
    const part = raw?.trim()
    if (!part) continue
    const key = part.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(part)
  }
  return out.join(', ').slice(0, 240)
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLng = (lng2 - lng1) * rad
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

type NominatimAddress = {
  road?: string
  pedestrian?: string
  residential?: string
  footway?: string
  house_number?: string
  neighbourhood?: string
  suburb?: string
  village?: string
  city_district?: string
  district?: string
  city?: string
  town?: string
  municipality?: string
  county?: string
  state?: string
  country_code?: string
}

type NominatimResponse = {
  place_id?: number | string
  lat?: string
  lon?: string
  display_name?: string
  name?: string
  importance?: number
  address?: NominatimAddress
}

function formatNominatim(data: NominatimResponse): string | null {
  const a = data.address
  if (a) {
    const roadBase = a.road ?? a.pedestrian ?? a.residential ?? a.footway
    const road = roadBase && a.house_number ? `${roadBase} No. ${a.house_number}` : roadBase
    const locality = a.neighbourhood ?? a.village ?? a.suburb
    const district = a.city_district ?? a.district ?? (locality !== a.suburb ? a.suburb : undefined)
    const city = a.city ?? a.town ?? a.municipality ?? a.county
    const formatted = dedupeJoin([road ?? data.name, locality, district, city])
    if (formatted.length >= 8) return formatted
  }
  const fallback = data.display_name?.split(',').slice(0, 4).map(s => s.trim()).filter(Boolean).join(', ')
  return fallback && fallback.length >= 8 ? fallback.slice(0, 240) : null
}

type PhotonProperties = {
  osm_id?: number
  osm_type?: string
  name?: string
  street?: string
  housenumber?: string
  district?: string
  locality?: string
  city?: string
  county?: string
  state?: string
  countrycode?: string
}

type PhotonResponse = {
  features?: {
    geometry?: { coordinates?: [number, number] }
    properties?: PhotonProperties
  }[]
}

function formatPhoton(data: PhotonResponse): string | null {
  const p = data.features?.[0]?.properties
  if (!p) return null
  const road = p.street && p.housenumber ? `${p.street} No. ${p.housenumber}` : p.street
  const formatted = dedupeJoin([road ?? p.name, p.locality, p.district, p.city ?? p.county])
  return formatted.length >= 8 ? formatted : null
}

export async function reverseGeocode(lat: number, lng: number, signal?: AbortSignal): Promise<string | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || typeof fetch !== 'function') return null
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`
  if (reverseCache.has(key)) return reverseCache.get(key) ?? null

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1&accept-language=id`
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (res.ok) {
      const text = formatNominatim((await res.json()) as NominatimResponse)
      if (text) {
        reverseCache.set(key, text)
        return text
      }
    }
  } catch {
    if (signal?.aborted) return null
  }

  try {
    const url = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&lang=default`
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (res.ok) {
      const text = formatPhoton((await res.json()) as PhotonResponse)
      reverseCache.set(key, text)
      return text
    }
  } catch {
    if (signal?.aborted) return null
  }

  return null
}

function parseCoordinateQuery(query: string): { lat: number; lng: number } | null {
  const match = query.trim().match(/^(-?\d{1,2}\.\d{3,})\s*[,\s]\s*(-?\d{1,3}\.\d{3,})$/)
  if (!match) return null
  const lat = Number(match[1])
  const lng = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { lat, lng }
}

async function queryPhoton(
  query: string,
  bias: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${encodeURIComponent(bias.lat)}&lon=${encodeURIComponent(bias.lng)}&limit=8&location_bias_scale=0.35`
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (!res.ok) return []
    const data = (await res.json()) as PhotonResponse
    const out: PlaceResult[] = []
    for (const f of data.features ?? []) {
      const coords = f.geometry?.coordinates
      const p = f.properties
      if (!coords || coords.length < 2 || !p) continue
      if (p.countrycode && p.countrycode.toUpperCase() !== 'ID') continue
      const [lng, lat] = coords
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
      const road = p.street && p.housenumber ? `${p.street} No. ${p.housenumber}` : p.street
      const title = (p.name || road || p.locality || p.district || '').trim()
      if (!title) continue
      const detail = dedupeJoin([
        road && road.toLowerCase() !== title.toLowerCase() ? road : undefined,
        p.locality,
        p.district,
        p.city ?? p.county,
        p.state,
      ])
      const address = dedupeJoin([title, road, p.locality, p.district, p.city ?? p.county])
      out.push({
        id: `photon:${p.osm_type ?? 'p'}${p.osm_id ?? `${lat.toFixed(5)},${lng.toFixed(5)}`}`,
        title,
        detail: detail || address,
        address: address.length >= 8 ? address : detail || title,
        lat,
        lng,
        distanceKm: distanceKm(bias.lat, bias.lng, lat, lng),
        source: 'photon',
      })
    }
    return out
  } catch {
    return []
  }
}

async function queryNominatim(
  query: string,
  bias: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  try {
    const viewbox = `${(bias.lng - 0.35).toFixed(4)},${(bias.lat + 0.35).toFixed(4)},${(bias.lng + 0.35).toFixed(4)},${(bias.lat - 0.35).toFixed(4)}`
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&countrycodes=id&addressdetails=1&limit=6&viewbox=${encodeURIComponent(viewbox)}&accept-language=id`
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } })
    if (!res.ok) return []
    const items = (await res.json()) as NominatimResponse[]
    const out: PlaceResult[] = []
    for (const item of items ?? []) {
      const lat = Number(item.lat)
      const lng = Number(item.lon)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
      const a = item.address
      const roadBase = a?.road ?? a?.pedestrian ?? a?.residential ?? a?.footway
      const road = roadBase && a?.house_number ? `${roadBase} No. ${a.house_number}` : roadBase
      const title = (item.name || road || item.display_name?.split(',')[0] || '').trim()
      if (!title) continue
      const formatted = formatNominatim(item)
      const detail = dedupeJoin([
        road && road.toLowerCase() !== title.toLowerCase() ? road : undefined,
        a?.neighbourhood ?? a?.village ?? a?.suburb,
        a?.city_district ?? a?.district,
        a?.city ?? a?.town ?? a?.municipality ?? a?.county,
        a?.state,
      ]) || item.display_name?.split(',').slice(1, 5).map(s => s.trim()).join(', ') || title
      const address = dedupeJoin([title, formatted])
      out.push({
        id: `nom:${item.place_id ?? `${lat.toFixed(5)},${lng.toFixed(5)}`}`,
        title,
        detail,
        address: (formatted && formatted.length >= 8 ? (title && !formatted.toLowerCase().includes(title.toLowerCase()) ? `${title}, ${formatted}` : formatted) : address).slice(0, 240),
        lat,
        lng,
        distanceKm: distanceKm(bias.lat, bias.lng, lat, lng),
        source: 'nominatim',
      })
    }
    return out
  } catch {
    return []
  }
}

function rankAndDedupe(results: PlaceResult[], query: string): PlaceResult[] {
  const q = query.trim().toLowerCase()
  const tokens = q.split(/\s+/).filter(Boolean)

  const scoreOf = (item: PlaceResult): number => {
    const title = item.title.toLowerCase()
    const haystack = `${title} ${item.detail.toLowerCase()}`
    let score = 0
    if (title === q) score += 120
    else if (title.startsWith(q)) score += 90
    else if (title.includes(q)) score += 65
    else if (haystack.includes(q)) score += 40
    for (const token of tokens) {
      if (title.includes(token)) score += 14
      else if (haystack.includes(token)) score += 6
    }
    const dist = item.distanceKm ?? 999
    if (dist <= 5) score += 75
    else if (dist <= 15) score += 55
    else if (dist <= 35) score += 30
    else if (dist <= 80) score += 10
    else score -= Math.min(40, dist / 25)
    if (item.source === 'nominatim') score += 4
    return score
  }

  const sorted = [...results].sort((a, b) => scoreOf(b) - scoreOf(a))
  const unique: PlaceResult[] = []
  for (const item of sorted) {
    const duplicate = unique.some(existing => {
      const close = distanceKm(existing.lat, existing.lng, item.lat, item.lng) < 0.08
      const sameName = existing.title.toLowerCase() === item.title.toLowerCase()
      return close && (sameName || existing.detail.toLowerCase() === item.detail.toLowerCase())
    })
    if (!duplicate) unique.push(item)
    if (unique.length >= 8) break
  }
  return unique
}

export async function searchPlaces(
  query: string,
  bias: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  const trimmed = query.trim()
  if (trimmed.length < 2 || typeof fetch !== 'function') return []

  const coords = parseCoordinateQuery(trimmed)
  if (coords) {
    const resolved = await reverseGeocode(coords.lat, coords.lng, signal)
    return [
      {
        id: `coords:${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`,
        title: resolved?.split(',')[0] ?? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
        detail: resolved ?? `Koordinat ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
        address: resolved ?? '',
        lat: coords.lat,
        lng: coords.lng,
        distanceKm: distanceKm(bias.lat, bias.lng, coords.lat, coords.lng),
        source: 'coords',
      },
    ]
  }

  const cacheKey = `${trimmed.toLowerCase()}|${bias.lat.toFixed(2)},${bias.lng.toFixed(2)}`
  const cached = searchCache.get(cacheKey)
  if (cached) return cached

  const [photonResults, nominatimResults] = await Promise.all([
    queryPhoton(trimmed, bias, signal),
    queryNominatim(trimmed, bias, signal),
  ])

  if (signal?.aborted) return []

  let combined = [...nominatimResults, ...photonResults]
  // If no local results were found and query didn't mention Surabaya/Sidoarjo, retry with Surabaya hint for local residences/streets.
  if (combined.length === 0 && !/(surabaya|sidoarjo|gresik|malang|jakarta|bandung)/i.test(trimmed)) {
    const [pLocal, nLocal] = await Promise.all([
      queryPhoton(`${trimmed} Surabaya`, bias, signal),
      queryNominatim(`${trimmed}, Surabaya`, bias, signal),
    ])
    if (signal?.aborted) return []
    combined = [...nLocal, ...pLocal]
  }

  const ranked = rankAndDedupe(combined, trimmed)
  if (ranked.length > 0) searchCache.set(cacheKey, ranked)
  return ranked
}
