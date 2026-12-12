# Rebuild TTT TAXI yourself

This tutorial rebuilds the whole app from an empty folder, in 15 stages. Each stage says **why** before **how**, shows only the important code, and ends with a **checkpoint** (something to see working) and an **exercise** (a small change to try alone).

Keep the finished project open next to you. When a stage says "see `src/domain/pricing.ts`", read that file; the snippets here are the core ideas, not every line.

You should know basic HTML, CSS and JavaScript. You do not need to know React, TypeScript or Supabase yet: each is introduced when it is needed.

**Time:** about 2 to 3 weekends, going slowly. Do not rush stages 6, 7 and 11; they are what interviewers ask about.

| Stage | You build | You learn |
| --- | --- | --- |
| 1 | An empty Vite + React + TypeScript app | Tooling, npm scripts |
| 2 | The folder plan | Separating logic from screens |
| 3 | The data types | TypeScript types |
| 4 | Fares and VAT, with tests | Pure functions, unit testing |
| 5 | Distances and routes | Geometry, calling an API, fallbacks |
| 6 | The trip state machine | Reducers, state machines |
| 7 | The demo marketplace | React context, hooks, timers |
| 8 | The map | Third-party React components |
| 9 | The three screens | Components, forms, conditional rendering |
| 10 | Three languages | Context, `Intl` formatting |
| 11 | The Supabase database | SQL, row level security, database functions |
| 12 | Sign-in and live updates | Auth, realtime subscriptions |
| 13 | The test harness | Database tests, browser tests |
| 14 | Production hardening | Errors, security, privacy |
| 15 | Deploy and CI | GitHub Actions, Vercel |

---

## Stage 1. An empty app

**Why.** Vite gives you a development server that reloads instantly and a build that makes small production files. TypeScript is JavaScript with types: it catches mistakes (like passing a price where a distance is expected) before you run the code.

**Do.**

```bash
npm create vite@latest ttt-taxi -- --template react-ts
cd ttt-taxi
npm install
npm run dev
```

Open the printed address. Then look at what you got:

- `index.html`: the single page; React draws everything inside `<div id="root">`.
- `src/main.tsx`: starts React.
- `src/App.tsx`: your first component.
- `package.json`: the `scripts` section defines `npm run dev`, `npm run build` and so on.

**Checkpoint.** Change the text in `App.tsx`, save, and see the browser update without reloading.

**Exercise.** Delete the demo content in `App.tsx` and render just `<h1>TTT TAXI</h1>`.

---

## Stage 2. Plan the folders

**Why.** The most important design decision in this project is to keep **business rules** (prices, dispatch, trip states) separate from **screens**. Rules in plain TypeScript files are easy to test and reuse; screens just display them. Interviewers love hearing this.

**Do.** Create these folders inside `src/`:

```
domain/   rules: types, pricing, dispatch, geometry, routing   (no React here)
data/     sample places and drivers
state/    the trip state machine and the demo simulation
views/    the Ride, Drive and Dispatch screens
components/ small reusable pieces: map, driver card, progress bar
i18n/     translations
cloud/    everything that talks to Supabase
lib/      helpers such as error reporting
```

**Checkpoint.** You can explain in one sentence what goes in `domain/` and why it has no React in it.

