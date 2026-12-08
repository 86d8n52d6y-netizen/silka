import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Makieta E3 (tymczasowa): usunąć razem z public/design, gdy ekran treningu powstanie w aplikacji.
for (const motyw of ['Granat', 'Żółty']) {
  test(`makieta: gotowość → seria → przerwa → gotowość (${motyw})`, async ({ page }) => {
    await page.clock.install()
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' }) // aplikacja i tak ma być ciemna
    await page.goto('design/index.html')
    await page.getByRole('button', { name: motyw }).click()
    const check = async () => {
      expect((await new AxeBuilder({ page }).disableRules(['region']).analyze()).violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    const tap = (name: string) => page.getByRole('button', { name }).click()

    await check()
    await tap('Zaczynam serię')
    await page.clock.runFor(5000)
    await expect(page.getByRole('timer')).toHaveText('0:05')
    await check()

    await tap('Seria zrobiona')
    await expect(page.getByText('2 z 21 serii')).toBeVisible()
    await page.clock.runFor(1000)
    await expect(page.getByRole('timer')).toHaveText('2:59')
    await check()

    await page.clock.runFor(180_000)
    await expect(page.getByRole('button', { name: 'Zaczynam serię' })).toBeVisible()
    await expect(page.getByText('Seria 3 z 3 · RIR 1').filter({ visible: true })).toBeVisible()
  })
}

test('makieta: wybrany motyw zostaje po ponownym otwarciu, zawsze ciemny', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('design/index.html')
  const body = page.locator('body')
  await expect(body).toHaveCSS('background-color', 'rgb(8, 22, 31)')
  await page.getByRole('button', { name: 'Żółty' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Żółty' })).toHaveAttribute('aria-pressed', 'true')
  await expect(body).toHaveCSS('background-color', 'rgb(0, 0, 0)')
})
