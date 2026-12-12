import { useTaxi } from '../state/TaxiContext'
import { db } from './supabase'

export function AccountMenu() {
  const { company, role } = useTaxi()
  return (
    <div className="account">
      <span className="small">{company?.name} · {role}</span>
      <button className="ghost small-btn" onClick={() => void db().auth.signOut()}>Sign out</button>
    </div>
  )
}
