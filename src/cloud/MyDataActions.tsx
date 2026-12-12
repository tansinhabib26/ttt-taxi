import { useState } from 'react'
import { db } from './supabase'
import { friendlyError, reportError } from '../lib/monitoring'

/** GDPR self-service: download my data, delete my account. */
export function MyDataActions() {
  const [confirm, setConfirm] = useState('')
  const [msg, setMsg] = useState<string>()
  const [busy, setBusy] = useState(false)

  const exportData = async () => {
    setBusy(true)
    const { data, error } = await db().rpc('export_my_data')
    setBusy(false)
    if (error) { reportError(error, { source: 'export' }); return setMsg(friendlyError(error.message)) }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'my-ttt-taxi-data.json' })
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Your data has been downloaded.')
  }

  const deleteAccount = async () => {
    setBusy(true)
    const { error } = await db().rpc('delete_my_account')
    setBusy(false)
    if (error) { reportError(error, { source: 'delete-account' }); return setMsg(friendlyError(error.message)) }
    await db().auth.signOut()
  }

  return (
    <section className="panel">
      <h3>Your data</h3>
      <button className="primary" onClick={exportData} disabled={busy}>Download my data</button>
      <label className="field">
        <span>To delete your account, type DELETE</span>
        <input id="confirm-delete" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
      </label>
      <button className="danger" onClick={deleteAccount} disabled={busy || confirm !== 'DELETE'}>Delete my account</button>
      {msg && <p className="note" role="status">{msg}</p>}
    </section>
  )
}
