import { useEffect, useMemo, useState } from 'react'
import { PLACES } from '../data/places'
import { quoteFare } from '../domain/pricing'
import { haversineKm } from '../domain/geo'
import { getRoute, type Route } from '../domain/routing'
import type { PaymentMethod, Trip, VehicleClass } from '../domain/types'
import { MapView } from '../components/MapView'
import { DriverCard } from '../components/DriverCard'
import { Progress } from '../components/Progress'
import { useI18n } from '../i18n/I18n'
import { useTaxi } from '../state/TaxiContext'

const CLASSES: VehicleClass[] = ['standard', 'estate', 'van', 'electric']
const PAYMENTS: PaymentMethod[] = ['card', 'mobilepay', 'applepay', 'googlepay']

export function RiderView() {
  const { state, myTripId } = useTaxi()
  const trip = state.trips.find((t) => t.id === myTripId)
  return trip && trip.status !== 'cancelled' ? <TripScreen trip={trip} /> : <BookingScreen />
}

function BookingScreen() {
  const { t, eur, num } = useI18n()
  const { state, requestTrip } = useTaxi()
  const [from, setFrom] = useState('central')
  const [to, setTo] = useState('airport')
  const [cls, setCls] = useState<VehicleClass>('standard')
  const [payment, setPayment] = useState<PaymentMethod>('mobilepay')
  const [routed, setRouted] = useState<{ key: string; route: Route }>()
  const [busy, setBusy] = useState(false)
  const pickup = PLACES.find((p) => p.id === from)!
  const dropoff = PLACES.find((p) => p.id === to)!
  const same = from === to
  const key = `${from}>${to}`
  const route = routed?.key === key ? routed.route : undefined

  useEffect(() => {
    if (same) return
    const ctrl = new AbortController()
    getRoute(pickup.pos, dropoff.pos, ctrl.signal).then((route) => setRouted({ key, route })).catch(() => {})
    return () => ctrl.abort()
  }, [pickup, dropoff, same, key])

  const quotes = useMemo(
    () => (route ? Object.fromEntries(CLASSES.map((c) => [c, quoteFare(route.distanceKm, route.durationMin, c)])) : undefined),
    [route],
  )
  const q = quotes?.[cls]

  const book = async () => {
    if (!route || !q) return
    setBusy(true)
    try { await requestTrip({ pickup, dropoff, cls, payment, route, quote: q }) } catch { /* shown in the notice bar */ } finally { setBusy(false) }
  }

  return (
    <div className="split">
      <MapView
        label={t('liveMap')}
        drivers={state.drivers.filter((d) => d.status !== 'offline')}
        pickup={pickup}
        dropoff={same ? undefined : dropoff}
        routes={route && !same ? [{ path: route.path, kind: 'preview' }] : []}
        fitTo={route && !same ? route.path : [pickup.pos]}
      />
      <form className="panel" onSubmit={(e) => { e.preventDefault(); void book() }}>
        <div className="where">
          <label className="field">
            <span>{t('pickup')}</span>
            <select id="pickup" value={from} onChange={(e) => setFrom(e.target.value)}>
              {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <button type="button" className="ghost swap" onClick={() => { setFrom(to); setTo(from) }} aria-label={t('swap')}>⇅</button>
          <label className="field">
            <span>{t('dropoff')}</span>
            <select id="dropoff" value={to} onChange={(e) => setTo(e.target.value)}>
              {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="choices">
          <legend>{t('vehicle')}</legend>
          {CLASSES.map((c) => (
            <label key={c}>
              <input type="radio" name="cls" value={c} checked={cls === c} onChange={() => setCls(c)} />
              <b>{t(c)}</b>
              <small>{quotes ? eur(quotes[c].total) : '…'}</small>
            </label>
          ))}
        </fieldset>

        <fieldset className="choices">
          <legend>{t('payment')}</legend>
          {PAYMENTS.map((p) => (
            <label key={p}>
              <input type="radio" name="payment" value={p} checked={payment === p} onChange={() => setPayment(p)} />
              <b>{t(p)}</b>
            </label>
          ))}
        </fieldset>

        {same ? (
          <p className="muted">{t('samePlace')}</p>
        ) : !q ? (
          <p className="muted">{t('calculating')}</p>
        ) : (
          <>
            <div className="price-line">
              <span className="price">{eur(q.total)}</span>
              <span className="tag">{t('fixedPrice')}</span>
            </div>
            <dl className="breakdown">
              <dt>{t('startFee')}</dt><dd>{eur(q.startFee)}</dd>
              <dt>{t('distance')} {num(q.distanceKm)} km</dt><dd>{eur(q.distanceFee)}</dd>
              <dt>{t('time')} {q.durationMin} min</dt><dd>{eur(q.timeFee)}</dd>
              <dt>{t('vatIncl', { rate: `${num(q.vatRate * 100)} %` })}</dt><dd>{eur(q.vat)}</dd>
            </dl>
            <p className="small muted">{t('fixedNote')}{route?.source === 'estimate' ? ` ${t('routeEstimate')}` : ''}</p>
          </>
        )}
        <button className="primary wide" disabled={!q || same || busy}>{q ? t('book', { price: eur(q.total) }) : t('calculating')}</button>
      </form>
    </div>
  )
}

function TripScreen({ trip }: { trip: Trip }) {
  const { t, eur, num } = useI18n()
  const { state, cancel, setMyTripId } = useTaxi()
  const driver = state.drivers.find((d) => d.id === trip.driverId)
  const waiting = trip.status === 'requested' || trip.status === 'offered'
  const overall =
    waiting ? 0.08 : trip.status === 'accepted' ? 0.1 + trip.progress * 0.35 : trip.status === 'arrived' ? 0.45 : trip.status === 'in_progress' ? 0.5 + trip.progress * 0.5 : 1
  const routes = [
    ...(trip.status === 'accepted' && trip.approach ? [{ path: trip.approach, kind: 'approach' as const }] : []),
    { path: trip.route, kind: 'trip' as const },
  ]
  const fit = trip.status === 'accepted' && trip.approach ? [...trip.approach, ...trip.route] : trip.route

  return (
    <div className="split">
      <MapView label={t('liveMap')} drivers={driver ? [driver] : state.drivers.filter((d) => d.status === 'available')} pickup={trip.pickup} dropoff={trip.dropoff} routes={routes} fitTo={fit} />
      <section className="panel" aria-live="polite">
        <h2 className="status">{t(trip.status)}</h2>
        <p>{trip.pickup.name} → {trip.dropoff.name}</p>
        <Progress value={overall} label={t(trip.status)} />
        {trip.status === 'accepted' && <p>{t('pickupIn', { min: driver ? Math.max(1, Math.round((haversineKm(driver.pos, trip.pickup.pos) * 1.3 / 30) * 60)) : 5 })}</p>}
        {driver && !waiting && <DriverCard driver={driver} />}

        {trip.status === 'completed' && driver ? (
          <div className="receipt">
            <h3>{t('receipt')} {trip.displayId ?? trip.id}</h3>
            <dl className="breakdown">
              <dt>{t('distance')}</dt><dd>{num(trip.quote.distanceKm)} km · {trip.quote.durationMin} min</dd>
              <dt>{t('exclVat')}</dt><dd>{eur(trip.quote.total - trip.quote.vat)}</dd>
              <dt>{t('vatIncl', { rate: `${num(trip.quote.vatRate * 100)} %` })}</dt><dd>{eur(trip.quote.vat)}</dd>
              <dt className="total">{t('total')}</dt><dd className="total">{eur(trip.quote.total)}</dd>
              <dt>{t('paidWith')}</dt><dd>{t(trip.payment)}</dd>
            </dl>
            <p className="small muted">
              {t('operator')}: {driver.operator.name} · {t('businessId')} {driver.operator.businessId} · {t('transportLicence')} {driver.operator.transportLicence}
            </p>
            <button className="primary wide" onClick={() => setMyTripId(undefined)}>{t('bookAnother')}</button>
          </div>
        ) : (
          <div className="price-line">
            <span className="price small-price">{eur(trip.quote.total)}</span>
            <span className="tag">{t('fixedPrice')}</span>
          </div>
        )}
        {['requested', 'offered', 'accepted', 'arrived'].includes(trip.status) && (
          <button className="ghost" onClick={() => { cancel(trip.id); setMyTripId(undefined) }}>{t('cancel')}</button>
        )}
      </section>
    </div>
  )
}
