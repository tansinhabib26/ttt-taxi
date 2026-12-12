import { COMMISSION, payout } from '../domain/pricing'
import { expiresSoon } from '../domain/dispatch'
import type { DriverStatus, TripStatus } from '../domain/types'
import { MapView } from '../components/MapView'
import { useI18n } from '../i18n/I18n'
import { isActive, useTaxi } from '../state/TaxiContext'
import { lazy, Suspense } from 'react'

const StaffTools = lazy(() => import('../cloud/StaffTools').then((m) => ({ default: m.StaffTools })))

const tripPill = (s: TripStatus) => (s === 'completed' ? '' : s === 'cancelled' ? 'muted-pill' : s === 'requested' || s === 'offered' ? 'yellow' : 'dark')
const driverPill = (s: DriverStatus) => (s === 'available' ? 'yellow' : s === 'busy' ? 'dark' : '')

export function DispatchView() {
  const { t, eur, num } = useI18n()
  const { state, mode, role } = useTaxi()
  const active = state.trips.filter(isActive)
  const done = state.trips.filter((x) => x.status === 'completed')
  const revenue = state.drivers.reduce((s, d) => s + d.earningsToday, 0)
  const tripsToday = state.drivers.reduce((s, d) => s + d.tripsToday, 0)
  const online = state.drivers.filter((d) => d.status !== 'offline').length
  const kpis = [
    [t('activeTrips'), String(active.length)],
    [t('driversOnline'), `${online} / ${state.drivers.length}`],
    [t('revenueToday'), eur(revenue)],
    [t('avgFare'), eur(tripsToday ? revenue / tripsToday : 0)],
  ]
  const name = (id?: string) => state.drivers.find((d) => d.id === id)?.name ?? '–'

  return (
    <div className="dispatch">
      <div className="kpis">
        {kpis.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
      </div>
      <MapView
        label={t('liveMap')} drivers={state.drivers}
        routes={active.flatMap((x) => [{ path: x.route, kind: 'trip' as const }])}
        fitTo={state.drivers.map((d) => d.pos)}
      />

      <h2>{t('trips')}</h2>
      <div className="scroll">
        <table className="stack">
          <thead><tr><th>{t('id')}</th><th>{t('route')}</th><th>{t('driverName')}</th><th>{t('status')}</th><th>{t('payment')}</th><th className="n">{t('fare')}</th></tr></thead>
          <tbody>
            {active.length + done.length === 0 && (
              <tr><td colSpan={6} className="empty">{t('noTrips')}</td></tr>
            )}
            {[...active, ...done].map((x) => (
              <tr key={x.id}>
                <td>{x.displayId ?? x.id}</td>
                <td>{x.pickup.name} → {x.dropoff.name}</td>
                <td>{name(x.driverId)}</td>
                <td><span className={`pill ${tripPill(x.status)}`}>{t(x.status)}</span></td>
                <td>{t(x.payment)}</td>
                <td className="n">{eur(x.quote.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>{t('drivers')}</h2>
      <div className="scroll">
        <table className="stack">
          <thead><tr><th>{t('driverName')}</th><th>{t('status')}</th><th>{t('vehicle')}</th><th>{t('licenceValid')}</th><th>{t('taximeter')}</th><th className="n">{t('rating')}</th><th className="n">{t('payout')}</th></tr></thead>
          <tbody>
            {state.drivers.length === 0 && (
              <tr><td colSpan={7} className="empty">{t('noDrivers')}</td></tr>
            )}
            {state.drivers.map((d) => (
              <tr key={d.id}>
                <td>{d.name}<div className="small muted">{d.licence} · {d.operator.name}</div></td>
                <td><span className={`pill ${driverPill(d.status)}`}>{t(d.status === 'busy' ? 'busy' : d.status)}</span></td>
                <td>{d.vehicle.model} <span className="plate">{d.vehicle.plate}</span></td>
                <td>{expiresSoon(d.licenceExpiry) ? <span className="pill red" title={t('expiresSoon')}>{d.licenceExpiry}</span> : d.licenceExpiry}</td>
                <td>{d.vehicle.taximeter ? t('yes') : <span className="pill red">{t('missing')}</span>}</td>
                <td className="n">{num(d.rating, 2, 2)}</td>
                <td className="n">{eur(payout(d.earningsToday))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {mode === 'cloud' && role === 'admin' && <Suspense fallback={null}><StaffTools /></Suspense>}
      <p className="small muted">{t('payoutNote', { c: `${COMMISSION * 100} %` })}</p>
    </div>
  )
}
