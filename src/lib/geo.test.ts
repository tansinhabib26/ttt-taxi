import { afterEach, describe, expect, it, vi } from 'vitest'
import { watchPosition } from './geo'

describe('watchPosition (browser)', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('does nothing when the browser has no geolocation', () => {
    vi.stubGlobal('navigator', {})
    const stop = watchPosition(() => {})
    expect(() => stop()).not.toThrow()
  })

  it('reports positions and stops watching', () => {
    const clearWatch = vi.fn()
    const geolocation = {
      watchPosition: vi.fn((ok: PositionCallback) => {
        ok({ coords: { latitude: 60.17, longitude: 24.94 } } as GeolocationPosition)
        return 7
      }),
      clearWatch,
    }
    vi.stubGlobal('navigator', { geolocation })
    const seen: { lat: number; lng: number }[] = []
    const stop = watchPosition((p) => seen.push(p))
    expect(seen).toEqual([{ lat: 60.17, lng: 24.94 }])
    stop()
    expect(clearWatch).toHaveBeenCalledWith(7)
  })
})
