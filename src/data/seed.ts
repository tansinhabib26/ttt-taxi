import type { Driver, Trip } from '../domain/types'
import { quoteFare } from '../domain/pricing'
import { estimateRoute } from '../domain/routing'
import { place } from './places'

/** Sample data only: names, licence numbers, plates and business IDs are made up. */
export const DEMO_DRIVER_ID = 'd1'

export const SEED_DRIVERS: Driver[] = [
  {
    id: 'd1', name: 'Mikko Laine', licence: 'TX-204581', licenceExpiry: '2029-03-14', rating: 4.92, status: 'available',
    pos: [60.1712, 24.9435],
    vehicle: { model: 'Toyota Corolla Hybrid', plate: 'KTX-218', cls: 'standard', seats: 4, taximeter: true },
    operator: { name: 'Laine Taksi Oy', businessId: '3189045-2', transportLicence: 'TL-88120' },
    earningsToday: 142.4, tripsToday: 7,
  },
  {
    id: 'd2', name: 'Aino Virtanen', licence: 'TX-198830', licenceExpiry: '2027-01-20', rating: 4.88, status: 'available',
    pos: [60.1880, 24.9220],
    vehicle: { model: 'Skoda Octavia Combi', plate: 'MLY-904', cls: 'estate', seats: 4, taximeter: true },
    operator: { name: 'Virtanen Mobility Oy', businessId: '3021187-6', transportLicence: 'TL-80551' },
    earningsToday: 118.9, tripsToday: 6,
  },
  {
    id: 'd3', name: 'Jussi Korhonen', licence: 'TX-211457', licenceExpiry: '2030-06-02', rating: 4.95, status: 'available',
    pos: [60.2050, 24.9600],
    vehicle: { model: 'Mercedes-Benz Vito', plate: 'FXR-551', cls: 'van', seats: 8, taximeter: false },
    operator: { name: 'Korhonen Kuljetus Oy', businessId: '2984410-1', transportLicence: 'TL-77310' },
    earningsToday: 201.3, tripsToday: 5,
  },
  {
    id: 'd4', name: 'Sara Lindqvist', licence: 'TX-205772', licenceExpiry: '2028-11-30', rating: 4.97, status: 'available',
    pos: [60.1600, 24.8900],
    vehicle: { model: 'Tesla Model Y', plate: 'ZEV-310', cls: 'electric', seats: 4, taximeter: true },
    operator: { name: 'Lindqvist Taxi Ab', businessId: '3255601-9', transportLicence: 'TL-90214' },
    earningsToday: 156.0, tripsToday: 8,
  },
  {
    id: 'd5', name: 'Ahmed Hassan', licence: 'TX-190064', licenceExpiry: '2026-12-28', rating: 4.85, status: 'offline',
    pos: [60.2900, 25.0400],
    vehicle: { model: 'Toyota Camry Hybrid', plate: 'GTN-772', cls: 'standard', seats: 4, taximeter: true },
    operator: { name: 'AH Kyydit Oy', businessId: '3110927-4', transportLicence: 'TL-84402' },
    earningsToday: 96.5, tripsToday: 4,
  },
  {
    id: 'd6', name: 'Elina Mäkinen', licence: 'TX-207119', licenceExpiry: '2028-05-09', rating: 4.9, status: 'available',
    pos: [60.3100, 24.9650],
    vehicle: { model: 'Volvo XC40 Recharge', plate: 'EVA-125', cls: 'electric', seats: 4, taximeter: true },
    operator: { name: 'Mäkinen Taksit Oy', businessId: '3301548-0', transportLicence: 'TL-91873' },
    earningsToday: 133.7, tripsToday: 6,
  },
]

function pastTrip(id: string, from: string, to: string, driverId: string, minutesAgo: number, cls: Trip['cls'], payment: Trip['payment']): Trip {
  const a = place(from), b = place(to)
  const r = estimateRoute(a.pos, b.pos)
  const t = Date.now() - minutesAgo * 60_000
  return {
    id, pickup: a, dropoff: b, cls, payment, quote: quoteFare(r.distanceKm, r.durationMin, cls), route: r.path,
    status: 'completed', driverId, declinedBy: [], progress: 1, legSeconds: 0, createdAt: t, completedAt: t + r.durationMin * 60_000,
  }
}

export const seedTrips = (): Trip[] => [
  pastTrip('T-1040', 'central', 'lauttasaari', 'd4', 35, 'electric', 'mobilepay'),
  pastTrip('T-1039', 'pasila', 'kallio', 'd1', 70, 'standard', 'applepay'),
  pastTrip('T-1038', 'tikkurila', 'kamppi', 'd3', 110, 'van', 'card'),
  pastTrip('T-1037', 'airport', 'toolo', 'd2', 160, 'estate', 'card'),
]
