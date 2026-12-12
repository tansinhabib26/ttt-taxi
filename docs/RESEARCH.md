# Product research: learning from ride-hailing apps

Before building, I studied how established ride-hailing and taxi apps work from the outside: using their public apps, reading their help pages, and reading public engineering write-ups. I then designed and wrote my own version from scratch. No app code was decompiled, no private APIs were used, and no branding or assets were copied.

## What I looked at

- The rider journey: choosing a destination, seeing a price, waiting for a match, tracking the car, paying and getting a receipt.
- The driver journey: going online, receiving and accepting a request, navigating to pickup, running the trip, seeing earnings.
- What a dispatcher or fleet owner needs to see at a glance.
- Finnish taxi rules from Traficom and the Tax Administration, which change several of those flows.

## Patterns I kept

| Pattern seen in ride-hailing apps | How TTT TAXI does it |
| --- | --- |
| The price is shown before booking, per vehicle type | Every class shows its own fixed total; booking button repeats the price |
| One screen whose state changes through the ride (searching, driver coming, on trip, arrived) | A single trip state machine drives the rider screen, driver screen and dispatch table |
| The nearest suitable driver gets a request with a short countdown | Nearest available driver whose car fits the class gets a 15-second offer; decline or timeout passes it on |
| Driver identity and car plate shown before pickup | Driver name, rating, car, plate, licence number and operator |
| A receipt right after the ride | Receipt with VAT split, payment method, operator business ID and licence |
| Live map with moving cars | Leaflet map with real road routes from OSRM and animated cars |

## Where Finland changed the design

- **Fixed price, always.** Finnish law requires the fare, or its basis, before the journey, and it cannot change during it. Many ride-hailing apps show an estimate that can move; TTT TAXI never does.
- **Licences are visible.** Both the driver's licence and the operator's transport licence appear for the rider and on the receipt, and the dispatch board warns when a licence is about to expire.
- **Taximeters and taxi plates** become mandatory in 2027, so vehicle records already track them.
- **VAT at the reduced rate** (13.5% from 2026) is shown on every quote and receipt.
- **Local payments.** MobilePay sits beside cards and mobile wallets.
- **Three languages.** Finnish, Swedish and English from the first version.

## Where I chose differently on purpose

- **Multi-company from day one.** Instead of one platform owning all drivers, each taxi company is its own tenant with its own drivers, riders and data. This fits Finland, where many small operators hold their own licences.
- **Demo mode.** A portfolio visitor can try all three roles in one browser without signing up.
- **Security in the database.** Trip changes go through Postgres functions that check the caller's role, rather than trusting the browser.
