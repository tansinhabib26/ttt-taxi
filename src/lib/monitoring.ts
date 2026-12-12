import { config } from '../config'

type Sentry = typeof import('@sentry/react')
let sentry: Promise<Sentry> | undefined

/** Starts Sentry error monitoring only when VITE_SENTRY_DSN is set, so the demo ships without it. */
export function initMonitoring() {
  if (!config.sentryDsn) return
  sentry = import('@sentry/react').then((S) => {
    S.init({ dsn: config.sentryDsn, environment: import.meta.env.MODE, tracesSampleRate: 0.1 })
    return S
  })
  addEventListener('unhandledrejection', (e) => reportError(e.reason, { source: 'unhandledrejection' }))
}

/** Log an error and, when monitoring is on, send it to Sentry. Never send personal data in `context`. */
export function reportError(error: unknown, context: Record<string, string> = {}) {
  console.error(error, context)
  void sentry?.then((S) => S.captureException(error, { tags: context }))
}

/** Turn database and network errors into a sentence a user can act on. */
export function friendlyError(message: string): string {
  if (/fetch|network|Failed to fetch/i.test(message)) return 'No connection. Check your internet and try again.'
  if (/JWT|session|not authenticated/i.test(message)) return 'Your session has ended. Please sign in again.'
  if (/below the allowed minimum/i.test(message)) return 'That price is not valid. Please refresh the quote.'
  if (/no such offer/i.test(message)) return 'This ride request is no longer available.'
  if (/active ride/i.test(message)) return 'Finish or cancel your current ride first.'
  if (/row-level security|not allowed|permission/i.test(message)) return 'You do not have permission to do that.'
  if (/check constraint/i.test(message)) return 'Some details are not in the right format. Please check and try again.'
  return 'Something went wrong. Please try again.'
}
