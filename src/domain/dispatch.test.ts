import { describe, expect, it } from 'vitest'
import { canServe, expiresSoon, pickDriver } from './dispatch'
import { SEED_DRIVERS } from '../data/seed'
import { place } from '../data/places'
import { quoteFare } from './pricing'
import type { Driver, Trip, VehicleClass } from './types'

const trip = (from: string, cls: VehicleClass = 'standard', declinedBy: string[] = []): Trip => ({
  id: 'T', pickup: place(from), dropoff: place('kallio'), cls, payment: 'card', quote: quoteFare(3, 8, cls),
  route: [], status: 'requested', declinedBy, progress: 0, legSeconds: 0, createdAt: 0,
})

describe('canServe', () => {
  it('lets any car take a standard ride', () => {
    for (const v of ['standard', 'estate', 'van', 'electric'] as const) expect(canServe(v, 'standard')).toBe(true)
  })
  it('lets a van take an estate ride but not the other way round', () => {
    expect(canServe('van', 'estate')).toBe(true)
    expect(canServe('estate', 'van')).toBe(false)
  })
  it('only sends electric cars to electric rides', () => {
    expect(canServe('standard', 'electric')).toBe(false)
    expect(canServe('electric', 'electric')).toBe(true)
  })
})

describe('pickDriver', () => {
  it('picks the nearest available driver', () => {
    expect(pickDriver(trip('central'), SEED_DRIVERS)?.id).toBe('d1') // parked at the station
    expect(pickDriver(trip('airport'), SEED_DRIVERS)?.id).toBe('d6') // parked at the airport
  })
  it('skips offline and busy drivers', () => {
    const drivers: Driver[] = SEED_DRIVERS.map((d) => (d.id === 'd1' ? { ...d, status: 'busy' } : d))
    expect(pickDriver(trip('central'), drivers)?.id).not.toBe('d1')
    expect(pickDriver(trip('tikkurila'), SEED_DRIVERS)?.id).not.toBe('d5') // d5 is offline
  })
  it('skips drivers who declined', () => {
    expect(pickDriver(trip('central', 'standard', ['d1']), SEED_DRIVERS)?.id).not.toBe('d1')
  })
  it('respects the vehicle class', () => {
    expect(pickDriver(trip('central', 'van'), SEED_DRIVERS)?.vehicle.cls).toBe('van')
  })
  it('returns nothing when nobody can take the ride', () => {
    const offline = SEED_DRIVERS.map((d) => ({ ...d, status: 'offline' as const }))
    expect(pickDriver(trip('central'), offline)).toBeUndefined()
  })
})

describe('expiresSoon', () => {
  const today = new Date('2026-12-12T12:00:00')
  it('flags licences expiring within 60 days', () => {
    expect(expiresSoon('2027-01-20', today)).toBe(true)
    expect(expiresSoon('2026-12-01', today)).toBe(true) // already expired
  })
  it('does not flag licences valid for longer', () => {
    expect(expiresSoon('2027-03-01', today)).toBe(false)
  })
})
