import { createContext, useContext } from 'react'
import type { CompanyRow } from '../cloud/mappers'
import type { DriverStatus, Role, PaymentMethod, Place, Quote, Trip, VehicleClass } from '../domain/types'
import type { Route } from '../domain/routing'
import type { State } from './reducer'

export type NewTrip = { pickup: Place; dropoff: Place; cls: VehicleClass; payment: PaymentMethod; route: Route; quote: Quote }

export type TaxiApi = {
  mode: 'demo' | 'cloud'
  /** Signed-in role in cloud mode; undefined in demo mode, where every view is open. */
  role?: Role
  company?: CompanyRow
  state: State
  /** The driver profile of the signed-in user (in demo mode: the sample driver). */
  meId?: string
  /** The rider's current trip, if any. */
  myTripId?: string
  setMyTripId: (id?: string) => void
  /** True until the first data has loaded (cloud mode). */
  loading?: boolean
  /** Last action error, in plain language, for the notice bar. */
  error?: string
  clearError: () => void
  requestTrip: (t: NewTrip) => Promise<Trip>
  cancel: (tripId: string) => void
  accept: (tripId: string) => void
  decline: (tripId: string) => void
  arrive: (tripId: string) => void
  start: (tripId: string) => void
  complete: (tripId: string) => void
  setDriverStatus: (driverId: string, s: DriverStatus) => void
}

export const TaxiContext = createContext<TaxiApi | null>(null)

export function useTaxi() {
  const ctx = useContext(TaxiContext)
  if (!ctx) throw new Error('useTaxi must be used inside a taxi provider')
  return ctx
}

export const isActive = (t: Trip) => !['completed', 'cancelled'].includes(t.status)
