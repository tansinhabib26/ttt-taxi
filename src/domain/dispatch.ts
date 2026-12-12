import { haversineKm } from './geo'
import type { Driver, Trip, VehicleClass } from './types'

/** Which vehicle classes can serve a requested class. */
export function canServe(vehicle: VehicleClass, requested: VehicleClass): boolean {
  if (requested === 'standard') return true // any car can take a standard ride
  if (requested === 'estate') return vehicle === 'estate' || vehicle === 'van'
  return vehicle === requested
}

/** Nearest available driver who can serve the trip and has not declined it. */
export function pickDriver(trip: Trip, drivers: Driver[]): Driver | undefined {
  return drivers
    .filter((d) => d.status === 'available' && canServe(d.vehicle.cls, trip.cls) && !trip.declinedBy.includes(d.id))
    .sort((a, b) => haversineKm(a.pos, trip.pickup.pos) - haversineKm(b.pos, trip.pickup.pos))[0]
}

/** Licences expiring within this many days are flagged on the dispatch board. */
export function expiresSoon(isoDate: string, now = new Date(), days = 60): boolean {
  const end = new Date(isoDate + 'T00:00:00')
  return (end.getTime() - now.getTime()) / 86_400_000 < days
}
