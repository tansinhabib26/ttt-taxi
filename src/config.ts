/** All runtime configuration comes from VITE_* variables at build time. */
const env = import.meta.env

const supabaseUrl = env.VITE_SUPABASE_URL?.trim()
const supabaseKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? env.VITE_SUPABASE_ANON_KEY)?.trim()

if (Boolean(supabaseUrl) !== Boolean(supabaseKey)) {
  console.warn('Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to turn on SaaS mode. Running the demo instead.')
}
if (supabaseKey && /^(sb_secret_|eyJ.*service_role)/.test(supabaseKey)) {
  throw new Error('A secret Supabase key was put in the website build. Use the publishable key instead.')
}

export const config = {
  supabaseUrl,
  supabaseKey,
  cloudEnabled: Boolean(supabaseUrl && supabaseKey),
  osrmUrl: env.VITE_OSRM_URL?.trim() || 'https://router.project-osrm.org',
  repoUrl: env.VITE_REPO_URL?.trim() || undefined,
  sentryDsn: env.VITE_SENTRY_DSN?.trim() || undefined,
  contactEmail: env.VITE_CONTACT_EMAIL?.trim() || undefined,
}
