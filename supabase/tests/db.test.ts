import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { AIRPORT, CENTRAL, createDb } from './harness'

type Db = Awaited<ReturnType<typeof createDb>>
let h: Db
let A: { admin: string; driver: string; driver2: string; rider: string; company: string; driverId: string; driver2Id: string; code: string }
let B: { admin: string; rider: string; company: string }

const fare = { total: 40, vat: 4.76, vatRate: 0.135 }

async function bookTrip(rider: string, company: string, quote = fare) {
  const [t] = await h.as<{ id: string }>(rider,
    `insert into trips (company_id, rider_id, pickup, dropoff, cls, payment, quote, route)
     values ($1, $2, $3, $4, 'standard', 'card', $5, '[]') returning id`,
    [company, rider, CENTRAL, AIRPORT, quote])
  return t.id
}
const status = async (trip: string) =>
  (await h.db.query<{ status: string; driver_id: string | null }>(`select status, driver_id from trips where id = $1`, [trip])).rows[0]

beforeAll(async () => {
  h = await createDb()
  // Company A with two drivers and a rider
  const adminA = await h.newUser('adminA')
  const [{ c: companyA }] = await h.as<{ c: string }>(adminA, `select create_company('Alpha Taksi Oy', '1234567-8', 'TL-1') as c`)
  const [{ join_code }] = await h.as<{ join_code: string }>(adminA, `select join_code from companies`)
  const [d1] = await h.as<{ id: string }>(adminA, `insert into drivers (company_id, name, licence, licence_expiry, vehicle_model, plate, cls, lat, lng)
    values ($1, 'Near Driver', 'TX-1', '2030-01-01', 'Corolla', 'ABC-123', 'standard', 60.172, 24.94) returning id`, [companyA])
  const [d2] = await h.as<{ id: string }>(adminA, `insert into drivers (company_id, name, licence, licence_expiry, vehicle_model, plate, cls, lat, lng)
    values ($1, 'Far Driver', 'TX-2', '2030-01-01', 'Octavia', 'XYZ-9', 'estate', 60.30, 24.96) returning id`, [companyA])
  const invites = await h.as<{ driver_id: string; code: string }>(adminA, `select driver_id, code from driver_invites`)
  const driverA = await h.newUser('driverA'), driverA2 = await h.newUser('driverA2'), riderA = await h.newUser('riderA')
  await h.as(driverA, `select claim_driver($1)`, [invites.find((i) => i.driver_id === d1.id)!.code])
  await h.as(driverA2, `select claim_driver($1)`, [invites.find((i) => i.driver_id === d2.id)!.code])
  await h.as(driverA, `select set_my_status('available')`)
  await h.as(driverA2, `select set_my_status('available')`)
  await h.as(riderA, `select join_as_rider($1)`, [join_code])
  A = { admin: adminA, driver: driverA, driver2: driverA2, rider: riderA, company: companyA, driverId: d1.id, driver2Id: d2.id, code: join_code }

  // Company B: a competitor on the same platform
  const adminB = await h.newUser('adminB')
  const [{ c: companyB }] = await h.as<{ c: string }>(adminB, `select create_company('Beta Cabs Oy', '7654321-0', 'TL-2') as c`)
  const [{ join_code: codeB }] = await h.as<{ join_code: string }>(adminB, `select join_code from companies`)
  const riderB = await h.newUser('riderB')
  await h.as(riderB, `select join_as_rider($1)`, [codeB])
  B = { admin: adminB, rider: riderB, company: companyB }
})

describe('onboarding and roles', () => {
  it('makes the company creator an admin and new joiners riders or drivers', async () => {
    const roles = await h.db.query<{ role: string }>(`select role from profiles where id in ($1, $2, $3) order by role`, [A.admin, A.driver, A.rider])
    expect(roles.rows.map((r) => r.role)).toEqual(['admin', 'driver', 'rider'])
  })
  it('rejects an invalid business ID', async () => {
    const u = await h.newUser('bad')
    await expect(h.as(u, `select create_company('Bad Oy', '123', 'TL-3')`)).rejects.toThrow(/check constraint/)
  })
  it('rejects an invalid plate', async () => {
    await expect(h.as(A.admin, `insert into drivers (company_id, name, licence, licence_expiry, vehicle_model, plate, cls)
      values ($1, 'X Y', 'TX-9', '2030-01-01', 'Car', 'not a plate', 'standard')`, [A.company])).rejects.toThrow(/check constraint/)
  })
  it('does not let a rider promote themselves to admin', async () => {
    const rows = await h.as(A.rider, `update profiles set role = 'admin' where id = $1 returning id`, [A.rider]).catch(() => [])
    expect(rows).toHaveLength(0)
    expect((await h.db.query<{ role: string }>(`select role from profiles where id = $1`, [A.rider])).rows[0].role).toBe('rider')
  })
  it('does not reuse a driver invite code', async () => {
    const u = await h.newUser('late')
    const used = (await h.db.query<{ code: string }>(`select code from driver_invites`)).rows
    expect(used).toHaveLength(0) // both codes were consumed
    await expect(h.as(u, `select claim_driver('NOPE1234')`)).rejects.toThrow(/invite code/)
  })
})

