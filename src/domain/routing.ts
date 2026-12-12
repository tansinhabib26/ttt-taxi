import { config } from '../config'
import { haversineKm, pathLengthKm, straightLine } from './geo'
import type { LatLng } from './types'

export type Route = { path: LatLng[]; distanceKm: number; durationMin: number; source: 'osrm' | 'estimate' }

const OSRM = config.osrmUrl

/**
 * Road route from OSRM (OpenStreetMap). The public demo server is fine for a
 * portfolio demo; production should self-host OSRM or use a paid routing API.
 * Falls back to a straight-line estimate when offline.
 */
export async function getRoute(a: LatLng, b: LatLng, signal?: AbortSignal): Promise<Route> {
  try {
    const url = `${OSRM}/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`
    const res = await fetch(url, { signal })
    if (!res.ok) throw new Error(String(res.status))
    const data = await res.json()
    const r = data.routes?.[0]
    if (!r) throw new Error('no route')
    const path: LatLng[] = r.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng])
    return { path, distanceKm: r.distance / 1000, durationMin: r.duration / 60, source: 'osrm' }
  } catch (e) {
    if (signal?.aborted) throw e
    return estimateRoute(a, b)
  }
}

export function estimateRoute(a: LatLng, b: LatLng): Route {
  const path = straightLine(a, b)
  const distanceKm = Math.max(0.5, haversineKm(a, b) * 1.3)
  return { path, distanceKm, durationMin: (distanceKm / 30) * 60 + 3, source: 'estimate' }
}

export { pathLengthKm }
