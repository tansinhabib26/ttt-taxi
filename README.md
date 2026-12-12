# TTT TAXI

[![CI](https://github.com/tansinhabib26/ttt-taxi/actions/workflows/ci.yml/badge.svg)](https://github.com/tansinhabib26/ttt-taxi/actions/workflows/ci.yml)

An Uber-style taxi platform built for the Finnish market: riders book with a fixed price, drivers accept and complete rides, and dispatchers watch the fleet live. It runs as a self-contained demo, or as a multi-company SaaS backed by Supabase.

**Live demo:** [tansinhabib26.github.io/ttt-taxi](https://tansinhabib26.github.io/ttt-taxi/) (demo mode: everything runs in your browser, payments are simulated)

<!-- Screenshots: save them in docs/screenshots/ and uncomment these lines.
![Booking a ride](docs/screenshots/ride.png)
![Driver accepting a request](docs/screenshots/drive.png)
![Dispatch board](docs/screenshots/dispatch.png)
-->

## What it does

| Rider | Driver | Dispatch |
| --- | --- | --- |
| Pick pickup and destination on a real map | Go online and offline | Live map of every car and active trip |
| Choose Standard, Estate, Van or Electric | Ride requests with a 15-second accept timer | Trips table with status and payment |
| Fixed price with fee and VAT breakdown before booking | Drive to pickup, start and complete the trip | Driver and vehicle register |
| Pay by card, MobilePay, Apple Pay or Google Pay (demo) | Today's earnings and payout | Warnings for expiring licences and missing taximeters |
| Live driver tracking with licence and plate shown | | Payouts after VAT and commission |
| Receipt with VAT, operator business ID and licence | | Add drivers and share invite codes (SaaS mode) |

The whole interface is available in **Finnish, Swedish and English**.

## Android and iPhone apps

The same app is packaged for Android and iOS with Capacitor (native GPS, icon and splash screen). GitHub Actions builds an installable Android APK and a Google Play bundle on every push, and checks that the iOS project compiles. See [docs/MOBILE.md](docs/MOBILE.md) for how to try it and an honest Google Play and App Store checklist.

## Built for Finland

These rules were checked against official sources in December 2026.

- **Price before the ride.** The Act on Transport Services requires the fare, or the basis for it, to be given before the trip, and it may not change during the trip. The app always shows a fixed total before booking. ([Traficom](https://traficom.fi/en/commercial-transport/changes-taxi-transport-regulation))
- **VAT.** Passenger transport uses the reduced VAT rate, 13.5% since 1 January 2026. Every quote and receipt shows the VAT included. ([Vero.fi](https://www.vero.fi/en/businesses-and-corporations/about-corporate-taxes/vat/rates-of-vat/))
- **Licences.** Each driver has a taxi driver's licence and each company a taxi transport licence from Traficom. The rider sees the driver's licence, operator and plate before pickup, and the receipt names the operator's business ID (Y-tunnus).
- **Coming rules.** Taximeters become mandatory on 1 February 2027 and taxi plates on 1 July 2027, so vehicle records already track taximeters.
- **Payments.** MobilePay sits next to cards, Apple Pay and Google Pay. Payments are simulated; no money moves.

## How it works

```
src/
  domain/      pure logic: pricing, dispatch rules, geometry, routing (unit tested)
  data/        Helsinki places and sample fleet
  state/       trip state machine (reducer) and the demo marketplace simulation
  cloud/       Supabase client, sign-in, company onboarding, realtime sync
  views/       Rider, Driver and Dispatch screens
  components/  map, driver card, progress bar
  i18n/        Finnish, Swedish and English strings
  lib/         error reporting
supabase/
  migrations/  database schema, row level security, trip and GDPR functions
  tests/       database tests that run the migrations in PGlite
e2e/           Playwright browser tests
```

**Trip lifecycle.** `requested → offered → accepted → arrived → in_progress → completed`, or `cancelled`. One reducer drives every screen, so the rider, driver and dispatcher always agree on the state.

**Dispatch.** The nearest available driver whose car fits the requested class gets a timed offer. If they decline or the timer runs out, the next nearest driver gets it.

**Two modes, one UI.**

- *Demo mode* (no setup): the marketplace runs in the browser. Other drivers are simulated; you drive as the sample driver in the Drive tab.
- *SaaS mode* (set two Supabase variables): each taxi company signs up as its own tenant. Admins add drivers and share invite codes, riders join with a company code, and every screen updates in real time. Row level security keeps companies' data apart, and every state change goes through a database function that checks the caller's role.

## Tech stack

React 19, TypeScript, Vite, Leaflet with OpenStreetMap, OSRM routing, Supabase (Postgres, Auth, Realtime), Vitest, PGlite, Playwright, axe-core, Sentry (optional), Capacitor (Android and iOS), GitHub Actions, Vercel.

## Testing

86 automated tests in three layers, all run by GitHub Actions on every push and pull request.

| Layer | Tool | What it proves | Command |
| --- | --- | --- | --- |
| Unit (42) | Vitest | Fare and VAT maths, dispatch rules, geometry, routing fallback, trip state machine, translations complete in all three languages | `npm run test:unit` |
| Database (22) | Vitest + PGlite | The real migrations run in an in-memory Postgres. Tests sign in as different users to prove companies cannot see each other's data, riders cannot move trips or promote themselves, forged prices are rejected, and GDPR export and delete work | `npm run test:db` |
| End-to-end (22) | Playwright + axe-core | A full ride across Ride, Drive and Dispatch, declines, cancellations, languages, and WCAG 2 AA checks, on desktop and mobile Chrome | `npm run test:e2e` |

`npm run test:all` runs lint, type checks and every layer. The browser tests block map tiles and routing so they never depend on third-party servers. Writing them caught three real bugs: a map crash when switching screens mid-zoom, the Drive tab's name changing under screen readers, and English prices formatted the Finnish way.

## Production readiness

- **Security:** row level security on every table, all state changes through role-checked database functions, server-side price floor, strict Content Security Policy and security headers (`vercel.json`), a build-time guard that refuses secret keys in the website.
- **Reliability:** error boundary, plain-language error messages, loading and empty states, offline routing fallback, optional Sentry monitoring without personal data.
- **Privacy (GDPR):** privacy notice, download-my-data and delete-my-account, trips kept anonymised for bookkeeping, EU data region.
- **Performance:** the Supabase client, Sentry and admin tools load only when needed; hashed assets cached for a year.
- **Delivery:** CI on every push, preview deploys for pull requests, deploys only after CI passes, weekly dependency updates with Dependabot.

What still has to happen outside the code before a real launch is listed in [docs/GUIDE.md](docs/GUIDE.md#8-production-readiness-checklist).

## Run it locally

```bash
npm install
npm run dev      # open http://localhost:5173
npm test         # unit and database tests
npm run test:e2e # browser tests (first time: npx playwright install chromium)
npm run build    # production build in dist/
```

Step-by-step setup, GitHub, deployment and SaaS mode are in **[docs/GUIDE.md](docs/GUIDE.md)**. A tutorial that rebuilds the app from an empty folder is in **[docs/REBUILD.md](docs/REBUILD.md)**. How the product was designed from studying existing ride-hailing apps is in **[docs/RESEARCH.md](docs/RESEARCH.md)**.

## Roadmap

- Real payments with Stripe (cards, Apple Pay, Google Pay) and MobilePay
- Native rider and driver apps with React Native
- Address search with geocoding instead of a fixed list of places
- Scheduled rides, ride ratings and in-app chat
- Reporting to Traficom and GDPR data export and deletion

## Notes

Drivers, plates, licence numbers and business IDs in the demo are made up. Map data © OpenStreetMap contributors. The public OSRM demo server is fine for a portfolio demo; production should self-host routing or use a paid API.

## License

MIT
