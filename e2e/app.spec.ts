import AxeBuilder from '@axe-core/playwright'
import { expect, openTab, test } from './fixtures'

test('shows a fixed price with a VAT breakdown before booking', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Start fee')).toBeVisible()
  await expect(page.getByText('Includes VAT 13.5 %')).toBeVisible()
  await expect(page.getByText(/will not change during it/)).toBeVisible()
})

test('blocks booking a ride to the same place', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Destination').selectOption({ label: 'Helsinki Central Station' })
  await expect(page.getByText('Choose two different places')).toBeVisible()
  await expect(page.getByRole('button', { name: /Book for|Calculating/ })).toBeDisabled()
})

test('switches language to Finnish and Swedish and remembers it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'FI' }).click()
  await expect(page.getByText('Kiinteä hinta').first()).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
  await page.getByRole('button', { name: 'SV' }).click()
  await expect(page.getByText('Fast pris').first()).toBeVisible()
  await page.reload()
  await expect(page.getByText('Fast pris').first()).toBeVisible()
})

test('dispatch flags licences that expire soon and missing taximeters', async ({ page }) => {
  await page.goto('/#dispatch')
  const drivers = page.locator('table').nth(1)
  await expect(drivers.getByRole('row').filter({ hasText: 'Jussi Korhonen' })).toContainText('Missing')
  await expect(drivers.getByRole('row').filter({ hasText: 'Ahmed Hassan' }).locator('.pill.red')).toBeVisible()
})

test('the privacy notice is reachable from the footer', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { name: 'Privacy notice' })).toBeVisible()
})

for (const view of ['Ride', 'Drive', 'Dispatch'] as const) {
  test(`${view} has no serious accessibility problems`, async ({ page }) => {
    await page.goto('/')
    await openTab(page, view)
    await page.waitForTimeout(300)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .exclude('.leaflet-container') // third-party map widget
      .analyze()
    const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([])
  })
}
