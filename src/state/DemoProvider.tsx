import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { DEMO_DRIVER_ID, SEED_DRIVERS, seedTrips } from '../data/seed'
import { pickDriver } from '../domain/dispatch'
import { getRoute } from '../domain/routing'
import type { Trip } from '../domain/types'
import { demoLegSeconds, reducer } from './reducer'
import { TaxiContext, type NewTrip, type TaxiApi } from './TaxiContext'

const OFFER_SECONDS = 15
const BOT_DELAY_MS = 1500
let seq = 1041

/**
 * Demo mode: the whole marketplace runs in the browser. Other drivers are
 * simulated and accept, drive and finish rides on their own; the sample driver
 * (Mikko) is controlled by you in the Drive tab.
 */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({ drivers: SEED_DRIVERS, trips: seedTrips() }))
  const [myTripId, setMyTripId] = useState<string>()
  const stateRef = useRef(state)
  useEffect(() => { stateRef.current = state }, [state])
  const scheduled = useRef(new Set<string>())

  // Clock: move cars and expire offers.
  useEffect(() => {
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      dispatch({ type: 'tick', dt: (now - last) / 1000 })
      last = now
      for (const t of stateRef.current.trips) {
        if (t.status === 'offered' && t.offerExpiresAt && Date.now() > t.offerExpiresAt) {
          dispatch({ type: 'decline', tripId: t.id, driverId: t.driverId! })
        }
      }
    }, 200)
    return () => clearInterval(id)
  }, [])

  const accept = useCallback(async (tripId: string) => {
    const trip = stateRef.current.trips.find((t) => t.id === tripId)
    const driver = stateRef.current.drivers.find((d) => d.id === trip?.driverId)
    if (!trip || !driver || trip.status !== 'offered') return
    const r = await getRoute(driver.pos, trip.pickup.pos)
    dispatch({ type: 'accept', tripId, approach: r.path, legSeconds: demoLegSeconds(r.durationMin) })
  }, [])

  // Dispatcher and simulated drivers react to trip changes.
  useEffect(() => {
    const once = (key: string, ms: number, fn: () => void) => {
      if (scheduled.current.has(key)) return
      scheduled.current.add(key)
      setTimeout(fn, ms)
    }
    for (const t of state.trips) {
      const bot = t.driverId && t.driverId !== DEMO_DRIVER_ID
      if (t.status === 'requested') {
        const d = pickDriver(t, state.drivers)
        if (d) {
          const expiresAt = Date.now() + (d.id === DEMO_DRIVER_ID ? OFFER_SECONDS * 1000 : 10_000)
          dispatch({ type: 'offer', tripId: t.id, driverId: d.id, expiresAt })
        }
      } else if (t.status === 'offered' && bot) {
        once(`${t.id}:accept:${t.driverId}`, BOT_DELAY_MS, () => accept(t.id))
      } else if (t.status === 'accepted' && t.progress >= 1 && bot) {
        dispatch({ type: 'arrive', tripId: t.id })
      } else if (t.status === 'arrived' && bot) {
        once(`${t.id}:start`, BOT_DELAY_MS, () => dispatch({ type: 'start', tripId: t.id, legSeconds: demoLegSeconds(t.quote.durationMin) }))
      } else if (t.status === 'in_progress' && t.progress >= 1 && bot) {
        dispatch({ type: 'complete', tripId: t.id, now: Date.now() })
      }
    }
  }, [state, accept])

  const requestTrip = useCallback(async (n: NewTrip): Promise<Trip> => {
    const trip: Trip = {
      id: `T-${seq++}`, pickup: n.pickup, dropoff: n.dropoff, cls: n.cls, payment: n.payment, quote: n.quote,
      route: n.route.path, status: 'requested', declinedBy: [], progress: 0, legSeconds: 0, createdAt: Date.now(),
    }
    dispatch({ type: 'request', trip })
    setMyTripId(trip.id)
    return trip
  }, [])

  const api = useMemo<TaxiApi>(() => ({
    mode: 'demo', state, meId: DEMO_DRIVER_ID, myTripId, setMyTripId, requestTrip, clearError: () => {},
    cancel: (tripId) => dispatch({ type: 'cancel', tripId }),
    accept: (tripId) => void accept(tripId),
    decline: (tripId) => {
      const t = stateRef.current.trips.find((x) => x.id === tripId)
      if (t?.driverId) dispatch({ type: 'decline', tripId, driverId: t.driverId })
    },
    arrive: (tripId) => dispatch({ type: 'arrive', tripId }),
    start: (tripId) => {
      const t = stateRef.current.trips.find((x) => x.id === tripId)
      if (t) dispatch({ type: 'start', tripId, legSeconds: demoLegSeconds(t.quote.durationMin) })
    },
    complete: (tripId) => dispatch({ type: 'complete', tripId, now: Date.now() }),
    setDriverStatus: (driverId, status) => dispatch({ type: 'driverStatus', driverId, status }),
  }), [state, myTripId, requestTrip, accept])

  return <TaxiContext.Provider value={api}>{children}</TaxiContext.Provider>
}
