import { expect, test } from '@playwright/test'

test('quick check without hearing aids shortens the visit to 30 min', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('time')).toHaveText('10:00–11:00')
  await expect(page.getByTestId('duration')).toHaveText('60 Minuten')

  await page.getByLabel('Kurzer Hörcheck').check()
  await page.getByRole('group', { name: /Hörgeräte\?/ }).getByLabel('Nein').check()
  await expect(page.getByTestId('duration')).toHaveText('30 Minuten')

  await page.getByRole('button', { name: 'Auf 30 Minuten verkürzen' }).click()
  await expect(page.getByRole('status')).toContainText('10:00–10:30')
  await expect(page.getByTestId('time')).toHaveText('10:00–10:30')
  await expect(page.getByTestId('freed-slot')).toBeVisible()
  await expect(page.getByTestId('events')).toContainText('booking_duration_switched')
})

test('hearing aid wearers keep the full hour', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Kurzer Hörcheck').check()
  await page.getByRole('group', { name: /Hörgeräte\?/ }).getByLabel('Ja').check()
  await expect(page.getByTestId('duration')).toHaveText('60 Minuten')
  await expect(page.getByRole('button', { name: 'Termin bleibt bei 60 Minuten' })).toBeDisabled()
})

test('English version and no horizontal scroll', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your hearing test on Thursday')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
