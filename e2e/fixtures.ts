import { test as base, expect } from '@playwright/test'

/** Every test starts offline from third parties: no map tiles, no routing server. */
export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.route(/tile\.openstreetmap\.org|router\.project-osrm\.org|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort())
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    // Start in English, but keep a language the test picks across reloads.
    await page.addInitScript(() => { if (!localStorage.getItem('lang')) localStorage.setItem('lang', 'en') })
    await provide(page)
    expect(errors, 'uncaught errors in the page').toEqual([])
  },
})
export { expect }

/** Open a view from the top navigation. The Drive tab's name gains ", New ride request" while an offer waits. */
export const openTab = (page: import('@playwright/test').Page, name: 'Ride' | 'Drive' | 'Dispatch') =>
  page.getByRole('navigation', { name: 'Views' }).getByRole('link', { name: new RegExp(`^${name}`) }).click()
