import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRoute } from './routing'

afterEach(() => vi.unstubAllGlobals())

describe('getRoute', () => {
  it('converts an OSRM response to lat/lng, km and minutes', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      routes: [{ distance: 12500, duration: 1200, geometry: { coordinates: [[24.94, 60.17], [24.96, 60.31]] } }],
    }))))
    const r = await getRoute([60.17, 24.94], [60.31, 24.96])
    expect(r).toMatchObject({ source: 'osrm', distanceKm: 12.5, durationMin: 20 })
    expect(r.path[0]).toEqual([60.17, 24.94])
  })

  it('falls back to an estimate when the routing server fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('down', { status: 503 })))
    const r = await getRoute([60.17, 24.94], [60.31, 24.96])
    expect(r.source).toBe('estimate')
  })

  it('falls back when the network is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
    expect((await getRoute([60.17, 24.94], [60.31, 24.96])).source).toBe('estimate')
  })
})