describe('company data separation (row level security)', () => {
  it('shows each company only its own drivers', async () => {
    expect(await h.as(A.admin, `select id from drivers`)).toHaveLength(2)
    expect(await h.as(B.admin, `select id from drivers`)).toHaveLength(0)
    expect(await h.as(B.rider, `select id from drivers`)).toHaveLength(0)
  })
  it('shows each company only its own trips', async () => {
    const trip = await bookTrip(A.rider, A.company)
    expect((await h.as(A.admin, `select id from trips`)).map((r) => r.id)).toContain(trip)
    expect(await h.as(B.admin, `select id from trips where id = $1`, [trip])).toHaveLength(0)
    expect(await h.as(B.rider, `select id from trips where id = $1`, [trip])).toHaveLength(0)
    await h.as(A.rider, `select cancel_trip($1)`, [trip])
  })
  it('does not let a rider book in another company', async () => {
    await expect(bookTrip(B.rider, A.company)).rejects.toThrow(/row-level security/)
  })
  it('does not let a rider book on behalf of someone else', async () => {
    await expect(h.as(A.rider,
      `insert into trips (company_id, rider_id, pickup, dropoff, cls, payment, quote, route)
       values ($1, $2, $3, $4, 'standard', 'card', $5, '[]')`, [A.company, A.admin, CENTRAL, AIRPORT, fare])).rejects.toThrow(/row-level security/)
  })
  it('hides other companies', async () => {
    expect(await h.as(B.admin, `select name from companies`)).toEqual([{ name: 'Beta Cabs Oy' }])
  })
  it('hides driver invite codes from riders and drivers', async () => {
    await h.as(A.admin, `insert into drivers (company_id, name, licence, licence_expiry, vehicle_model, plate, cls)
      values ($1, 'New Hire', 'TX-7', '2030-01-01', 'Prius', 'NEW-1', 'standard')`, [A.company])
    expect(await h.as(A.admin, `select code from driver_invites`)).toHaveLength(1)
    expect(await h.as(A.rider, `select code from driver_invites`)).toHaveLength(0)
    expect(await h.as(A.driver, `select code from driver_invites`)).toHaveLength(0)
  })
  it('lets riders see only their own trips', async () => {
    const riderA2 = await h.newUser('riderA2')
    await h.as(riderA2, `select join_as_rider($1)`, [A.code])
    const trip = await bookTrip(A.rider, A.company)
    expect(await h.as(riderA2, `select id from trips where id = $1`, [trip])).toHaveLength(0)
    await expect(h.as(riderA2, `select cancel_trip($1)`, [trip])).rejects.toThrow(/not allowed/)
    await h.as(A.rider, `select cancel_trip($1)`, [trip])
  })
})

