import { lazy, Suspense } from 'react'
import { config } from '../config'
import { useTaxi } from '../state/TaxiContext'

const MyDataActions = lazy(() => import('../cloud/MyDataActions').then((m) => ({ default: m.MyDataActions })))

/**
 * Privacy notice (GDPR art. 13). This is a starting template: the company that
 * runs the service must review it and fill in its own details before launch.
 */
export function PrivacyView() {
  const { mode } = useTaxi()
  return (
    <article className="prose">
      <h2>Privacy notice</h2>
      <p className="note">Template: the taxi company operating this service must review this notice, name itself as the data controller and add its contact details before going live.</p>

      <h3>Who is responsible</h3>
      <p>The data controller is the taxi company you book with. Contact: {config.contactEmail ?? 'the company’s privacy contact (to be added)'}.</p>

      <h3>What we collect and why</h3>
      <ul>
        <li><b>Account details</b> (name, email): to sign you in. Legal basis: contract.</li>
        <li><b>Trip details</b> (pickup, destination, time, price, payment method): to provide the ride and issue a receipt. Legal basis: contract.</li>
        <li><b>Sales records</b>: Finnish bookkeeping law requires keeping these for the statutory period. Legal basis: legal obligation.</li>
        <li><b>Driver location</b>, only while a driver is online: to match rides and show the car to the rider. Legal basis: contract and legitimate interest.</li>
        <li><b>Driver licence details</b>: Finnish taxi rules require them. Legal basis: legal obligation.</li>
        <li><b>Error reports</b> without personal data, if monitoring is switched on: to fix bugs. Legal basis: legitimate interest.</li>
      </ul>

      <h3>Who we share it with</h3>
      <p>Your driver sees your pickup and destination. Data is stored with Supabase in an EU region. We do not sell your data or use it for advertising.</p>

      <h3>How long we keep it</h3>
      <p>Accounts are kept until you delete them. When you delete your account, your name and login are removed and your past trips are kept without your name, as bookkeeping law requires.</p>

      <h3>Your rights</h3>
      <p>You can get a copy of your data, correct it, delete your account, and object to processing. You can also complain to the Office of the Data Protection Ombudsman (<a href="https://tietosuoja.fi/en">tietosuoja.fi</a>).</p>

      {mode === 'cloud' ? (
        <Suspense fallback={null}><MyDataActions /></Suspense>
      ) : (
        <p className="muted">In demo mode nothing is stored: all data stays in your browser tab and disappears when you close it.</p>
      )}
    </article>
  )
}