**Exercise.** Write down, before reading on, which folder you think the "15-second accept timer" belongs in. (Answer: the timer's *rule* is in `state/`, the *countdown display* is in `views/`.)

---

## Stage 3. Describe the data

**Why.** Before writing logic, decide what a driver, a trip and a price *are*. TypeScript types make this explicit, and the editor then autocompletes and checks everything.

**Do.** Create `src/domain/types.ts`. The key ideas:

```ts
export type LatLng = [lat: number, lng: number]
export type VehicleClass = 'standard' | 'estate' | 'van' | 'electric'

export type TripStatus =
  | 'requested' | 'offered' | 'accepted' | 'arrived'
  | 'in_progress' | 'completed' | 'cancelled'

export type Quote = {
  distanceKm: number; durationMin: number
  startFee: number; distanceFee: number; timeFee: number
  total: number; vat: number; vatRate: number
}
```

`'standard' | 'estate' | ...` is a **union type**: the value must be one of those words, so a typo like `'standrd'` is an error.

Read the full file for `Driver` (with `licence`, `operator.businessId`, `vehicle.taximeter`) and `Trip`. Notice that Finnish rules show up in the types: licence numbers and taximeters are part of the data, not an afterthought.

**Checkpoint.** In `App.tsx`, write `const c: VehicleClass = 'bus'` and see the red underline. Then delete it.

**Exercise.** Add a `wheelchair` vehicle class to the union and see which files TypeScript now complains about. (Undo afterwards, or carry it through as a stretch goal.)

---

## Stage 4. Fares and VAT, with your first tests

**Why.** Finnish law says the rider must know the fare before the trip and it cannot change during it. So the app calculates one **fixed total** up front. VAT on passenger transport is 13.5% (since 1 January 2026) and is **included** in the price, not added on top.

A **pure function** takes inputs and returns an output without touching anything else. Pure functions are trivial to test.

**Do.** Create `src/domain/pricing.ts`:

```ts
export const TARIFF = { startFee: 6.9, perKm: 1.6, perMin: 0.8, minimum: 9.9 }
export const VAT_RATE = 0.135

export function quoteFare(distanceKm: number, durationMin: number, cls: VehicleClass): Quote {
  const m = CLASS_MULTIPLIER[cls]
  const raw = (TARIFF.startFee + distanceKm * TARIFF.perKm + durationMin * TARIFF.perMin) * m
  const total = Math.max(TARIFF.minimum, Math.round(raw * 10) / 10)
  const vat = total - total / (1 + VAT_RATE)   // VAT already inside the total
  return { ...breakdown, total, vat: round2(vat), vatRate: VAT_RATE }
}
```

The VAT line is the one people get wrong. If the total is €113.50 with VAT included, the price without VAT is 113.50 / 1.135 = €100.00, so VAT is €13.50. It is *not* 13.5% of €113.50.

Now install the test runner and write tests next to the file:

```bash
npm i -D vitest
```

```ts
// src/domain/pricing.test.ts
import { expect, it } from 'vitest'
import { quoteFare } from './pricing'

it('adds start, distance and time fees', () => {
  expect(quoteFare(10, 20, 'standard').total).toBe(38.9)   // 6.90 + 16 + 16
})
it('applies the minimum fare', () => {
  expect(quoteFare(0.2, 1, 'standard').total).toBe(9.9)
})
```

Add `"test": "vitest run"` to `package.json` scripts and run `npm test`.

**Checkpoint.** Tests pass. Break the VAT formula on purpose (use `total * VAT_RATE`) and watch a test fail. Fix it.

**Exercise.** Add a night surcharge: +20% between 22:00 and 06:00. Pass the hour in as a parameter (keeps the function pure) and write two tests for it.

---

## Stage 5. Distances and routes

**Why.** To price a ride you need its distance and time. A road route comes from **OSRM**, a free routing service built on OpenStreetMap. Services go down, so there is a **fallback**: a straight-line estimate. A product that keeps working when a dependency fails is a sign of maturity.

**Do.** `src/domain/geo.ts` has `haversineKm(a, b)`, the standard formula for distance on a sphere, and `pointAlong(path, t)`, which finds the point a fraction `t` of the way along a route (used to move cars).

`src/domain/routing.ts` calls OSRM:

```ts
export async function getRoute(a: LatLng, b: LatLng, signal?: AbortSignal): Promise<Route> {
  try {
    const res = await fetch(`${OSRM}/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`, { signal })
    if (!res.ok) throw new Error(String(res.status))
    const r = (await res.json()).routes[0]
    return { path: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]), distanceKm: r.distance / 1000, durationMin: r.duration / 60, source: 'osrm' }
  } catch (e) {
    if (signal?.aborted) throw e
    return estimateRoute(a, b)       // straight line x 1.3, at 30 km/h
  }
}
```

Two details worth explaining in an interview:
- OSRM uses **longitude, latitude** order; Leaflet uses **latitude, longitude**. The `map` swaps them.
- The `AbortSignal` cancels an old request when the rider changes destination quickly, so a slow old answer never overwrites a newer one.

**Checkpoint.** `src/domain/routing.test.ts` replaces `fetch` with a fake (`vi.stubGlobal`) to test both the success and the fallback path without the internet. Run it.

**Exercise.** Write a test that `pointAlong(path, 0.25)` on a straight east-west line returns a point a quarter of the way along.

---

## Stage 6. The trip state machine

**Why.** A trip moves through fixed states: requested, offered, accepted, arrived, in progress, completed (or cancelled). If every screen changed trips in its own way, the rider and driver would soon disagree. Instead, **one reducer** owns all changes.

A **reducer** is a pure function: `(state, action) => newState`. It never edits the old state; it returns a new one. React's `useReducer` hook runs it for you.

**Do.** Read `src/state/reducer.ts`. The shape:

```ts
export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'offer':
      return mapTrip(s, a.tripId, (t) => ({ ...t, status: 'offered', driverId: a.driverId, offerExpiresAt: a.expiresAt }))
    case 'decline':
      return mapTrip(s, a.tripId, (t) => ({ ...t, status: 'requested', driverId: undefined, declinedBy: [...t.declinedBy, a.driverId] }))
    case 'complete': // mark completed AND pay the driver AND free them up
    ...
  }
}
```

Note the guards, such as `accept` doing nothing unless the trip is `offered`. They make impossible moves impossible.

Dispatch lives in `src/domain/dispatch.ts`: filter drivers who are available, whose car can serve the class, and who have not declined; sort by distance; take the first.

**Checkpoint.** `src/state/reducer.test.ts` walks a trip from request to completion and checks the driver got paid. Run it, then read it line by line.

**Exercise.** Add a `noShow` action: from `arrived`, the driver can mark the rider as not showing up, which cancels the trip and frees the driver. Write the test first, then the code. (This habit is called test-driven development.)

---

## Stage 7. The demo marketplace (React context and hooks)

**Why.** Portfolio visitors should be able to try all three roles without signing up. So in demo mode the whole marketplace runs in the browser: other drivers are simulated, and you are driver Mikko.

New React ideas in this stage:
- **Context** shares one value (the trips and the actions) with every screen, without passing it through every component.
- **`useEffect`** runs code after rendering, for things like timers.
- **`useRef`** holds a value that survives re-renders without causing one.

**Do.** `src/state/TaxiContext.ts` defines the *interface* every screen uses: `state`, `requestTrip`, `accept`, `decline`, `arrive`, `start`, `complete`, `cancel`. Screens never know whether they are talking to the demo or the real database. That is why stage 12 needs no screen changes.

`src/state/DemoProvider.tsx` implements it:

```tsx
const [state, dispatch] = useReducer(reducer, undefined, () => ({ drivers: SEED_DRIVERS, trips: seedTrips() }))

// A clock: move cars 5 times a second
useEffect(() => {
  const id = setInterval(() => dispatch({ type: 'tick', dt: 0.2 }), 200)
  return () => clearInterval(id)    // cleanup when the component goes away
}, [])

// The dispatcher: react whenever trips change
useEffect(() => {
  for (const t of state.trips) {
    if (t.status === 'requested') {
      const d = pickDriver(t, state.drivers)
      if (d) dispatch({ type: 'offer', tripId: t.id, driverId: d.id, expiresAt: Date.now() + 15_000 })
    }
    // ...simulated drivers accept, arrive, start and finish on their own
  }
}, [state])
```

The `return () => clearInterval(id)` is the **cleanup function**. Forgetting it is the most common React bug: timers keep running after the screen closes.

**Checkpoint.** Wrap `<App />` in `<DemoProvider>` in `main.tsx`. In `App`, call `useTaxi()` and print `state.trips.length`.

**Exercise.** Make the simulated drivers take a random 1 to 3 seconds to accept instead of exactly 1.5.

---

## Stage 8. The map

**Why.** A taxi app without a map is not convincing. Leaflet is a free, light map library; `react-leaflet` wraps it as React components. Tiles (the map pictures) come from OpenStreetMap, which requires the attribution line.

**Do.**

```bash
npm i leaflet react-leaflet && npm i -D @types/leaflet
```

```tsx
<MapContainer center={[60.1699, 24.9384]} zoom={12} style={{ height: '100%' }}>
  <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
  <Polyline positions={route} pathOptions={{ color: '#111110', weight: 6 }} />
  <Marker position={driver.pos} icon={carIcon} />
</MapContainer>
```

Read `src/components/MapView.tsx` for the car icons (an SVG inside `L.divIcon`) and the `Fit` helper that zooms to show the whole route.

A real bug the browser tests caught here: if the map is still animating a zoom when you switch screens, Leaflet crashes. The fix is `animate: false` on `fitBounds`. Good story for an interview.

**Checkpoint.** A map of Helsinki with a car icon.

**Exercise.** Show the pickup pin with a tooltip that says "Pickup: Kamppi".

---

## Stage 9. The three screens

**Why.** Each role needs different information at a glance. This is where you practise components, forms and **conditional rendering** (showing different things depending on state).

**Do.** Build them in this order, reading each file as you go:

1. **`views/RiderView.tsx`.** If the rider has an active trip, show `TripScreen`; otherwise `BookingScreen`. The booking form uses **controlled inputs**: the `<select>` value comes from state and `onChange` updates it. When pickup or destination changes, an effect fetches the route, and `useMemo` computes quotes for all four classes.
2. **`views/DriverView.tsx`.** Three states: a waiting message, an offer card with a 15-second countdown, or the current job with the next button (*I have arrived*, *Start trip*, *Complete trip*).
3. **`views/DispatchView.tsx`.** Numbers at the top, the live map, then two tables. The licence-expiry warning uses `expiresSoon()` from `domain/`.

`App.tsx` switches screens from the address bar (`#ride`, `#drive`, `#dispatch`), so links and the back button work.

**Checkpoint.** You can book a ride, accept it as Mikko, drive it, and see the receipt and the dispatch row.

**Exercise.** On the receipt, add the trip's start and end time, formatted for Finland (`new Intl.DateTimeFormat('fi-FI', { timeStyle: 'short' })`).

---

## Stage 10. Three languages

**Why.** Finland has two official languages, Finnish and Swedish, and many residents and visitors use English. Shipping all three is a strong local signal.

**Do.** `src/i18n/strings.ts` holds one object per language. TypeScript forces the Finnish and Swedish objects to have every English key:

```ts
const fi: Record<Key, string> = { ... }   // a missing key is a compile error
```

`src/i18n/I18n.tsx` is another context that gives every screen `t('key')`, plus `eur()` and `num()`, which use the browser's `Intl` formatters. `Intl` knows that Finns write `7,90 €` and English readers expect `€7.90`, so you never format money by hand.

**Checkpoint.** Clicking FI, SV and EN changes every label, and the choice survives a reload (saved in `localStorage`).

**Exercise.** `src/i18n/strings.test.ts` checks every language has the same keys and `{placeholders}`. Break a Swedish placeholder on purpose and watch it fail.

---

## Stage 11. The Supabase database

**Why.** The demo lives in one browser. A real service needs a shared database, accounts, and **multi-tenancy**: many taxi companies on one platform, none able to see another's data.

Supabase gives you Postgres (a serious SQL database), sign-in, and live updates. The browser talks to the database directly, so **the database itself must enforce security**. Two tools do that:

- **Row level security (RLS):** rules on each table that say which rows a user may see or change.
- **Security definer functions:** for actions like "accept this offer", the browser calls a function that checks the caller's role and the trip's state, then makes the change. The browser can never just `update trips set status = 'completed'`.

**Do.** Read `supabase/migrations/0001_init.sql` top to bottom. The important parts:

```sql
-- Who am I? Used by every rule.
create function my_company() returns uuid ... select company_id from profiles where id = auth.uid()

-- Each company sees only its own drivers
create policy "company members read drivers" on drivers
  for select using (company_id = my_company());

-- Only the offered driver can accept, and only while it is still offered
create function respond_offer(p_trip uuid, p_accept boolean) ... security definer as $$
  if t.driver_id is distinct from my_driver() or t.status <> 'offered' then
    raise exception 'no such offer';
  end if;
```

Other things to notice: `check` constraints validate business IDs (`1234567-8`) and plates (`ABC-123`); a trigger rejects prices below a server-side floor, because the browser could send any number; and driver invite codes live in their own table so riders never see them.

Then run it: create a Supabase project, open **SQL Editor**, paste the file, and **Run** (see GUIDE.md part 5).

**Checkpoint.** In Supabase's **Table Editor** you see `companies`, `profiles`, `drivers`, `trips` and `driver_invites`, each with RLS enabled.

**Exercise.** Write a policy so dispatchers (not only admins) can see the company join code. Then think about whether that is a good idea. (Discussing trade-offs is half of security.)

---

## Stage 12. Sign-in and live updates

**Why.** Users need accounts with roles, and every screen should update instantly when something changes, without refreshing.

**Do.**

1. **Client:** `src/cloud/supabase.ts` creates one client from the URL and publishable key in `.env.local`. The publishable key is safe in a browser *because* of RLS.
2. **Sign-in and onboarding:** `src/cloud/CloudGate.tsx` shows sign-in, then asks the new user to start a company, join as a rider with a company code, or join as a driver with an invite code. Each choice calls a database function.
3. **The cloud provider:** `src/cloud/CloudProvider.tsx` implements the same `TaxiApi` as the demo. Actions become database function calls:
   ```ts
   accept: (id) => db().rpc('respond_offer', { p_trip: id, p_accept: true })
   ```
4. **Live updates:** subscribe once, and Supabase pushes every change the user is allowed to see:
   ```ts
   sb.channel(`company-${company.id}`)
     .on('postgres_changes', { event: '*', schema: 'public', table: 'trips', filter: `company_id=eq.${company.id}` },
         (p) => dispatch({ type: 'upsertTrip', trip: toTrip(p.new) }))
     .subscribe()
   ```
   The same reducer from stage 6 applies the change. Reusing it is why the screens did not change at all.
5. **Roles decide screens:** in `App.tsx` a rider sees only Ride, a driver only Drive, staff see Dispatch.

`main.tsx` picks the demo or the cloud provider depending on whether the Supabase variables are set, and loads the cloud code only when needed, so the demo stays small.

**Checkpoint.** Three browser windows (admin, driver, rider) and a ride that appears live in all three.

**Exercise.** Show a small "Live" dot in the header that turns grey if the realtime connection drops (hint: `.subscribe((status) => ...)`).

---

## Stage 13. The test harness

**Why.** Tests let you change code without fear, and they prove claims. Saying "companies cannot see each other's data" is a claim; a test that signs in as company B and gets zero rows is proof.

There are three layers, from fast and narrow to slow and broad:

| Layer | Speed | Catches |
| --- | --- | --- |
| Unit (Vitest) | milliseconds | Wrong maths and rules |
| Database (Vitest + PGlite) | seconds | Security holes and broken SQL |
| Browser (Playwright) | tens of seconds | Broken screens and flows, accessibility problems |

**Database tests.** PGlite is real Postgres compiled to run inside Node, so tests need no server. `supabase/tests/harness.ts` adds the few Supabase pieces the migration needs (`auth.users`, `auth.uid()`, the `authenticated` role), runs the migration, and provides `as(user, sql)`, which runs a query *as that user* so RLS applies:

```ts
it('shows each company only its own drivers', async () => {
  expect(await h.as(A.admin, `select id from drivers`)).toHaveLength(2)
  expect(await h.as(B.admin, `select id from drivers`)).toHaveLength(0)
})
```

**Browser tests.** Playwright drives a real Chrome. `e2e/ride.spec.ts` books, accepts, drives and completes a ride, then checks the receipt and the dispatch table. Two good habits in `e2e/fixtures.ts`: tests **block third-party servers** (maps, routing) so they never fail because someone else is down, and they **fail on any page error**. `e2e/app.spec.ts` also runs **axe**, an automatic accessibility checker.

Find elements the way a user does, by role and visible text (`getByRole('button', { name: 'Accept' })`), not by CSS classes. Tests then also check accessibility for free; that is how the Drive tab's changing screen-reader name was found.

```bash
npm test                 # unit + database
npx playwright install chromium
npm run test:e2e         # browser
npx playwright test --ui # watch it run
```

**Checkpoint.** All three layers green.

**Exercise.** Add a database test proving a driver from company A cannot accept a trip from company B. Then add a browser test that switches to Swedish and books a ride.

---

## Stage 14. Production hardening

**Why.** "Works on my machine" is not production. Production means it fails gracefully, protects people's data, and tells you when something breaks.

**Do.** Read each piece and be able to explain it:

- **`components/ErrorBoundary.tsx`:** catches a crash in any screen and shows a reload button instead of a blank page.
- **`lib/monitoring.ts`:** `reportError()` logs, and sends to Sentry if a DSN is configured; `friendlyError()` turns `violates row-level security` into "You do not have permission to do that."
- **`config.ts`:** reads and validates settings at start-up, and refuses to build if someone pastes a *secret* key into the website.
- **Loading and empty states:** "No trips yet" is better than an empty table.
- **GDPR:** `views/PrivacyView.tsx` (the notice), and the `export_my_data` and `delete_my_account` database functions. Deleting an account removes the person but keeps their trips anonymised, because Finnish bookkeeping law requires sales records.
- **`vercel.json`:** security headers. The Content Security Policy lists exactly which servers the page may talk to, which blocks most injected-script attacks.
- **Lazy loading:** `lazy(() => import('./cloud/CloudGate'))` means demo visitors never download the Supabase or Sentry code.

**Checkpoint.** In a browser console, run `throw new Error('test')` inside a component (or temporarily add one) and see the friendly error screen.

**Exercise.** Add a friendly message for the "invite code already used" error, with a unit test in `lib/monitoring.test.ts`.

---

## Stage 15. Deploy and CI

**Why.** Continuous integration (CI) runs every check on every push, so mistakes are caught in minutes and never reach users. Continuous deployment then ships only code that passed.

**Do.**

- **`.github/workflows/ci.yml`:** two jobs. One runs lint, type check, unit and database tests, build, and a security audit. The other installs Chrome and runs the browser tests, uploading a report if they fail.
- **Vercel:** connected to GitHub, it deploys `main` and gives every pull request a preview link.
- **`.github/workflows/deploy.yml`:** the GitHub Pages alternative, which runs only after CI passes.
- **`.github/dependabot.yml`:** weekly update pull requests, each checked by CI.
- **Branch protection:** `main` only accepts pull requests with green checks.

Follow GUIDE.md parts 2 and 3 to set these up.

**Checkpoint.** A pull request that shows green checks and a Vercel preview link.

**Exercise.** Break a test on a branch, open a pull request, and watch GitHub block the merge. Then fix it.

---

## Explaining it in an interview

Practise answering these out loud in two minutes each.

1. **"Walk me through what happens when a rider books."** Quote from route and tariff, insert trip, `dispatch_trip` picks the nearest suitable available driver and sets a 15-second offer, realtime pushes it to the driver, accept moves it to `accepted`, and so on to `completed`, when the driver is paid.
2. **"How do you stop one taxi company seeing another's data?"** Every table has RLS using `my_company()`; state changes go only through functions that check the caller; and tests prove it by signing in as another company.
3. **"Why a reducer?"** One place for every state change; pure, so easy to test; reused by both the demo and the cloud version.
4. **"What would break first with 10,000 users?"** The public routing server, then dispatch running in the rider's browser loop; move dispatch to a scheduled server job or edge function, add load tests.
5. **"What is specific to Finland?"** Fixed price before the ride, VAT included at 13.5%, driver and transport licences shown, taximeter and taxi plate rules from 2027, Finnish, Swedish and English, MobilePay.
6. **"What are you most proud of?"** Pick one, such as the database tests that prove tenant isolation, and explain a bug the tests caught.

### Words to know

| Term | Meaning in this project |
| --- | --- |
| Component | A function that returns part of the screen, such as `DriverCard` |
| Hook | A React function starting with `use`, such as `useState` or `useEffect` |
| Context | A way to share data with many components, such as `useTaxi()` |
| Reducer | `(state, action) => newState`, the trip state machine |
| Pure function | Same input, same output, no side effects, such as `quoteFare` |
| Tenant | One taxi company on the shared platform |
| RLS | Row level security: per-row access rules in Postgres |
| Security definer | A database function that runs with extra rights after checking the caller |
| Realtime | Supabase pushing database changes to open screens |
| CI | Automatic checks on every push |
| E2E test | A test that uses the app through a real browser |
