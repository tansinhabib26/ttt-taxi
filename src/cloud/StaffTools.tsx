import { useEffect, useState, type FormEvent } from 'react'
import type { VehicleClass } from '../domain/types'
import { useTaxi } from '../state/TaxiContext'
import { db } from './supabase'

/** Company admin tools: rider join code, add drivers, see driver invite codes. */
export function StaffTools() {
  const { company, state } = useTaxi()
  const [invites, setInvites] = useState<{ driver_id: string; code: string }[]>([])
  const [f, setF] = useState({ name: '', licence: '', expiry: '', model: '', plate: '', cls: 'standard' as VehicleClass })
  const [msg, setMsg] = useState<string>()

  useEffect(() => {
    void db().from('driver_invites').select('driver_id, code').then(({ data }) => setInvites(data ?? []))
  }, [state.drivers.length])

  const add = async (e: FormEvent) => {
    e.preventDefault()
    const { error } = await db().from('drivers').insert({
      company_id: company!.id, name: f.name, licence: f.licence, licence_expiry: f.expiry,
      vehicle_model: f.model, plate: f.plate.toUpperCase(), cls: f.cls, seats: f.cls === 'van' ? 8 : 4,
    })
    setMsg(error ? error.message : `Added ${f.name}. Share their invite code below.`)
    if (!error) setF({ ...f, name: '', licence: '', plate: '' })
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  return (
    <section className="staff">
      <h2>Company</h2>
      <p>Riders join with company code <span className="plate">{company?.join_code}</span></p>
      <form className="grid-form" onSubmit={add}>
        <label className="field"><span>Driver name</span><input id="dn" value={f.name} onChange={set('name')} required /></label>
        <label className="field"><span>Taxi driver licence</span><input id="dl" value={f.licence} onChange={set('licence')} required /></label>
        <label className="field"><span>Licence valid to</span><input id="de" type="date" value={f.expiry} onChange={set('expiry')} required /></label>
        <label className="field"><span>Vehicle model</span><input id="dm" value={f.model} onChange={set('model')} required /></label>
        <label className="field"><span>Plate</span><input id="dp" value={f.plate} onChange={set('plate')} pattern="[A-Za-z]{1,3}-?\d{1,3}" required /></label>
        <label className="field"><span>Class</span>
          <select id="dc" value={f.cls} onChange={set('cls')}>
            <option value="standard">Standard</option><option value="estate">Estate</option><option value="van">Van</option><option value="electric">Electric</option>
          </select>
        </label>
        <button className="primary">Add driver</button>
      </form>
      {msg && <p className="note" role="status">{msg}</p>}
      {invites.length > 0 && (
        <ul className="invites">
          {invites.map((i) => (
            <li key={i.driver_id}>{state.drivers.find((d) => d.id === i.driver_id)?.name ?? 'Driver'}: <span className="plate">{i.code}</span></li>
          ))}
        </ul>
      )}
    </section>
  )
}
