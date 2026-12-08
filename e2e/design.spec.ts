import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Makiety E3 (tymczasowe): usunąć razem z public/design po wyborze kierunku.
const pages = ['1-dziennik', '2-talerze', '3-tablica', '4-baltyk', '5-ring']

for (const name of pages) {
  test(`makieta ${name}: seria → przerwa, dostępna w jasnym i ciemnym`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto(`design/${name}.html`)
      const axe = async () => (await new AxeBuilder({ page }).disableRules(['region']).analyze()).violations
      expect(await axe()).toEqual([])
      const button = page.getByRole('button', { name: 'Seria zrobiona' })
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await button.click()
      await expect(page.getByRole('timer')).toHaveText(/^[23]:\d\d$/)
      expect(await axe()).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await page.getByRole('button', { name: 'Pomiń przerwę' }).click()
      await expect(page.getByText(/Seria 3 z 3/)).toBeVisible()
    }
  })
}

test('„Inny wynik” zmienia cel i talerze', async ({ page }) => {
  await page.goto('design/2-talerze.html')
  await page.getByRole('button', { name: 'Inny wynik' }).click()
  await page.getByRole('button', { name: '5 kg więcej' }).click()
  // 125 kg → 62,5 na stronę
  await expect(page.getByRole('list', { name: 'Talerze na stronę: 25, 25, 10, 2.5 kg' })).toBeVisible()
})
