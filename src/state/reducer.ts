import { pointAlong } from '../domain/geo'
import type { Driver, DriverStatus, LatLng, Trip } from '../domain/types'

export type State = { drivers: Driver[]; trips: Trip[] }

export type Action =
  | { type: 'request'; trip: Trip }
  | { type: 'offer'; tripId: string; driverId: string; expiresAt: number }
  | { type: 'decline'; tripId: string; driverId: string }
  | { type: 'accept'; tripId: string; approach: LatLng[]; legSeconds: number }
  | { type: 'arrive'; tripId: string }
  | { type: 'start'; tripId: string; legSeconds: number }
  | { type: 'complete'; tripId: string; now: number }
  | { type: 'cancel'; tripId: string }
  | { type: 'driverStatus'; driverId: string; status: DriverStatus }
  | { type: 'tick'; dt: number }
  | { type: 'replace'; state: State }
  | { type: 'upsertTrip'; trip: Trip }
  | { type: 'upsertDriver'; driver: Driver }

const mapTrip = (s: State, id: string, f: (t: Trip) => Trip): State => ({ ...s, trips: s.trips.map((t) => (t.id === id ? f(t) : t)) })
const mapDriver = (s: State, id: string | undefined, f: (d: Driver) => Driver): State =>
  id ? { ...s, drivers: s.drivers.map((d) => (d.id === id ? f(d) : d)) } : s

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'request':
      return { ...s, trips: [a.trip, ...s.trips] }
    case 'offer':
      return mapTrip(s, a.tripId, (t) => ({ ...t, status: 'offered', driverId: a.driverId, offerExpiresAt: a.expiresAt }))
    case 'decline':
      return mapTrip(s, a.tripId, (t) =>
        t.status === 'offered' && t.driverId === a.driverId
          ? { ...t, status: 'requested', driverId: undefined, offerExpiresAt: undefined, declinedBy: [...t.declinedBy, a.driverId] }
          : t,
      )
    case 'accept': {
      const trip = s.trips.find((t) => t.id === a.tripId)
      if (!trip || trip.status !== 'offered') return s
      const next = mapTrip(s, a.tripId, (t) => ({ ...t, status: 'accepted', approach: a.approach, progress: 0, legSeconds: a.legSeconds, offerExpiresAt: undefined }))
      return mapDriver(next, trip.driverId, (d) => ({ ...d, status: 'busy' }))
    }
    case 'arrive': {
      const trip = s.trips.find((t) => t.id === a.tripId)
      const next = mapTrip(s, a.tripId, (t) => ({ ...t, status: 'arrived', progress: 1 }))
      return mapDriver(next, trip?.driverId, (d) => ({ ...d, pos: trip!.pickup.pos }))
    }
    case 'start':
      return mapTrip(s, a.tripId, (t) => ({ ...t, status: 'in_progress', progress: 0, legSeconds: a.legSeconds }))
    case 'complete': {
      const trip = s.trips.find((t) => t.id === a.tripId)
      if (!trip || trip.status === 'completed') return s
      const next = mapTrip(s, a.tripId, (t) => ({ ...t, status: 'completed', progress: 1, completedAt: a.now }))
      return mapDriver(next, trip.driverId, (d) => ({
        ...d, status: d.status === 'offline' ? 'offline' : 'available', pos: trip.dropoff.pos,
        earningsToday: d.earningsToday + trip.quote.total, tripsToday: d.tripsToday + 1,
      }))
    }
    case 'cancel': {
      const trip = s.trips.find((t) => t.id === a.tripId)
      if (!trip || trip.status === 'completed' || trip.status === 'in_progress') return s
      const next = mapTrip(s, a.tripId, (t) => ({ ...t, status: 'cancelled', offerExpiresAt: undefined }))
      return trip.status === 'accepted' || trip.status === 'arrived' ? mapDriver(next, trip.driverId, (d) => ({ ...d, status: 'available' })) : next
    }
    case 'driverStatus':
      return mapDriver(s, a.driverId, (d) => ({ ...d, status: a.status }))
    case 'tick': {
      // Move every car that is on a leg, and its driver marker with it.
      let changed = false
      const pos = new Map<string, LatLng>()
      const trips = s.trips.map((t) => {
        const leg = t.status === 'accepted' ? t.approach : t.status === 'in_progress' ? t.route : undefined
        if (!leg || t.progress >= 1) return t
        changed = true
        const progress = Math.min(1, t.progress + a.dt / Math.max(1, t.legSeconds))
        if (t.driverId) pos.set(t.driverId, pointAlong(leg, progress))
        return { ...t, progress }
      })
      if (!changed) return s
      return { trips, drivers: s.drivers.map((d) => (pos.has(d.id) ? { ...d, pos: pos.get(d.id)! } : d)) }
    }
    case 'replace':
      return a.state
    case 'upsertTrip':
      return s.trips.some((t) => t.id === a.trip.id)
        ? mapTrip(s, a.trip.id, () => a.trip)
        : { ...s, trips: [a.trip, ...s.trips] }
    case 'upsertDriver':
      return s.drivers.some((d) => d.id === a.driver.id)
        ? mapDriver(s, a.driver.id, () => a.driver)
        : { ...s, drivers: [...s.drivers, a.driver] }
  }
}

/** Seconds of real time for a leg in the demo: the clock runs fast so a ride takes seconds. */
export const demoLegSeconds = (durationMin: number) => Math.min(20, Math.max(6, durationMin / 2))
