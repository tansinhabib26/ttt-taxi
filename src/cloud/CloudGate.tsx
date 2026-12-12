import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db } from './supabase'
import { CloudProvider } from './CloudProvider'
import type { CompanyRow, ProfileRow } from './mappers'

type Loaded = { profile: ProfileRow; company: CompanyRow | null }

/** Sign-in, then company onboarding, then the app. */
export function CloudGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [loaded, setLoaded] = useState<Loaded>()

  useEffect(() => {
    const sb = db()
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const load = useCallback(async () => {
    const sb = db()
    const { data: profile } = await sb.from('profiles').select('*').single()
    if (!profile) return
    const { data: company } = profile.company_id
      ? await sb.from('companies').select('*').eq('id', profile.company_id).single()
      : { data: null }
    setLoaded({ profile, company })
  }, [])

  useEffect(() => { if (session) void load() }, [session, load])

  if (session === undefined) return <Center>Loading…</Center>
  if (!session) return <SignIn />
  if (!loaded || loaded.profile.id !== session.user.id) return <Center>Loading your account…</Center>
  if (!loaded.company) return <Onboard onDone={load} />
  return <CloudProvider profile={loaded.profile} company={loaded.company}>{children}</CloudProvider>
}

const Center = ({ children }: { children: ReactNode }) => <div className="gate"><div className="panel">{children}</div></div>

function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [msg, setMsg] = useState<string>()
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setMsg(undefined)
    const sb = db()
    const { error } = mode === 'in'
      ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password, options: { data: { full_name: name } } })
    if (error) setMsg(error.message)
    else if (mode === 'up') setMsg('Check your email to confirm your account, then sign in.')
  }
  return (
    <div className="gate">
      <form className="panel" onSubmit={submit}>
        <h1>TTT TAXI</h1>
        <p className="muted">{mode === 'in' ? 'Sign in to your company account.' : 'Create an account. You can start a company or join one next.'}</p>
        {mode === 'up' && <label className="field"><span>Full name</span><input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></label>}
        <label className="field"><span>Email</span><input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="field"><span>Password</span><input id="password" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {msg && <p className="note" role="status">{msg}</p>}
        <button className="primary wide">{mode === 'in' ? 'Sign in' : 'Create account'}</button>
        <button type="button" className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}
        </button>
      </form>
    </div>
  )
}

function Onboard({ onDone }: { onDone: () => void }) {
  const [tab, setTab] = useState<'company' | 'rider' | 'driver'>('company')
  const [f, setF] = useState({ name: '', businessId: '', licence: '', code: '' })
  const [msg, setMsg] = useState<string>()
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const sb = db()
    const { error } =
      tab === 'company' ? await sb.rpc('create_company', { p_name: f.name, p_business_id: f.businessId, p_transport_licence: f.licence })
      : tab === 'rider' ? await sb.rpc('join_as_rider', { p_join_code: f.code })
      : await sb.rpc('claim_driver', { p_invite_code: f.code })
    if (error) setMsg(error.message)
    else onDone()
  }
  return (
    <div className="gate">
      <form className="panel" onSubmit={submit}>
        <h1>Get started</h1>
        <div className="seg" role="tablist">
          {(['company', 'rider', 'driver'] as const).map((k) => (
            <button type="button" role="tab" key={k} aria-selected={tab === k} onClick={() => setTab(k)}>
              {k === 'company' ? 'Start a company' : k === 'rider' ? 'Join as rider' : 'Join as driver'}
            </button>
          ))}
        </div>
        {tab === 'company' ? (
          <>
            <label className="field"><span>Company name</span><input id="cname" value={f.name} onChange={set('name')} required /></label>
            <label className="field"><span>Business ID (Y-tunnus)</span><input id="bid" value={f.businessId} onChange={set('businessId')} pattern="\d{7}-\d" placeholder="1234567-8" required /></label>
            <label className="field"><span>Taxi transport licence number</span><input id="lic" value={f.licence} onChange={set('licence')} required /></label>
          </>
        ) : (
          <label className="field">
            <span>{tab === 'rider' ? 'Company code (from the taxi company)' : 'Driver invite code (from your dispatcher)'}</span>
            <input id="code" value={f.code} onChange={set('code')} required />
          </label>
        )}
        {msg && <p className="note" role="alert">{msg}</p>}
        <button className="primary wide">Continue</button>
      </form>
    </div>
  )
}
