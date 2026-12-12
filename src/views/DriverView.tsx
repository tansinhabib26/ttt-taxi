import { useEffect, useState } from 'react'
import { payout } from '../domain/pricing'
import { MapView } from '../components/MapView'
import { DriverCard } from '../components/DriverCard'
import { Progress } from '../components/Progress'
import { useI18n } from '../i18n/I18n'
import { isActive, useTaxi } from '../state/TaxiContext'

export function DriverView() {
  const { t, eur, num } = useI18n()
  const { state, mode, meId, accept, decline, arrive, start, complete, setDriverStatus } = useTaxi()
  const me = state.drivers.find((d) => d.id === meId)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [])
  if (!me) return <p className="panel">No driver profile is linked to this account.</p>

  const offer = state.trips.find((x) => x.status === 'offered' && x.driverId === me.id)
  const job = state.trips.find((x) => x.driverId === me.id && isActive(x) && x.status !== 'offered')
  const online = me.status !== 'offline'
  const secs = offer?.offerExpiresAt ? Math.max(0, Math.ceil((offer.offerExpiresAt - now) / 1000)) : 0

  const routes = job
    ? job.status === 'accepted' && job.approach ? [{ path: job.approach, kind: 'approach' as const }, { path: job.route, kind: 'trip' as const }] : [{ path: job.route, kind: 'trip' as const }]
    : offer ? [{ path: offer.route, kind: 'preview' as const }] : []
  const focus = job ?? offer
  // Demo cars drive themselves; real drivers decide when they have arrived.
  const legDone = (p: number) => mode === 'cloud' || p >= 1

  return (
    <div className="split">
      <MapView
        label={t('liveMap')} drivers={[me]} meId={me.id} routes={routes}
        pickup={focus?.pickup} dropoff={focus?.dropoff}
        fitTo={focus ? [me.pos, ...focus.route] : [me.pos]}
      />
      <section className="panel">
        <DriverCard driver={me} />
        <div className="switch">
          <button
            role="switch" aria-checked={online} className="toggle" id="online" disabled={!!job}
            onClick={() => setDriverStatus(me.id, online ? 'offline' : 'available')}
          ><span className="sr">{t('online')}</span></button>
          <label htmlFor="online"><b>{online ? (me.status === 'busy' ? t('busy') : t('online')) : t('offline')}</b></label>
        </div>

        {offer && (
          <div className="request" aria-live="assertive">
            <h2 className="status">{t('newRequest')}</h2>
            <p className="big">{offer.pickup.name} → {offer.dropoff.name}</p>
            <p><span className="price">{eur(offer.quote.total)}</span></p>
            <p className="muted">{num(offer.quote.distanceKm)} km · {offer.quote.durationMin} min · {t(offer.cls)} · {t(offer.payment)}</p>
            <Progress value={secs / 15} label={t('secondsLeft', { s: secs })} />
            <p className="small muted">{t('secondsLeft', { s: secs })}</p>
            <div className="row">
              <button className="primary" onClick={() => accept(offer.id)}>{t('accept')}</button>
              <button className="ghost" onClick={() => decline(offer.id)}>{t('decline')}</button>
            </div>
          </div>
        )}

        {job && (
          <div className="request">
            <h2 className="status">{job.status === 'accepted' ? t('toPickup') : t(job.status)}</h2>
            <p className="big">{job.pickup.name} → {job.dropoff.name}</p>
            <p className="muted">{eur(job.quote.total)} · {t(job.payment)} · {t('fixedPrice')}</p>
            {mode === 'demo' && (job.status === 'accepted' || job.status === 'in_progress') && <Progress value={job.progress} label={t(job.status)} />}
            {job.status === 'accepted' && <button className="primary wide" disabled={!legDone(job.progress)} onClick={() => arrive(job.id)}>{t('arrivedBtn')}</button>}
            {job.status === 'arrived' && <button className="primary wide" onClick={() => start(job.id)}>{t('startTrip')}</button>}
            {job.status === 'in_progress' && <button className="primary wide" disabled={!legDone(job.progress)} onClick={() => complete(job.id)}>{t('completeTrip')}</button>}
          </div>
        )}

        {!offer && !job && <p className="muted">{online ? t('waiting') : t('goOnline')}</p>}

        <div className="earnings">
          <h3>{t('today')}</h3>
          <span className="price">{eur(me.earningsToday)}</span>
          <p className="muted">{me.tripsToday} {t('trips').toLowerCase()} · {t('payout')} {eur(payout(me.earningsToday))}</p>
        </div>
      </section>
    </div>
  )
}
