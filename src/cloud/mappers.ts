import type { Driver, Trip } from '../domain/types'

export type CompanyRow = { id: string; name: string; business_id: string; transport_licence: string; join_code: string }
export type ProfileRow = { id: string; company_id: string | null; role: 'rider' | 'driver' | 'dispatcher' | 'admin'; full_name: string }

export type DriverRow = {
  id: string; company_id: string; profile_id: string | null; name: string; licence: string; licence_expiry: string
  rating: number; status: Driver['status']; lat: number; lng: number; vehicle_model: string; plate: string
  cls: Driver['vehicle']['cls']; seats: number; taximeter: boolean; earnings_today: number; trips_today: number
}

export type TripRow = {
  id: string; short_id: string; company_id: string; rider_id: string; pickup: Trip['pickup']; dropoff: Trip['dropoff']
  cls: Trip['cls']; payment: Trip['payment']; quote: Trip['quote']; route: Trip['route']; status: Trip['status']
  driver_id: string | null; declined_by: string[]; offer_expires_at: string | null; created_at: string; completed_at: string | null
}

export const toDriver = (r: DriverRow, c: CompanyRow): Driver => ({
  id: r.id, name: r.name, licence: r.licence, licenceExpiry: r.licence_expiry, rating: Number(r.rating), status: r.status,
  pos: [r.lat, r.lng],
  vehicle: { model: r.vehicle_model, plate: r.plate, cls: r.cls, seats: r.seats, taximeter: r.taximeter },
  operator: { name: c.name, businessId: c.business_id, transportLicence: c.transport_licence },
  earningsToday: Number(r.earnings_today), tripsToday: r.trips_today,
})

export const toTrip = (r: TripRow): Trip => ({
  id: r.id, pickup: r.pickup, dropoff: r.dropoff, cls: r.cls, payment: r.payment, quote: r.quote, route: r.route,
  status: r.status, driverId: r.driver_id ?? undefined, declinedBy: r.declined_by,
  offerExpiresAt: r.offer_expires_at ? Date.parse(r.offer_expires_at) : undefined,
  // In cloud mode cars move by GPS, not by simulation, so a leg is always "done".
  progress: 1, legSeconds: 0,
  createdAt: Date.parse(r.created_at), completedAt: r.completed_at ? Date.parse(r.completed_at) : undefined,
  displayId: r.short_id,
})
