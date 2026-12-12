import { describe, expect, it } from 'vitest'
import { reducer, type State } from './reducer'
import { SEED_DRIVERS } from '../data/seed'
import { place } from '../data/places'
import { quoteFare } from '../domain/pricing'
import type { Trip } from '../domain/types'

const trip: Trip = {
  id: 'T-1', pickup: place('kamppi'), dropoff: place('kallio'), cls: 'standard', payment: 'card',
  quote: quoteFare(3, 10, 'standard'), route: [place('kamppi').pos, place('kallio').pos],
  status: 'requested', declinedBy: [], progress: 0, legSeconds: 10, createdAt: 0,
}
const base: State = { drivers: SEED_DRIVERS, trips: [] }

describe('trip lifecycle', () => {
  it('goes from request to completion and pays the driver', () => {
    let s = reducer(base, { type: 'request', trip })
    s = reducer(s, { type: 'offer', tripId: 'T-1', driverId: 'd1', expiresAt: 1 })
    s = reducer(s, { type: 'accept', tripId: 'T-1', approach: trip.route, legSeconds: 5 })
    expect(s.drivers.find((d) => d.id === 'd1')!.status).toBe('busy')
    s = reducer(s, { type: 'tick', dt: 10 })
    expect(s.trips[0].progress).toBe(1)
    s = reducer(s, { type: 'arrive', tripId: 'T-1' })
    s = reducer(s, { type: 'start', tripId: 'T-1', legSeconds: 5 })
    s = reducer(s, { type: 'complete', tripId: 'T-1', now: 2 })
    const d = s.drivers.find((x) => x.id === 'd1')!
    expect(s.trips[0].status).toBe('completed')
    expect(d.status).toBe('available')
    expect(d.tripsToday).toBe(SEED_DRIVERS[0].tripsToday + 1)
  })
  it('re-opens a declined offer and remembers who declined', () => {
    let s = reducer(base, { type: 'request', trip })
    s = reducer(s, { type: 'offer', tripId: 'T-1', driverId: 'd1', expiresAt: 1 })
    s = reducer(s, { type: 'decline', tripId: 'T-1', driverId: 'd1' })
    expect(s.trips[0].status).toBe('requested')
    expect(s.trips[0].declinedBy).toEqual(['d1'])
  })
})
