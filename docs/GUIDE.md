# Setup guide

This guide takes you from the zip file to a live website, a public GitHub repository, and a portfolio and LinkedIn post. Follow the parts in order. Parts 1 to 4 are free and take about an hour. Part 5 (SaaS mode) is optional. Part 8 lists what a real launch in Finland still needs outside the code.

Want to understand every line well enough to rebuild it yourself? Work through [REBUILD.md](REBUILD.md).

1. [Run it on your computer](#1-run-it-on-your-computer)
2. [Put it on GitHub](#2-put-it-on-github)
3. [Publish a live demo](#3-publish-a-live-demo)
4. [Take screenshots for the README](#4-take-screenshots-for-the-readme)
5. [Turn on SaaS mode with Supabase (optional)](#5-turn-on-saas-mode-with-supabase-optional)
6. [Show it on LinkedIn](#6-show-it-on-linkedin)
7. [Add it to your portfolio website](#7-add-it-to-your-portfolio-website)
8. [Production readiness checklist](#8-production-readiness-checklist)

---

## 1. Run it on your computer

### Install the tools (one time)

| Tool | What it is for | Get it |
| --- | --- | --- |
| Node.js 24 LTS | Runs the build tools | [nodejs.org](https://nodejs.org) (pick "LTS") |
| Git | Saves versions and talks to GitHub | [git-scm.com/downloads](https://git-scm.com/downloads) |
| VS Code | Code editor (optional but recommended) | [code.visualstudio.com](https://code.visualstudio.com) |

Check they work by opening a terminal (on Windows: "Terminal" or "PowerShell"; on Mac: "Terminal") and typing:

```bash
node -v     # should print v22 or newer
git -v      # should print a git version
```

### Start the app

1. Unzip `ttt-taxi.zip` somewhere easy, such as your Documents folder.
2. In the terminal, go into the folder:
   ```bash
   cd Documents/ttt-taxi
   ```
3. Install the libraries (first time only, takes a minute):
   ```bash
   npm install
   ```
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open **http://localhost:5173** in your browser.

Try the full flow: book a ride in **Ride**, switch to **Drive** and press **Accept**, wait for the car to reach the pickup, then press **I have arrived**, **Start trip** and **Complete trip**. Go back to **Ride** to see the receipt, and open **Dispatch** to see the trip in the table.

Stop the app with `Ctrl + C` in the terminal.

Other useful commands:

```bash
npm test             # unit and database tests (64 tests, a few seconds)
npm run test:e2e     # browser tests: a real Chrome clicks through the app
npm run test:all     # everything CI runs: lint, type check and all tests
npm run build        # makes the production version in the dist/ folder
```

The first time you run the browser tests, install the test browser with `npx playwright install chromium`. Add `--ui` (`npx playwright test --ui`) to watch the tests click through the app; it is a great thing to show in an interview.

### How the tests are organised

| Folder | What it tests | Why it matters |
| --- | --- | --- |
| `src/**/*.test.ts` | Prices, VAT, dispatch rules, the trip state machine, translations | The business rules are right |
| `supabase/tests/` | The real database code in an in-memory Postgres, signed in as different users | Companies cannot see each other's data and nobody can cheat the trip rules |
| `e2e/` | A real browser on desktop and phone sizes, plus accessibility checks | The whole product works the way a user uses it |

---

## 2. Put it on GitHub

### Create your GitHub account and set up Git (one time)

1. Sign up at [github.com](https://github.com/signup) if you do not have an account.
2. Tell Git who you are (use the same email as your GitHub account):
   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   git config --global init.defaultBranch main
   ```
3. Log in from your computer. The easiest way is the GitHub CLI:
   - Install it from [cli.github.com](https://cli.github.com)
   - Run `gh auth login`, choose **GitHub.com**, **HTTPS**, and **Login with a web browser**, then follow the prompts.

### Create the repository

1. Go to [github.com/new](https://github.com/new).
2. Repository name: `ttt-taxi`.
3. Description: `Uber-style taxi booking, driver and dispatch app for Finland. React, TypeScript, Supabase.`
4. Choose **Public** (so recruiters can see it).
5. Do **not** tick "Add a README" (the project already has one).
6. Click **Create repository**.

### Upload the code

In the terminal, inside the `ttt-taxi` folder, run (already done for `tansinhabib26/ttt-taxi`, so skip this if your repository already has the code):

```bash
git init
git add .
git commit -m "TTT TAXI: rider, driver and dispatch app for Finland"
git branch -M main
git remote add origin https://github.com/tansinhabib26/ttt-taxi.git
git push -u origin main
```

Refresh the GitHub page. Your code and README are now online.

### Make the repository look good

On the repository page, click the gear icon next to **About** and:

- Add the description from above.
- Add the live demo link (after part 3) as the **Website**.
- Add topics: `react`, `typescript`, `supabase`, `leaflet`, `saas`, `ride-hailing`, `finland`, `portfolio`.

Each time you change something later:

```bash
git add .
git commit -m "Describe what you changed"
git push
```

### Automatic checks on every push (CI)

The project includes `.github/workflows/ci.yml`. After your first push, open the **Actions** tab: GitHub runs lint, type checks, all 86 tests and a security audit. A green tick means everything passed. The badge at the top of the README shows the result to visitors; if your GitHub username or repository name is different from `tansinhabib26/ttt-taxi`, edit the badge link in `README.md`.

To stop broken code reaching the live site, protect the main branch:

1. **Settings > Branches > Add branch ruleset** (or **Add rule**).
2. Target the `main` branch, tick **Require a pull request before merging** and **Require status checks to pass**, and add the two CI checks.
3. From now on, make changes on a branch and open a pull request:
   ```bash
   git checkout -b my-change
   # edit, then
   git add . && git commit -m "My change" && git push -u origin my-change
   ```
   GitHub shows a **Compare & pull request** button. CI runs on it, and Vercel posts a **preview link** so you can try the change before merging.

`.github/dependabot.yml` opens a pull request each week when a library has an update; merge it when CI is green.

---

## 3. Publish a live demo

Pick **one** of these. Both are free. Vercel is easiest and is what most portfolio projects use.

### Option A: Vercel (recommended)

1. Go to [vercel.com/signup](https://vercel.com/signup) and sign up with **Continue with GitHub**.
2. Click **Add New… > Project** and **Import** your `ttt-taxi` repository.
3. Vercel detects **Vite** automatically. Leave the build settings as they are.
4. Click **Deploy**. After about a minute you get a link like `https://ttt-taxi-yourname.vercel.app`.
5. Every `git push` to `main` now updates the live site automatically, and every pull request gets its own **preview link** that Vercel posts on the pull request.

`vercel.json` adds security headers (a strict Content Security Policy, HSTS and others). You can check them at [securityheaders.com](https://securityheaders.com) after deploying.

To change the link: Project **Settings > Domains** lets you pick another `*.vercel.app` name or connect your own domain.

### Option B: GitHub Pages

The project already contains a workflow (`.github/workflows/deploy.yml`) that builds and publishes the site.

1. On your repository, go to **Settings > Pages**.
2. Under **Build and deployment > Source**, choose **GitHub Actions**.
3. Go to **Settings > Secrets and variables > Actions > Variables** and add a variable named `ENABLE_PAGES` with the value `true`. (GitHub Pages needs a public repository on a free account.)
4. Go to the **Actions** tab and open the latest **Deploy to GitHub Pages** run (or push any change to start one).
5. When it shows a green tick, your site is at `https://tansinhabib26.github.io/ttt-taxi/`.

### Finish up

Copy your live link into:
- the **Live demo** line at the top of `README.md`
- the **Website** field in the repository's About box

Then commit and push.

---

## 4. Take screenshots for the README

Screenshots make the README and LinkedIn post far more convincing.

1. Open your live site (or `npm run dev`) in a wide browser window.
2. Take three screenshots:
   - `ride.png`: the Ride tab with a route to Helsinki Airport and the price showing
   - `drive.png`: the Drive tab with a **New ride request** card (book a ride first, then switch tabs quickly)
   - `dispatch.png`: the Dispatch tab
3. Save them in `docs/screenshots/` inside the project.
4. In `README.md`, delete the `<!--` and `-->` lines around the three image lines so they show.
5. Commit and push.

Shortcuts: Windows `Win + Shift + S`, Mac `Cmd + Shift + 4`. A short screen recording (Windows: Snipping Tool's record option; Mac: `Cmd + Shift + 5`) of a full ride makes a great LinkedIn video.

---

## 5. Turn on SaaS mode with Supabase (optional)

Without this, the site runs in demo mode with sample data, which is ideal for a portfolio. SaaS mode adds real accounts, real companies and a real database, so several people can use it at once from different devices.

### Create the database

1. Sign up at [supabase.com](https://supabase.com) with GitHub and click **New project**.
   - Name: `ttt-taxi`
   - Region: **North EU (Stockholm)** or another EU region (keeps data in the EU for GDPR)
   - Set a database password and save it in a password manager.
2. When the project is ready, open **SQL Editor > New query**.
3. Open `supabase/migrations/0001_init.sql` from the project, copy all of it, paste it in, and click **Run**. You should see "Success".
4. Open **Settings > API Keys** (or the **Connect** button at the top) and copy:
   - the **Project URL**
   - the **Publishable key** (starts with `sb_publishable_`; an older "anon" key also works)
5. Under **Authentication > URL Configuration**, set **Site URL** to your live demo link, and add `http://localhost:5173` under **Redirect URLs**.

The publishable key is safe to put in a website. Never put the **secret** or **service_role** key in the app or on GitHub.

### Connect the app on your computer

1. Copy `.env.example` to a new file called `.env.local`.
2. Fill in:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
   ```
3. Restart `npm run dev`. You now see a sign-in screen instead of the demo.

`.env.local` is ignored by Git, so your keys stay off GitHub.

### Connect the live site

- **Vercel:** Project **Settings > Environment Variables**, add the same two variables, then **Deployments > Redeploy**.
- **GitHub Pages:** Repository **Settings > Secrets and variables > Actions > New repository secret**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, then re-run the workflow.

Tip: keep the demo running for your portfolio and deploy SaaS mode as a second Vercel project (for example `ttt-taxi-app.vercel.app`) using the same repository, so visitors can still click around without an account.

### Try it as a real company

1. **Company admin:** create an account, confirm your email, then choose **Start a company**. Enter a company name, a business ID in the form `1234567-8` and a licence number.
2. In **Dispatch**, scroll down to **Company**. Add a driver. Note their **invite code** and the **company code** for riders.
3. **Driver:** in another browser (or a private window), create an account, choose **Join as driver** and enter the invite code. Go online in **Drive**. On a phone, allow location access so the car follows you on the map.
4. **Rider:** in a third window, create an account, choose **Join as rider** and enter the company code. Book a ride.
5. Watch the request appear for the driver and the trip appear on the dispatch board, live.

### What SaaS mode gives you

- Each taxi company is its own tenant; row level security in Postgres keeps their data apart.
- Roles: rider, driver, dispatcher and admin each see only their own screens.
- Every trip move (offer, accept, arrive, start, complete, cancel) is a database function that checks who is calling, so a rider cannot mark a trip completed.
- Realtime updates on every screen.

### Optional: error monitoring with Sentry

1. Sign up at [sentry.io](https://sentry.io) (free plan), create a **React** project, and choose an EU data region if offered.
2. Copy the **DSN** from **Project Settings > Client Keys**.
3. Add `VITE_SENTRY_DSN` with that value in Vercel's environment variables (and in `.env.local` if you want it locally), then redeploy.

Errors now arrive in Sentry with the screen and action, never the user's name or trip details.

### Free tier limits to know

Supabase's free plan pauses a project after a week with no activity; open the dashboard and click **Restore** if that happens. The public OSRM routing server is for light use only; for real traffic, host your own or use a paid routing API.

Real card and MobilePay payments are not connected. Adding Stripe (cards, Apple Pay, Google Pay) is the next step if you want to take money; keep it in test mode for a portfolio.

---

## 6. Show it on LinkedIn

### Add it to your profile

1. Open your profile and click **Add profile section > Recommended > Add projects** (or scroll to **Projects** and click **+**).
2. Fill in:
   - **Project name:** TTT TAXI: ride-hailing platform for Finland
   - **Description:** see the text below
   - **Skills:** React, TypeScript, PostgreSQL, Supabase, Leaflet, REST APIs
   - **Associated with:** your current school or job, if relevant
3. Under **Media**, add your live demo link and the GitHub link, and upload 2 or 3 screenshots.

Project description (edit to your own words):

> A taxi booking, driver and dispatch platform built for the Finnish market. Riders get a fixed price before the ride (as Finnish law requires), with VAT and operator licence details on the receipt. Drivers accept timed ride requests and the dispatch board shows the whole fleet live. Built with React, TypeScript and Leaflet, with a multi-company SaaS backend on Supabase (Postgres, row level security, realtime). Available in Finnish, Swedish and English.

### Write a post

Attach a short screen recording or 3 screenshots, and adapt this:

> I built TTT TAXI, an Uber-style taxi platform for Finland.
>
> I studied how ride-hailing apps handle booking, dispatch and live tracking, then designed my own version around Finnish rules: fixed prices before every ride, 13.5% VAT on receipts, and taxi licence details shown to riders.
>
> What's inside:
> • Rider, driver and dispatcher apps in one React + TypeScript codebase
> • Nearest-driver dispatch with timed offers
> • Multi-company SaaS backend on Supabase with row level security and realtime
> • Finnish, Swedish and English
> • 86 automated tests: unit, database security and Playwright browser tests, run on every push
>
> Live demo: [your link]
> Code: [your GitHub link]
>
> Feedback welcome!
>
> #React #TypeScript #WebDevelopment #Supabase #Finland #Portfolio

Post links in the text rather than relying only on the preview card, and reply to comments in the first hour; that helps reach.

---

## 7. Add it to your portfolio website

### If you already have a portfolio site

Add a project card with:

- **Title:** TTT TAXI
- **One line:** Uber-style taxi booking, driver and dispatch platform for Finland
- **Image:** your `dispatch.png` or `ride.png` screenshot
- **Tags:** React · TypeScript · Supabase · Leaflet
- **Buttons:** Live demo, Source code

Example HTML you can paste and adjust:

```html
<article class="project">
  <img src="ttt-taxi.png" alt="TTT TAXI dispatch board with live map and trips table">
  <h3>TTT TAXI</h3>
  <p>Uber-style taxi booking, driver and dispatch platform for Finland, with fixed fares, VAT receipts and a multi-company SaaS backend.</p>
  <p class="tags">React · TypeScript · Supabase · Leaflet</p>
  <a href="https://YOUR-DEMO-LINK">Live demo</a>
  <a href="https://github.com/tansinhabib26/ttt-taxi">Source code</a>
</article>
```

### If you do not have one yet

The quickest free option is a GitHub profile README plus GitHub Pages:

1. Create a repository named exactly `tansinhabib26.github.io`.
2. Add an `index.html` with your name, a short intro, the project card above, and links to LinkedIn and GitHub.
3. In that repository go to **Settings > Pages**, set **Source** to **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Your portfolio is live at `https://tansinhabib26.github.io`.

Also pin the repository on your GitHub profile: on your profile page click **Customize your pins** and tick `ttt-taxi`.

### Talking about it in interviews

Show the green CI badge, then run `npx playwright test --ui` and let them watch a ride being booked, driven and paid. Mention that the tests found real bugs.


Be ready to explain:

- **The trip state machine** (`src/state/reducer.ts`) and why one reducer keeps rider, driver and dispatch views consistent.
- **Dispatch** (`src/domain/dispatch.ts` and `dispatch_trip` in the SQL): nearest suitable driver, timed offers, fall-through on decline.
- **Multi-tenancy and security**: row level security plus database functions that check the caller's role.
- **Finnish rules** and how they shaped the product: fixed fares, VAT, licences.
- **Trade-offs**: demo mode for zero-setup portfolio viewing versus SaaS mode, the public routing server, and simulated payments.

---

## 8. Production readiness checklist

The code is built to production standards: tested, secured, monitored and GDPR-aware. A real taxi service in Finland also needs things no code can provide. Be honest about this list if someone asks whether it is ready to launch.

### Done in the code

- [x] Each company's data separated by row level security, and tested
- [x] Every trip change checked by the database, and tested
- [x] Server-side price floor so riders cannot send a fake price
- [x] Input checks for business IDs, plates and lengths
- [x] Error screen, plain-language error messages, loading and empty states
- [x] Optional Sentry monitoring with no personal data
- [x] Privacy notice template, download my data, delete my account
- [x] Security headers and a strict Content Security Policy
- [x] Accessibility checks (WCAG 2 AA) in the browser tests
- [x] CI on every push, preview deploys, deploy only after tests pass, weekly dependency updates

### You need to arrange (outside the code)

**Business and licences**
- [ ] A registered company and business ID (Y-tunnus) through [YTJ](https://www.ytj.fi/en)
- [ ] A **taxi transport licence** from [Traficom](https://www.traficom.fi/en/transport/road/i-want-become-taxi-entrepreneur) for the company, and a **taxi driver's licence** for every driver
- [ ] If the platform only brokers rides for other companies: check Traficom's rules for [brokering and dispatch services](https://traficom.fi/en/other-road-transport-companies/providers-brokering-dispatch-and-integrated-mobility-services/brokering-and-dispatch-services-and-integrated-mobility-services)
- [ ] Check with Traficom how app-based fixed prices fit the **taximeter rules from 1 February 2027** and the **taxi plates from 1 July 2027**
- [ ] Data reporting to Traficom that taxi operators must provide

**Money**
- [ ] A payment provider account: Stripe (cards, Apple Pay, Google Pay) and Vipps MobilePay for MobilePay. Then the payment code must be added (it is simulated now)
- [ ] VAT registration and an accountant: confirm the 13.5% rate for your service and the receipt contents
- [ ] Bookkeeping: keep sales records for the legal period (the app already keeps trips after account deletion)

**Insurance and legal**
- [ ] Traffic insurance that covers taxi use, plus business liability insurance
- [ ] Terms of service for riders and for drivers or partner companies, written or reviewed by a lawyer
- [ ] Final privacy notice with your company's details, a data processing agreement with Supabase (and Sentry, if used), and a record of processing
- [ ] Accessibility: check whether the European Accessibility Act applies to your booking service (it covers some passenger transport services), publish an accessibility statement, and get an expert review

**Technical operations**
- [ ] Supabase **Pro** plan (no pausing, daily backups) and a custom email (SMTP) provider, because the free email service only sends a few messages an hour
- [ ] CAPTCHA on sign-up (Supabase **Authentication > Attack Protection**)
- [ ] Your own routing server or a paid routing API instead of the public OSRM demo, and a map tile provider with a commercial plan
- [ ] A custom domain (for example `ttttaxi.fi`) on Vercel
- [ ] **Load testing**: simulate many riders and drivers at once (for example with k6) before launch
- [ ] A security review or penetration test
- [ ] Uptime monitoring and an on-call plan: who fixes it at 3 am on a Saturday
- [ ] Native mobile apps for drivers (background GPS works poorly in a browser)

