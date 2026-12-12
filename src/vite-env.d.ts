/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_OSRM_URL?: string
  readonly VITE_REPO_URL?: string
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_CONTACT_EMAIL?: string
}
