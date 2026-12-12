# TTT TAXI on Android and iPhone

The Android and iOS apps are the same React app wrapped with [Capacitor](https://capacitorjs.com) 9. Every change you push to GitHub is built into both apps automatically. This guide explains how to try them on your phone and what it takes to get into Google Play and the App Store.

Facts below were checked in December 2026. Store rules change often, so re-check the linked pages before you pay for anything.

## What is already set up

| Part | Where |
| --- | --- |
| Capacitor config (app name, app ID, splash colour) | `capacitor.config.ts` |
| Android project (target SDK 37, location permission, signing from secrets) | `android/` |
| iOS project (location permission text, icons, splash) | `ios/` |
| Icon and splash sources (replace these to rebrand, then run `npx @capacitor/assets generate --assetPath resources`) | `resources/` |
| Native GPS for drivers, falling back to the browser's GPS on the web | `src/lib/geo.ts` |
| Installable web app (add to home screen) | `public/manifest.webmanifest` |
| Automatic builds: Android APK + AAB, iOS simulator build | `.github/workflows/mobile.yml` |

The app ID is `io.github.tansinhabib26.ttttaxi`. It can never change after the first store upload, so if you buy a domain (for example `ttttaxi.fi`), change it to `fi.ttttaxi.app` in `capacitor.config.ts`, `android/app/build.gradle` and the Xcode project **before** uploading.

## Try the Android app on your phone (free, today)

1. On GitHub open **Actions > Mobile apps** and tap the latest green run.
2. Under **Artifacts**, download **ttt-taxi-android-debug-apk** and unzip it.
3. Open the `.apk` on your Android phone and allow "install unknown apps" when asked.

Google is rolling out [developer verification](https://support.google.com/android-developer-console/answer/16561738) for apps installed outside Google Play. It starts in a few countries in September 2026 and goes global in 2027. Until it reaches Finland the steps above work as they are; after that you will need a free "limited distribution" account (up to 50 devices) or install with `adb` from a computer.

## Work on the apps on a computer

```bash
npm run android   # builds the web app, copies it into android/, opens Android Studio
npm run ios       # same for Xcode (needs a Mac)
```

After any change to the web code, `npm run cap:sync` copies it into both native projects.

## Google Play: honest checklist

- [ ] **Developer account:** [one-time US$25 fee](https://support.google.com/googleplay/android-developer/answer/6112435), government ID and a card in your legal name, and you must verify an Android phone with the Play Console app.
- [ ] **Closed test first:** new personal accounts must run a [closed test with at least 12 testers opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465) before they can apply for production. Ask friends, classmates and LinkedIn contacts early; Google then reviews the application (usually up to 7 days).
- [ ] **Signing key:** create an upload key once and keep a backup somewhere safe (losing it is painful):
  ```bash
  keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
  base64 -w0 upload.jks   # on a Mac: base64 -i upload.jks
  ```
  On GitHub go to **Settings > Secrets and variables > Actions** and add `ANDROID_KEYSTORE_BASE64` (the base64 text), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`) and `ANDROID_KEY_PASSWORD`. The next run produces a signed **ttt-taxi-android-release-aab** to upload. Turn on Play App Signing when Play Console offers it.
- [ ] **Target API level:** new apps and updates must [target Android 16 (API 36) or higher](https://developer.android.com/google/play/requirements/target-sdk). This project targets API 37.
- [ ] **Privacy policy URL:** use your live site's privacy page, for example `https://YOUR-SITE.vercel.app/#privacy`. Make sure it describes the real data you collect.
- [ ] **Data safety form:** declare location (drivers, while online), name, email and phone (SaaS mode), and ride history. Say that data is encrypted in transit and that users can delete their account in the app (SaaS mode has this).
- [ ] **Store listing:** short and full description, 512×512 icon (`resources/icon-only.png` scaled down), a 1024×500 feature graphic, and at least 2 phone screenshots.
- [ ] **Content rating questionnaire** and **target audience** (18+ is simplest for a ride app).
- [ ] **Be honest in the listing** that payments are simulated and it is a demo or pilot. A listing that pretends to be a working taxi service can be removed for misleading users.

## Apple App Store: honest checklist

- [ ] **Apple Developer Program:** [US$99 per year](https://developer.apple.com/programs/whats-included/) (or the local price).
- [ ] **A Mac, or a cloud Mac:** Xcode only runs on macOS. Without a Mac, use [Codemagic](https://docs.codemagic.io/billing/pricing/) (free plan: 500 macOS build minutes a month for personal accounts). Connect this GitHub repository, choose the Capacitor/Ionic workflow, add your App Store Connect API key, and it builds, signs and uploads to TestFlight. The GitHub workflow here already proves the iOS project compiles.
- [ ] **TestFlight first:** Apple's [guideline 2.2](https://developer.apple.com/app-store/review/guidelines/) says "Demos, betas, and trial versions of your app don't belong on the App Store – use TestFlight instead." TestFlight lets up to 10,000 people install it by link, which is perfect for a portfolio. Public links to outside testers still go through a lighter Beta App Review.
- [ ] **Expect a rejection risk for the public App Store** as long as TTT TAXI is a demo:
  - 4.2 Minimum functionality: an app that is mostly a wrapped website can be rejected. Native GPS, splash and icons help, but a reviewer may still say it is "not app-like enough".
  - 2.1 App completeness: reviewers need a working login and backend. Give them a demo account in SaaS mode, or ask Apple for approval to use the built-in demo mode.
  - 5.1.1: privacy policy link in the app and in App Store Connect, and account deletion inside the app (SaaS mode has this).
  - 3.1.3(e): rides are real-world services, so they must be paid with normal card payments, not in-app purchase. The demo's simulated payments must be clearly marked as simulated.
- [ ] **Location text:** iOS shows the reason in `Info.plist` (`NSLocationWhenInUseUsageDescription`) when asking for location. Keep it accurate.

## For a real taxi business in Finland

The stores are the easy part. A live service also needs a Traficom taxi transport licence for the operating company, licensed drivers, a real payment provider (for example Stripe or a Finnish PSP) instead of the simulation, insurance, and a taximeter-compatible pricing setup (see GUIDE.md part 8). Publish under the company's name, not a personal account.
