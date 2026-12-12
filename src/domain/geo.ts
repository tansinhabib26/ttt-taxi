import type { LatLng } from './types'

const R = 6371

export function haversineKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180
  const dLat = (b[0] - a[0]) * rad
  const dLng = (b[1] - a[1]) * rad
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

export function pathLengthKm(path: LatLng[]): number {
  let km = 0
  for (let i = 1; i < path.length; i++) km += haversineKm(path[i - 1], path[i])
  return km
}

/** Point at fraction t (0..1) of the way along a polyline. */
export function pointAlong(path: LatLng[], t: number): LatLng {
  if (path.length === 0) throw new Error('empty path')
  if (path.length === 1 || t <= 0) return path[0]
  if (t >= 1) return path[path.length - 1]
  const target = pathLengthKm(path) * t
  let done = 0
  for (let i = 1; i < path.length; i++) {
    const seg = haversineKm(path[i - 1], path[i])
    if (done + seg >= target) {
      const f = seg === 0 ? 0 : (target - done) / seg
      const [a, b] = [path[i - 1], path[i]]
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
    }
    done += seg
  }
  return path[path.length - 1]
}

/** Straight line split into n points, used when road routing is unavailable. */
export function straightLine(a: LatLng, b: LatLng, n = 24): LatLng[] {
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])
}
