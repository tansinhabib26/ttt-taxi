import { expect, openTab, test } from './fixtures'

test('a full ride across Ride, Drive and Dispatch', async ({ page }) => {
  await page.goto('/#ride')

  // Rider: quote and book
  await page.getByLabel('Pickup').selectOption({ label: 'Kamppi' })
  await page.getByLabel('Destination').selectOption({ label: 'Kallio' })
  await expect(page.getByText('Fixed price').first()).toBeVisible()
  const book = page.getByRole('button', { name: /^Book for/ })
  await expect(book).toBeEnabled()
  const price = (await book.textContent())!.replace('Book for ', '').trim()
  await book.click()
  await expect(page.getByRole('heading', { name: 'Finding a driver' })).toBeVisible()

  // Driver (the nearest driver is the one you control): accept and drive
  await openTab(page, 'Drive')
  await expect(page.getByRole('heading', { name: 'New ride request' })).toBeVisible()
  await expect(page.getByText(price).first()).toBeVisible()
  await page.getByRole('button', { name: 'Accept' }).click()
  await page.getByRole('button', { name: 'I have arrived' }).click({ timeout: 30_000 })
  await page.getByRole('button', { name: 'Start trip' }).click()
  await page.getByRole('button', { name: 'Complete trip' }).click({ timeout: 30_000 })
  await expect(page.getByText(/Waiting for ride requests/)).toBeVisible()

  // Rider sees the receipt with the same fixed price and VAT
  await openTab(page, 'Ride')
  await expect(page.getByRole('heading', { name: 'You have arrived' })).toBeVisible()
  const receipt = page.locator('.receipt')
  await expect(receipt.getByText('Includes VAT 13.5 %')).toBeVisible()
  await expect(receipt.locator('dd.total')).toHaveText(price)
  await expect(receipt.getByText(/Business ID 3189045-2/)).toBeVisible()

  // Dispatch lists the completed trip
  await openTab(page, 'Dispatch')
  const row = page.getByRole('row').filter({ hasText: 'Kamppi → Kallio' })
  await expect(row).toContainText('Mikko Laine')
  await expect(row).toContainText('You have arrived')
})

test('a declined request goes to another driver who completes it', async ({ page }) => {
  await page.goto('/#ride')
  await page.getByLabel('Pickup').selectOption({ label: 'Helsinki Central Station' })
  await page.getByLabel('Destination').selectOption({ label: 'Töölö' })
  await page.getByRole('button', { name: /^Book for/ }).click()
  await openTab(page, 'Drive')
  await page.getByRole('button', { name: 'Decline' }).click()
  await openTab(page, 'Ride')
  // A simulated driver accepts, drives and finishes on their own
  await expect(page.getByRole('heading', { name: 'You have arrived' })).toBeVisible({ timeout: 60_000 })
  await expect(page.locator('.receipt')).not.toContainText('Mikko Laine')
})

test('a rider can cancel before pickup', async ({ page }) => {
  await page.goto('/#ride')
  await page.getByRole('button', { name: /^Book for/ }).click()
  await page.getByRole('button', { name: 'Cancel ride' }).click()
  await expect(page.getByRole('button', { name: /^Book for/ })).toBeVisible()
})
