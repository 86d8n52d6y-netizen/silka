import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('aplikacja startuje i jest dostępna', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Siłka – etap E1' })).toBeVisible()
  await expect(page.getByText(/Przechowywanie danych: (trwałe|nietrwałe|nieobsługiwane)/)).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('manifest i ikona są dostępne', async ({ request }) => {
  const manifest = await (await request.get('manifest.webmanifest')).json()
  expect(manifest.name).toBe('Siłka')
  expect(manifest.display).toBe('standalone')
  expect((await request.get('apple-touch-icon.png')).ok()).toBe(true)
})
