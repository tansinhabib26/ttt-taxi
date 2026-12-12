import { describe, expect, it } from 'vitest'
import { haversineKm, pathLengthKm, pointAlong, straightLine } from './geo'
import { estimateRoute } from './routing'
import { place } from '../data/places'

describe('haversineKm', () => {
  it('measures Helsinki Central Station to the airport as about 17 km in a straight line', () => {
    const km = haversineKm(place('central').pos, place('airport').pos)
    expect(km).toBeGreaterThan(16)
    expect(km).toBeLessThan(18)
  })
  it('is zero for the same point and symmetric', () => {
    const a = place('kamppi').pos, b = place('kallio').pos
    expect(haversineKm(a, a)).toBe(0)
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a), 10)
  })
})

describe('polylines', () => {
  const line = straightLine([60, 24], [60, 25], 10)
  it('splits a straight line into n segments', () => {
    expect(line).toHaveLength(11)
    expect(pathLengthKm(line)).toBeCloseTo(haversineKm([60, 24], [60, 25]), 1)
  })
  it('finds points along the path', () => {
    expect(pointAlong(line, 0)).toEqual([60, 24])
    expect(pointAlong(line, 1)).toEqual([60, 25])
    expect(pointAlong(line, 0.5)[1]).toBeCloseTo(24.5, 2)
  })
  it('throws on an empty path', () => {
    expect(() => pointAlong([], 0.5)).toThrow()
  })
})

describe('estimateRoute (offline fallback)', () => {
  it('adds a road factor and a time estimate', () => {
    const r = estimateRoute(place('central').pos, place('airport').pos)
    expect(r.source).toBe('estimate')
    expect(r.distanceKm).toBeGreaterThan(haversineKm(place('central').pos, place('airport').pos))
    expect(r.durationMin).toBeGreaterThan(30)
    expect(r.path[0]).toEqual(place('central').pos)
  })
})
