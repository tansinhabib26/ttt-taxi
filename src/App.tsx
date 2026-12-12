import { lazy, Suspense, useEffect, useState } from 'react'
import { config } from './config'
import { useI18n } from './i18n/I18n'
import type { Lang } from './i18n/strings'
import { useTaxi } from './state/TaxiContext'
import { RiderView } from './views/RiderView'
import { DriverView } from './views/DriverView'
import { DispatchView } from './views/DispatchView'
import { PrivacyView } from './views/PrivacyView'

// Cloud-only pieces load on demand, so the demo never downloads the Supabase client.
const AccountMenu = lazy(() => import('./cloud/AccountMenu').then((m) => ({ default: m.AccountMenu })))

type View = 'ride' | 'drive' | 'dispatch' | 'privacy'
const VIEWS: View[] = ['ride', 'drive', 'dispatch', 'privacy']
const fromHash = (): View | undefined => (VIEWS.includes(location.hash.slice(1) as View) ? (location.hash.slice(1) as View) : undefined)

export default function App() {
  const { t, lang, setLang } = useI18n()
  const { mode, state, meId, role, loading, error, clearError } = useTaxi()
  // In cloud mode each role sees only its own views.
  const tabs: View[] = role === 'rider' ? ['ride'] : role === 'driver' ? ['drive'] : role ? ['dispatch', 'ride'] : ['ride', 'drive', 'dispatch']
  const [picked, setView] = useState<View | undefined>(fromHash)
  const view = picked === 'privacy' || (picked && tabs.includes(picked)) ? picked : tabs[0]
  useEffect(() => {
    const on = () => setView(fromHash())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { document.documentElement.lang = lang }, [lang])
  const pendingOffer = state.trips.some((x) => x.status === 'offered' && x.driverId === meId)
  const label: Record<View, string> = { ride: t('rider'), drive: t('driver'), dispatch: t('dispatch'), privacy: t('privacy') }

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="brand">
          <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="10" width="28" height="14" rx="4" /><rect x="10" y="5" width="12" height="7" rx="2" /></svg>
          <div>
            <h1>{t('appName')}</h1>
            <p>{t('tagline')}</p>
          </div>
        </div>
        {tabs.length > 1 && (
          <nav className="tabs" aria-label="Views">
            {tabs.map((v) => (
              <a key={v} href={`#${v}`} aria-current={view === v ? 'page' : undefined}>
                {label[v]}
                {v === 'drive' && pendingOffer && <><span className="dot" aria-hidden="true" /><span className="sr">, {t('newRequest')}</span></>}
              </a>
            ))}
          </nav>
        )}
        <div className="tools">
          <div className="lang" role="group" aria-label="Language">
            {(['fi', 'sv', 'en'] as Lang[]).map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
          {mode === 'cloud' && <Suspense fallback={null}><AccountMenu /></Suspense>}
        </div>
      </header>
      {mode === 'demo' && <p className="demo-badge">{t('demoBadge')}</p>}
      {error && (
        <div className="notice" role="alert">
          <span>{error}</span>
          <button className="ghost" onClick={clearError}>{t('dismiss')}</button>
        </div>
      )}
      <main id="main" tabIndex={-1}>
        {loading ? <p className="panel" aria-busy="true">{t('loading')}</p>
          : view === 'privacy' ? <PrivacyView />
          : view === 'ride' ? <RiderView />
          : view === 'drive' ? <DriverView />
          : <DispatchView />}
      </main>
      <footer>
        <span>Map data © OpenStreetMap contributors · Routing by OSRM</span>
        <span className="links">
          <a href="#privacy">{t('privacy')}</a>
          {config.repoUrl && <a href={config.repoUrl}>Source on GitHub</a>}
        </span>
      </footer>
    </>
  )
}