describe('trip lifecycle', () => {
  // Completed rides move drivers to the drop-off; put them back before each test.
  beforeEach(async () => {
    await h.db.query(`update drivers set lat = 60.172, lng = 24.94, status = 'available' where id = $1`, [A.driverId])
    await h.db.query(`update drivers set lat = 60.30, lng = 24.96, status = 'available' where id = $1`, [A.driver2Id])
  })

  it('offers the nearest driver and pays them on completion', async () => {
    const trip = await bookTrip(A.rider, A.company)
    await h.as(A.rider, `select dispatch_trip($1)`, [trip])
    expect(await status(trip)).toEqual({ status: 'offered', driver_id: A.driverId })

    await h.as(A.driver, `select respond_offer($1, true)`, [trip])
    for (const s of ['arrived', 'in_progress', 'completed']) await h.as(A.driver, `select advance_trip($1, $2)`, [trip, s])

    expect((await status(trip)).status).toBe('completed')
    const d = (await h.db.query<{ status: string; trips_today: number; earnings_today: string }>(
      `select status, trips_today, earnings_today from drivers where id = $1`, [A.driverId])).rows[0]
    expect(d).toMatchObject({ status: 'available', trips_today: 1, earnings_today: '40.00' })
  })

  it('passes a declined offer to the next driver', async () => {
    const trip = await bookTrip(A.rider, A.company)
    await h.as(A.rider, `select dispatch_trip($1)`, [trip])
    await h.as(A.driver, `select respond_offer($1, false)`, [trip])
    expect(await status(trip)).toEqual({ status: 'offered', driver_id: A.driver2Id })
    await h.as(A.rider, `select cancel_trip($1)`, [trip])
  })

  it('re-dispatches an offer that timed out', async () => {
    const trip = await bookTrip(A.rider, A.company)
    await h.as(A.rider, `select dispatch_trip($1)`, [trip])
    await h.db.query(`update trips set offer_expires_at = now() - interval '1 second' where id = $1`, [trip])
    await h.as(A.rider, `select dispatch_trip($1)`, [trip])
    expect((await status(trip)).driver_id).toBe(A.driver2Id)
    await h.as(A.rider, `select cancel_trip($1)`, [trip])
  })

  it('does not let a rider or another driver move the trip', async () => {
    const trip = await bookTrip(A.rider, A.company)
    await h.as(A.rider, `select dispatch_trip($1)`, [trip])
    await expect(h.as(A.rider, `select respond_offer($1, true)`, [trip])).rejects.toThrow(/no such offer/)
    await expect(h.as(A.driver2, `select respond_offer($1, true)`, [trip])).rejects.toThrow(/no such offer/)
    await h.as(A.driver, `select respond_offer($1, true)`, [trip])
    await expect(h.as(A.rider, `select advance_trip($1, 'completed')`, [trip])).rejects.toThrow(/not your trip/)
    await expect(h.as(A.driver, `select advance_trip($1, 'completed')`, [trip])).rejects.toThrow(/invalid move/)
    await h.as(A.rider, `select cancel_trip($1)`, [trip])
    expect((await status(trip)).status).toBe('cancelled')
  })

  it('does not allow direct edits to trips, only the functions', async () => {
    const trip = await bookTrip(A.rider, A.company)
    const rows = await h.as(A.rider, `update trips set status = 'completed' where id = $1 returning id`, [trip])
    expect(rows).toHaveLength(0)
    await h.as(A.rider, `select cancel_trip($1)`, [trip])
  })

  it('rejects a price below the minimum fare', async () => {
    await expect(bookTrip(A.rider, A.company, { ...fare, total: 1 })).rejects.toThrow(/below the allowed minimum/)
  })

  it('cannot cancel a ride that is under way', async () => {
    const trip = await bookTrip(A.rider, A.company)
    await h.as(A.rider, `select dispatch_trip($1)`, [trip])
    await h.as(A.driver, `select respond_offer($1, true)`, [trip])
    await h.as(A.driver, `select advance_trip($1, 'arrived')`, [trip])
    await h.as(A.driver, `select advance_trip($1, 'in_progress')`, [trip])
    await expect(h.as(A.rider, `select cancel_trip($1)`, [trip])).rejects.toThrow(/cannot cancel/)
    await h.as(A.driver, `select advance_trip($1, 'completed')`, [trip])
  })
})

describe('GDPR', () => {
  it('exports a rider’s own data and nobody else’s', async () => {
    const [{ data }] = await h.as<{ data: { profile: { id: string }; trips: { rider_id: string }[] } }>(A.rider, `select export_my_data() as data`)
    expect(data.profile.id).toBe(A.rider)
    expect(data.trips.length).toBeGreaterThan(0)
    expect(data.trips.every((t) => t.rider_id === A.rider)).toBe(true)
  })
  it('refuses to delete an account with a ride in progress', async () => {
    const trip = await bookTrip(A.rider, A.company)
    await expect(h.as(A.rider, `select delete_my_account()`)).rejects.toThrow(/active ride/)
    await h.as(A.rider, `select cancel_trip($1)`, [trip])
  })
  it('deletes the account but keeps trips, anonymised, for bookkeeping', async () => {
    const before = (await h.db.query(`select count(*)::int as n from trips where rider_id = $1`, [A.rider])).rows[0] as { n: number }
    await h.as(A.rider, `select delete_my_account()`)
    expect((await h.db.query(`select 1 from profiles where id = $1`, [A.rider])).rows).toHaveLength(0)
    expect((await h.db.query(`select 1 from auth.users where id = $1`, [A.rider])).rows).toHaveLength(0)
    const after = (await h.db.query(`select count(*)::int as n from trips where rider_id is null and company_id = $1`, [A.company])).rows[0] as { n: number }
    expect(after.n).toBeGreaterThanOrEqual(before.n)
  })
})
