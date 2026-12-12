export type LatLng = [lat: number, lng: number]

export type Place = { id: string; name: string; pos: LatLng }

export type VehicleClass = 'standard' | 'estate' | 'van' | 'electric'

export type PaymentMethod = 'card' | 'mobilepay' | 'applepay' | 'googlepay'

export type Role = 'rider' | 'driver' | 'dispatcher' | 'admin'

export type Operator = {
  name: string
  /** Finnish business ID (Y-tunnus), e.g. 1234567-8 */
  businessId: string
  /** Taxi transport licence issued by Traficom */
  transportLicence: string
}

export type Vehicle = {
  model: string
  plate: string
  cls: VehicleClass
  seats: number
  /** Taximeters are mandatory in Finnish taxis from 1 Feb 2027 */
  taximeter: boolean
}

export type DriverStatus = 'offline' | 'available' | 'busy'

export type Driver = {
  id: string
  name: string
  /** Taxi driver's licence (ajolupa) number */
  licence: string
  licenceExpiry: string
  rating: number
  status: DriverStatus
  pos: LatLng
  vehicle: Vehicle
  operator: Operator
  earningsToday: number
  tripsToday: number
}

export type Quote = {
  distanceKm: number
  durationMin: number
  startFee: number
  distanceFee: number
  timeFee: number
  total: number
  vat: number
  vatRate: number
}

export type TripStatus =
  | 'requested'
  | 'offered'
  | 'accepted'
  | 'arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled'

export type Trip = {
  id: string
  /** Short human-friendly id shown on receipts (cloud mode) */
  displayId?: string
  pickup: Place
  dropoff: Place
  cls: VehicleClass
  payment: PaymentMethod
  quote: Quote
  route: LatLng[]
  status: TripStatus
  driverId?: string
  declinedBy: string[]
  offerExpiresAt?: number
  /** Driver's route to the pickup */
  approach?: LatLng[]
  /** 0..1 progress along the current leg */
  progress: number
  legSeconds: number
  createdAt: number
  completedAt?: number
}
