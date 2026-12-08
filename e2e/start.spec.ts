import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('aplikacja startuje i jest dostępna', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Siłka – plan' })).toBeVisible()
  await expect(page.getByText(/Przechowywanie danych: (trwałe|nietrwałe|nieobsługiwane)/)).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('plan A, B i awaryjny widoczne z liczbą ćwiczeń z PDF', async ({ page }) => {
  await page.goto('./')
  for (const [name, count] of [['Trening A', 7], ['Trening B', 7], ['Trening awaryjny (1× w tygodniu)', 6]] as const) {
    await expect(page.getByRole('region', { name, exact: true }).getByRole('listitem')).toHaveCount(count)
  }
  await expect(page.getByText('A1 Wypychanie nóg na suwnicy')).toBeVisible()
  await expect(page.getByText('3 × 6–10 · RIR 2/2/1 · przerwa 3 min · skok +5 kg').first()).toBeVisible()
})

test('manifest i ikona są dostępne', async ({ request }) => {
  const manifest = await (await request.get('manifest.webmanifest')).json()
  expect(manifest.name).toBe('Siłka')
  expect(manifest.display).toBe('standalone')
  expect((await request.get('apple-touch-icon.png')).ok()).toBe(true)
})
