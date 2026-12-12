import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import type { Trip } from '../domain/types'
import { reducer } from '../state/reducer'
import { TaxiContext, type NewTrip, type TaxiApi } from '../state/TaxiContext'
import { db } from './supabase'
import { friendlyError, reportError } from '../lib/monitoring'
import { toDriver, toTrip, type CompanyRow, type DriverRow, type ProfileRow, type TripRow } from './mappers'

/**
 * Cloud mode: the same UI backed by Supabase. Reads come from tables limited by
 * row level security; every state change is a database function that checks
 * the caller's role. Realtime keeps every open screen in sync.
 */
export function CloudProvider({ profile, company, children }: { profile: ProfileRow; company: CompanyRow; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { drivers: [], trips: [] })
  const [myTripId, setMyTripId] = useState<string>()
  const [meId, setMeId] = useState<string>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  const stateRef = useRef(state)
  useEffect(() => { stateRef.current = state }, [state])

  useEffect(() => {
    const sb = db()
    let alive = true
    ;(async () => {
      const [d, t] = await Promise.all([
        sb.from('drivers').select('*').eq('company_id', company.id),
        sb.from('trips').select('*').eq('company_id', company.id).order('created_at', { ascending: false }).limit(200),
      ])
      if (!alive) return
      setLoading(false)
      if (d.error || t.error) {
        reportError(d.error ?? t.error, { source: 'initial-load' })
        setError(friendlyError((d.error ?? t.error)!.message))
        return
      }
      const drivers = ((d.data ?? []) as DriverRow[]).map((r) => toDriver(r, company))
      const trips = ((t.data ?? []) as TripRow[]).map(toTrip)
      dispatch({ type: 'replace', state: { drivers, trips } })
      setMeId(((d.data ?? []) as DriverRow[]).find((r) => r.profile_id === profile.id)?.id)
      const mine = trips.find((x) => !['completed', 'cancelled'].includes(x.status) && (t.data as TripRow[]).find((r) => r.id === x.id)?.rider_id === profile.id)
      if (mine) setMyTripId(mine.id)
    })()
    const ch = sb
      .channel(`company-${company.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trips', filter: `company_id=eq.${company.id}` }, (p) => {
        if (p.new && 'id' in p.new) dispatch({ type: 'upsertTrip', trip: toTrip(p.new as TripRow) })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers', filter: `company_id=eq.${company.id}` }, (p) => {
        if (p.new && 'id' in p.new) dispatch({ type: 'upsertDriver', driver: toDriver(p.new as DriverRow, company) })
      })
      .subscribe()
    return () => { alive = false; void sb.removeChannel(ch) }
  }, [company, profile.id])

  // Re-dispatch offers that ran out (the rider's screen nudges the server).
  useEffect(() => {
    const id = setInterval(() => {
      const t = stateRef.current.trips.find((x) => x.id === myTripId)
      if (t && (t.status === 'requested' || (t.status === 'offered' && (t.offerExpiresAt ?? 0) < Date.now()))) {
        void db().rpc('dispatch_trip', { p_trip: t.id })
      }
    }, 3000)
    return () => clearInterval(id)
  }, [myTripId])

  // Drivers share their GPS position while online.
  useEffect(() => {
    const me = state.drivers.find((d) => d.id === meId)
    if (!me || me.status === 'offline' || !('geolocation' in navigator)) return
    const watch = navigator.geolocation.watchPosition(
      (p) => void db().rpc('set_my_status', { p_status: 'available', p_lat: p.coords.latitude, p_lng: p.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, maximumAge: 10_000 },
    )
    return () => navigator.geolocation.clearWatch(watch)
  }, [meId, state.drivers])

  const call = useCallback(async (fn: string, args: Record<string, unknown>) => {
    const { error } = await db().rpc(fn, args)
    if (error) {
      reportError(error, { source: fn })
      setError(friendlyError(error.message))
    }
  }, [])

  const requestTrip = useCallback(async (n: NewTrip): Promise<Trip> => {
    const { data, error } = await db().from('trips').insert({
      company_id: company.id, rider_id: profile.id, pickup: n.pickup, dropoff: n.dropoff, cls: n.cls,
      payment: n.payment, quote: n.quote, route: n.route.path,
    }).select().single()
    if (error) {
      setError(friendlyError(error.message))
      throw error
    }
    const trip = toTrip(data as TripRow)
    dispatch({ type: 'upsertTrip', trip })
    setMyTripId(trip.id)
    await call('dispatch_trip', { p_trip: trip.id })
    return trip
  }, [company.id, profile.id, call])

  const api = useMemo<TaxiApi>(() => ({
    mode: 'cloud', state, meId, myTripId, setMyTripId, requestTrip,
    role: profile.role, company, loading, error, clearError: () => setError(undefined),
    cancel: (id) => void call('cancel_trip', { p_trip: id }),
    accept: (id) => void call('respond_offer', { p_trip: id, p_accept: true }),
    decline: (id) => void call('respond_offer', { p_trip: id, p_accept: false }),
    arrive: (id) => void call('advance_trip', { p_trip: id, p_to: 'arrived' }),
    start: (id) => void call('advance_trip', { p_trip: id, p_to: 'in_progress' }),
    complete: (id) => void call('advance_trip', { p_trip: id, p_to: 'completed' }),
    setDriverStatus: (_driverId, s) => void call('set_my_status', { p_status: s }),
  }), [state, meId, myTripId, requestTrip, call, profile.role, company, loading, error])

  return <TaxiContext.Provider value={api}>{children}</TaxiContext.Provider>
}
