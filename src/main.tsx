import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { config } from './config'
import { I18nProvider } from './i18n/I18n'
import { DemoProvider } from './state/DemoProvider'
import { ErrorBoundary } from './components/ErrorBoundary'
import { initMonitoring } from './lib/monitoring'

initMonitoring()

// Loaded only in SaaS mode, keeping the demo bundle small.
const CloudGate = lazy(() => import('./cloud/CloudGate').then((m) => ({ default: m.CloudGate })))

// On phones, tables stack into cards; label each cell with its column header (re-run on language change).
new MutationObserver(() => {
  for (const c of document.querySelectorAll<HTMLTableCellElement>('.stack td')) {
    c.dataset.l = c.closest('table')?.querySelector('thead tr')?.children[c.cellIndex]?.textContent ?? ''
  }
}).observe(document.body, { childList: true, subtree: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <I18nProvider>
        {config.cloudEnabled ? (
          <Suspense fallback={<div className="gate"><div className="panel">Loading…</div></div>}>
            <CloudGate><App /></CloudGate>
          </Suspense>
        ) : (
          <DemoProvider><App /></DemoProvider>
        )}
      </I18nProvider>
    </ErrorBoundary>
  </StrictMode>,
)
