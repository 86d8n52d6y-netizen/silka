import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Ciężary zmyślone. Zegar testu jest sterowany, więc przerwy mijają od razu.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-01T18:00:00') })
  await page.goto('./')
})

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tap = async (page: Page, name: string) => {
  await button(page, name).click()
  await page.clock.runFor(700) // blokada podwójnego tapnięcia
}
/** Start treningu bez czekania na koniec rozgrzewki. */
const start = async (page: Page, name: string) => {
  await tap(page, name)
  await tap(page, 'Przejdź do ćwiczeń')
}
const main = (page: Page) => page.locator('.dock .main')
const panel = (page: Page) => page.locator('.page:not([inert])') // ekran wybranej zakładki
/** Zakładki są na dole, w treningu za przyciskiem „Menu”; Ustawienia pod ikoną w rogu każdego innego ekranu. */
const open = async (page: Page, name: string) => {
  const menu = panel(page).locator('.dock')
  if (await button(page, 'Pokaż wszystko').count()) await button(page, 'Pokaż wszystko').click() // seria na pełnym ekranie nie ma menu
  if (await menu.count() && !(await page.getByRole('tab').count())) await button(page, 'Menu').click()
  if (name === 'Ustawienia') {
    if (!(await panel(page).getByRole('button', { name, exact: true }).count())) await page.getByRole('tab', { name: 'Historia' }).click()
    await panel(page).getByRole('button', { name, exact: true }).click()
  } else await page.getByRole('tab', { name, exact: true }).click()
  await page.clock.runFor(700)
}
const kgField = (page: Page) => page.getByLabel('Ciężar w kg')
const progress = (page: Page) => page.locator('.status dd').last() // zaliczone serie
/** Trening proponowany na starcie. */
const next = (page: Page) => page.getByRole('region', { name: 'Następny trening' }).getByRole('heading')
/** Kafle serii: wynik albo cel na dziś i to, co było ostatnio. */
const today = (page: Page) => page.locator('.sets b')
const before = (page: Page) => page.locator('.sets small')
const tile = (page: Page, n: number) => page.locator('.sets button').nth(n - 1)
/** Koniec niepełnego treningu; czeka na ekran startu, bo zapis trwa chwilę dłużej niż tapnięcie. */
const finish = async (page: Page) => {
  await tap(page, 'Zakończ trening')
  await tap(page, 'Tapnij jeszcze raz, aby zakończyć')
  await expect(next(page)).toBeVisible()
}
/** Kafle wchodzą z rozmycia i lekkiego pomniejszenia: kontrast i wymiary sprawdzamy, gdy już stoją. */
const still = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))))
const checkScreen = async (page: Page) => {
  await still(page)
  expect((await new AxeBuilder({ page }).disableRules(['region']).analyze()).violations).toEqual([])
  expect(await panel(page).evaluate((el) => el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
const savedSets = (page: Page) =>
  page.evaluate(() => new Promise<{ exercise: string; kg: number; reps: number; warmup?: boolean }[]>((resolve) => {
    indexedDB.open('silka').onsuccess = (open) => {
      const request = (open.target as IDBOpenDBRequest).result.transaction('sets').objectStore('sets').getAll()
      request.onsuccess = () => resolve(request.result)
    }
  }))
const savedDraft = (page: Page) =>
  page.evaluate(() => new Promise<string | undefined>((resolve) => {
    indexedDB.open('silka').onsuccess = (open) => {
      const request = (open.target as IDBOpenDBRequest).result.transaction('workouts').objectStore('workouts').getAll()
      request.onsuccess = () => resolve(request.result.find((w) => !w.end)?.drafts?.['A1.1.suwnica']?.kg)
    }
  }))
const doSet = async (page: Page) => {
  await tap(page, 'Zaczynam serię')
  await tap(page, 'Seria zrobiona')
  await expect(button(page, 'Seria zrobiona')).toBeHidden() // zapis się skończył
}

test('start: Trening A, plan do wglądu', async ({ page }) => {
  await expect(button(page, 'Zacznij Trening A')).toBeVisible()
  await expect(page.getByText(/Przechowywanie danych: (trwałe|nietrwałe|nieobsługiwane)/)).toBeVisible()
  await page.getByText('Zobacz plan').click()
  for (const [name, count] of [['Trening A', 7], ['Trening B', 7], ['Trening awaryjny (1× w tygodniu)', 6]] as const) {
    await expect(page.getByRole('region', { name, exact: true }).getByRole('listitem')).toHaveCount(count)
  }
  await checkScreen(page)
})

test('rozgrzewka otwiera trening: odlicza, przetrwa zamknięcie i inną zakładkę, błyska i przechodzi do ćwiczeń', async ({ page }) => {
  await tap(page, 'Zacznij Trening A')
  await expect(panel(page).getByText('Rozgrzewka', { exact: true })).toBeVisible()
  await expect(page.getByRole('timer')).toHaveText(/(10:00|9:59)/)
  await expect(page.getByText('Potem: seria 1')).toBeVisible()
  await checkScreen(page)
  await page.clock.runFor(5 * 60_000)
  await page.reload()
  await expect(page.getByRole('timer')).toHaveText(/(5:00|4:5\d)/)

  // błysk także na innej zakładce; potem pierwsza seria, a czas treningu liczy się od startu rozgrzewki
  await open(page, 'Ustawienia')
  await page.clock.runFor(5 * 60_000)
  await expect(page.getByText('Rozgrzewka skończona')).toBeInViewport()
  await page.clock.runFor(2500)
  await expect(page.getByText('Rozgrzewka skończona')).toBeHidden()
  await open(page, 'Trening')
  await expect(main(page)).toHaveText('Zaczynam serię')
  await expect(progress(page)).toHaveText('0 z 21')
  await expect(page.locator('.status dd').first()).toHaveText('10 min')

  // pierwsza przerwa po serii to już zwykła przerwa, a cofnięcie serii nie wraca do rozgrzewki
  await kgField(page).fill('100')
  await doSet(page)
  await expect(main(page)).toHaveText('Pomiń przerwę')
  await tap(page, 'Cofnij ostatnią serię')
  await expect(main(page)).toHaveText('Zaczynam serię')
  await finish(page)
  await expect(next(page)).toHaveText('Trening A')
})

test('rozgrzewka: czas z Ustawień, inne ćwiczenie na początek, wcześniejsze przejście, przerwany trening bez śladu', async ({ page }) => {
  await open(page, 'Ustawienia')
  await panel(page).getByLabel('Domyślny czas').selectOption('5')
  await checkScreen(page)
  await page.reload()
  await tap(page, 'W tym tygodniu tylko jeden trening')
  await expect(page.getByRole('timer')).toHaveText(/(5:00|4:59)/)
  await finish(page)
  await expect(page.getByText(/Ostatnio:/)).toBeHidden()

  await tap(page, 'Zacznij Trening A')
  const other = page.getByRole('button', { name: /^Zrób teraz: / }).first()
  const name = (await other.getAttribute('aria-label'))!.replace('Zrób teraz: ', '')
  await other.click()
  await page.clock.runFor(700)
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText(name)
  await expect(page.getByRole('timer')).toHaveText(/4:5\d/) // rozgrzewka trwa dalej
  await tap(page, 'Przejdź do ćwiczeń')
  await expect(main(page)).toHaveText('Zaczynam serię')
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText(name)
  await page.clock.runFor(6 * 60_000)
  await expect(page.getByText('Rozgrzewka skończona')).toBeHidden()
})

test('seria → przerwa → błysk; zamknięcie aplikacji w trakcie niczego nie gubi', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await tap(page, 'Zaczynam serię') // bez ciężaru nie rusza
  await expect(page.getByRole('alert')).toHaveText(/Wpisz ciężar/)
  await kgField(page).fill('100')
  await checkScreen(page)
  await tap(page, 'Zaczynam serię')
  await page.clock.runFor(5000)
  await expect(page.getByRole('timer')).toHaveText(/0:0[56]/)
  await checkScreen(page)
  await tap(page, 'Seria zrobiona')
  await expect(page.getByRole('timer')).toHaveText(/(3:00|2:59)/)
  await expect(progress(page)).toHaveText('1 z 21')
  await expect(page.getByText('Zapisane: 100 kg × 6')).toBeVisible()
  await checkScreen(page)

  await page.clock.runFor(60_000)
  await page.reload()
  await expect(progress(page)).toHaveText('1 z 21')
  await expect(page.getByRole('timer')).toHaveText(/1:5\d/)

  await page.clock.runFor(121_000)
  await expect(page.getByText('Przerwa skończona')).toBeVisible()
  await expect(main(page)).toHaveText('Zaczynam serię')
  await expect(page.getByText('Seria 2 z 3 · RIR 2')).toBeVisible()
  await expect(today(page)).toHaveText(['100×6', '100×6', '100×6'])
  await page.clock.runFor(2500)
  await expect(page.getByText('Przerwa skończona')).toBeHidden()

  // duży tekst
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)
})

test('cały Trening A: 21 serii, superseria bez przerwy między parą, następnym razem +1 powtórzenie', async ({ page }) => {
  test.setTimeout(120_000)
  await start(page, 'Zacznij Trening A')
  const log: string[] = []
  for (let i = 0; i < 21; i++) {
    await expect(main(page)).toHaveText('Zaczynam serię')
    const name = await panel(page).getByRole('heading', { level: 1 }).innerText()
    if (await kgField(page).count()) await kgField(page).fill('50')
    await doSet(page)
    await expect(main(page)).not.toHaveText('Seria zrobiona')
    const rest = (await main(page).innerText()) === 'Pomiń przerwę'
    log.push(`${name}${rest ? ' | przerwa' : ''}`)
    if (rest) await tap(page, 'Pomiń przerwę')
  }
  expect(log.slice(12, 18)).toEqual([
    'Wznosy bokiem', 'Ab wheel rollout | przerwa', 'Wznosy bokiem', 'Ab wheel rollout | przerwa', 'Wznosy bokiem', 'Ab wheel rollout | przerwa',
  ])
  expect(log.at(-1)).toBe('Uginanie ramion na ławce skośnej')
  await expect(page.getByRole('heading', { name: 'Trening skończony' })).toBeVisible()
  await expect(panel(page).locator('.figures dd').last()).toHaveText('21')
  await expect(page.getByRole('region', { name: 'Ćwiczenia w treningu' }).getByRole('listitem')).toHaveCount(7)
  await expect(page.getByRole('region', { name: 'Nowe rekordy' })).toBeHidden() // pierwszy wynik to jeszcze nie rekord
  await checkScreen(page)
  await tap(page, 'Zakończ trening')
  await expect(next(page)).toBeVisible()
  await expect(next(page)).toHaveText('Trening B')

  await start(page, 'Zacznij Trening A')
  await expect(page.locator('.target')).toHaveText('50kg× 7')
  await expect(before(page)).toHaveText(['było 50×6', 'było 50×6', 'było 50×6'])
  await expect(today(page)).toHaveText(['50×7', '50×7', '50×7'])
})

test('wpisane liczby zapisują się same i przetrwają zamknięcie aplikacji', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('82,5')
  await page.reload()
  await expect(kgField(page)).toHaveValue('82,5')
  await tap(page, 'Inny wynik')
  await button(page, 'Powtórzenia +1').click()
  await button(page, 'RIR −1').click()
  await page.clock.runFor(700)
  await expect(page.getByText('Cel: 7 powtórzeń')).toBeVisible()
  await page.reload()
  await expect(kgField(page)).toHaveValue('82,5')
  await expect(page.getByText('Cel: 7 powtórzeń')).toBeVisible()
  expect(await savedSets(page)).toHaveLength(0) // liczby zapamiętane, ale seria jeszcze nie zaliczona

  await doSet(page)
  await expect(progress(page)).toHaveText('1 z 21')
  expect((await savedSets(page)).map((s) => [s.kg, s.reps])).toEqual([[82.5, 7]])
})

test('następnym razem pamięta wynik i podpowiada: zostaw albo dołóż', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('100')
  await tap(page, 'Inny wynik')
  for (let i = 0; i < 4; i++) await button(page, 'Powtórzenia +1').click() // 6 → 10
  for (let set = 0; set < 3; set++) {
    await doSet(page)
    await tap(page, 'Pomiń przerwę')
  }
  await finish(page)

  await start(page, 'Zacznij Trening A')
  await expect(before(page)).toHaveText(['było 100×10', 'było 100×10', 'było 100×10'])
  await expect(page.getByText('Wszystkie serie po 10: pora dołożyć ciężar.')).toBeVisible()
  await expect(button(page, 'Dołóż: 105 kg')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.target')).toHaveText('105kg× 6')
  await checkScreen(page)
  await tap(page, 'Zostaw 100 kg')
  await expect(page.locator('.target')).toHaveText('100kg× 10')
  await expect.poll(() => savedDraft(page)).toBe('100') // zapis w bazie, dopiero potem „zamknięcie”
  await page.reload()
  await expect(button(page, 'Zostaw 100 kg')).toHaveAttribute('aria-pressed', 'true')
})

test('zamiennik, rozgrzewka, „Inny wynik” i cofnięcie serii', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await page.getByLabel('Zamień ćwiczenie').selectOption({ label: 'Hack squat' })
  await expect(page.getByRole('heading', { name: 'Hack squat' })).toBeVisible()
  await kgField(page).fill('20')
  await tap(page, 'Inny wynik')
  await page.getByLabel(/Seria rozgrzewkowa/).check()
  await tap(page, 'Zaczynam serię')
  await tap(page, 'Rozgrzewka zrobiona')
  await expect(main(page)).toHaveText('Zaczynam serię') // bez przerwy
  await expect(progress(page)).toHaveText('0 z 21')

  await kgField(page).fill('62,5')
  await tap(page, 'Zaczynam serię')
  await tap(page, 'Pokaż wszystko')
  await tap(page, 'Inny wynik')
  await button(page, 'Powtórzenia +1').click()
  await button(page, 'Ciężar +5').click()
  await checkScreen(page)
  await tap(page, 'Seria zrobiona')
  await expect(progress(page)).toHaveText('1 z 21')
  expect((await savedSets(page)).map((s) => [s.exercise, s.kg, s.reps, !!s.warmup])).toEqual([
    ['hack-squat', 20, 6, true], ['hack-squat', 67.5, 7, false],
  ])

  await tap(page, 'Cofnij ostatnią serię')
  await expect(progress(page)).toHaveText('0 z 21')
  expect(await savedSets(page)).toHaveLength(1)

  // notatka zostaje, także gdy zaraz po wpisaniu tapnie się przycisk serii
  await kgField(page).fill('60')
  await page.getByLabel('Notatka').fill('suwnica zajęta')
  await tap(page, 'Zaczynam serię')
  await expect(main(page)).toHaveText('Seria zrobiona')
  await page.reload()
  await tap(page, 'Pokaż wszystko')
  await expect(page.getByLabel('Notatka')).toHaveValue('suwnica zajęta')
  await expect(main(page)).toHaveText('Seria zrobiona')
})

test('kafel serii: poprawka zapisanej w przerwie, plan następnych, „Popraw” po ostatniej serii ćwiczenia', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('100')
  await doSet(page)
  const editor = page.getByRole('region', { name: /^Popraw: / })
  const saved = async () => (await savedSets(page)).map((s) => [s.exercise, s.kg, s.reps])

  // seria 1 jest zapisana, trwa przerwa: kg i powtórzenia zmieniają się od razu, a cel serii 2 idzie za nimi
  await tile(page, 1).click()
  await expect(editor.getByRole('heading')).toHaveText('Seria 1, Wypychanie nóg na suwnicy')
  await editor.getByLabel('Ciężar w kg').fill('')
  await expect.poll(saved).toEqual([['suwnica', 100, 6]]) // puste pole niczego nie psuje
  await editor.getByLabel('Ciężar w kg').fill('92,5')
  await button(page, 'Powtórzenia +1').click()
  await button(page, 'Powtórzenia +1').click()
  await expect.poll(saved).toEqual([['suwnica', 92.5, 8]])
  await expect(today(page)).toHaveText(['92,5×8', '92,5×8', '92,5×8'])
  await expect(page.locator('.status dd').nth(1)).toHaveText('740 kg')
  await expect(page.getByRole('timer')).toHaveText(/2:5\d/) // przerwa biegnie dalej
  await checkScreen(page)
  await button(page, 'Gotowe').click()
  await expect(editor).toBeHidden()

  // seria 3 dopiero będzie: wpisany plan czeka na nią, także po zamknięciu aplikacji
  await tile(page, 3).click()
  await button(page, 'Ciężar −5').click()
  await tile(page, 3).click() // drugie tapnięcie zamyka
  await expect(editor).toBeHidden()
  await expect(today(page)).toHaveText(['92,5×8', '92,5×8', '87,5×8'])
  await page.reload()
  await expect(today(page)).toHaveText(['92,5×8', '92,5×8', '87,5×8'])
  await tap(page, 'Pomiń przerwę')
  await doSet(page)
  await tap(page, 'Pomiń przerwę')
  await expect(page.locator('.target')).toHaveText('87,5kg× 8')
  await doSet(page)

  // po ostatniej serii na ekranie jest już następne ćwiczenie, a poprzednią serię nadal można poprawić
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText('Wyciskanie hantli, ławka skos 30°')
  await tap(page, 'Popraw')
  await expect(editor.getByRole('heading')).toHaveText('Seria 3, Wypychanie nóg na suwnicy')
  await button(page, 'Powtórzenia −1').click()
  await expect.poll(saved).toEqual([['suwnica', 92.5, 8], ['suwnica', 92.5, 8], ['suwnica', 87.5, 7]])
  await expect(page.getByText('Zapisane: 87,5 kg × 7')).toBeVisible()
  await tap(page, 'Pomiń przerwę')
  await expect(editor).toBeHidden()
})

test('zajęta maszyna: ćwiczenie poza kolejką, superseria w całości, powrót do pominiętego', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  const heading = panel(page).getByRole('heading', { level: 1 })
  const now = (name: string) => tap(page, `Zrób teraz: ${name}`)
  await expect(button(page, 'Zrób teraz: Wypychanie nóg na suwnicy')).toBeHidden() // to ćwiczenie już trwa
  await kgField(page).fill('100')
  await doSet(page)

  // w trakcie przerwy: timer biegnie dalej, a po nim jest wybrane ćwiczenie
  await now('Uginanie nóg siedząc')
  await expect(heading).toHaveText('Uginanie nóg siedząc')
  await expect(heading).toBeInViewport()
  await expect(page.getByRole('timer')).toHaveText(/2:5\d/)
  await checkScreen(page)
  await page.reload()
  await expect(heading).toHaveText('Uginanie nóg siedząc') // zamknięcie aplikacji nie zmienia kolejności
  await tap(page, 'Pomiń przerwę')
  await kgField(page).fill('40')
  await tap(page, 'Zaczynam serię')

  // w trakcie serii: rozpoczęta seria się nie zapisuje; z pary zaczyna się od pierwszego
  await tap(page, 'Pokaż wszystko')
  await now('Ab wheel rollout')
  await expect(heading).toHaveText('Wznosy bokiem')
  await expect(main(page)).toHaveText('Zaczynam serię')
  expect(await savedSets(page)).toHaveLength(1)
  for (let i = 0; i < 6; i++) {
    await expect(heading).toHaveText(i % 2 ? 'Ab wheel rollout' : 'Wznosy bokiem')
    if (await kgField(page).count()) await kgField(page).fill('9')
    await doSet(page)
    if (i % 2) await tap(page, 'Pomiń przerwę')
  }
  await expect(heading).toHaveText('Wypychanie nóg na suwnicy') // samo wraca do pominiętego
  await expect(page.getByText('Seria 2 z 3 · RIR 2')).toBeVisible()
  await expect(progress(page)).toHaveText('7 z 21')
  await checkScreen(page)
})

test('trening zakończony bez serii nie zostawia śladu', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await finish(page)
  await expect(next(page)).toHaveText('Trening A')
  await expect(page.getByText(/Ostatnio:/)).toBeHidden()
})

test('ostrzeżenie, gdy od treningu A minęło mniej niż 48 h', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('40')
  await doSet(page)
  await finish(page)
  await expect(page.getByText(/mniej niż 48 h temu/)).toBeVisible()
  await page.clock.fastForward('49:00:00')
  await page.reload()
  await expect(button(page, 'Zacznij Trening B')).toBeVisible()
  await expect(page.getByText(/mniej niż 48 h temu/)).toBeHidden()
})

test('nowa wersja włącza się sama na ekranie startu, ale nie w treningu ani na innych ekranach', async ({ page }) => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload() // od teraz stroną steruje zapisana wersja
  await expect(next(page)).toBeVisible()
  await page.evaluate(() => { document.title = 'stara' })
  const comeBack = () => page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
  const stays = async () => { await comeBack(); await page.waitForTimeout(500); await expect(page).toHaveTitle('stara') }

  await stays() // nie ma nowej wersji
  await start(page, 'Zacznij Trening A')
  await page.evaluate(() => { navigator.serviceWorker.dispatchEvent(new Event('controllerchange')) }) // nowa wersja pobrana
  await stays()
  await kgField(page).fill('40')
  await doSet(page)
  await tap(page, 'Pomiń przerwę')
  await stays()
  await finish(page)
  await open(page, 'Waga')
  await stays()
  await open(page, 'Trening')
  await expect(page).toHaveTitle('stara') // samo przejście nie wystarcza, dopiero powrót do aplikacji
  await tap(page, 'Dodaj bieg lub boks')
  await stays() // wpisywany bieg nie może zniknąć
  await tap(page, 'Zamknij')
  await tap(page, 'Dodaj wagę, bieg lub boks')
  await stays() // panel „+” też czeka
  await tap(page, 'Zamknij')
  await comeBack()
  await expect(page).toHaveTitle('Siłka')
  await expect(page.getByText(/Ostatnio: Trening A/)).toBeVisible()
})

test('działa bez internetu: otwarcie, seria i zakończony trening, a po powrocie sieci wszystko zostaje', async ({ page }) => {
  // własny serwer, który naprawdę znika: tryb offline z Playwrighta nie działa w WebKit
  const types: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webmanifest: 'application/manifest+json' }
  const server = createServer((request, response) => {
    const path = `dist/${request.url!.replace('/silka/', '') || 'index.html'}`
    if (!existsSync(path)) return response.writeHead(404).end()
    response.writeHead(200, { 'content-type': types[path.split('.').at(-1)!] }).end(readFileSync(path))
  })
  await new Promise<void>((ok) => { server.listen(0, ok) })
  const { port } = server.address() as AddressInfo
  await page.goto(`http://localhost:${port}/silka/`)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect(next(page)).toHaveText('Trening A')
  server.closeAllConnections()
  await new Promise((ok) => { server.close(ok) })

  await page.reload()
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('40')
  await doSet(page)
  await page.reload()
  await expect(progress(page)).toHaveText('1 z 21')
  await finish(page)
  await page.reload()
  await expect(next(page)).toHaveText('Trening B')

  await new Promise<void>((ok) => { server.listen(port, ok) })
  await page.reload()
  await expect(next(page)).toHaveText('Trening B')
  expect(await savedSets(page)).toHaveLength(1)
  server.closeAllConnections()
  server.close()
})

test('wolny zapis: ponowne tapnięcie nie dubluje serii, a „Zakończ trening” jej nie gubi', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('50')
  await tap(page, 'Zaczynam serię')
  await expect(button(page, 'Seria zrobiona')).toBeVisible() // początek serii już zapisany
  // drugie tapnięcie już po blokadzie 0,6 s, ale jeszcze przed końcem zapisu
  await page.evaluate(() => {
    const seria = document.querySelector<HTMLElement>('.dock .main')!, now = Date.now
    seria.click()
    Date.now = () => now() + 700
    seria.click()
    Date.now = now
  })
  await page.clock.runFor(1500)
  await tap(page, 'Pomiń przerwę')
  await expect(button(page, 'Zaczynam serię')).toBeVisible()
  expect(await savedSets(page)).toHaveLength(1)
  await finish(page)

  await start(page, 'Zacznij Trening B')
  await kgField(page).fill('60')
  await tap(page, 'Zaczynam serię')
  await expect(button(page, 'Seria zrobiona')).toBeVisible()
  await tap(page, 'Pokaż wszystko')
  await tap(page, 'Zakończ trening')
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('.dock .main')!.click()
    const koniec = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Tapnij jeszcze raz, aby zakończyć')!
    koniec.click()
  })
  await expect(next(page)).toHaveText('Trening A') // B się odbył, bo ma serię
  expect((await savedSets(page)).map((s) => s.kg)).toEqual([50, 60])
  expect(await stored(page, 'workouts')).toHaveLength(2)
})

test('zerwane połączenie z bazą (iPhone po długim uśpieniu): następny zapis się udaje', async ({ page }) => {
  await page.addInitScript(() => {
    const transaction = IDBDatabase.prototype.transaction
    IDBDatabase.prototype.transaction = function (...args) { Object.assign(window, { baza: this }); return transaction.apply(this, args) }
  })
  await page.reload()
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('50')
  await page.evaluate(() => {
    const { baza } = window as unknown as { baza: IDBDatabase }
    baza.close()
    baza.dispatchEvent(new Event('close'))
  })
  await doSet(page)
  await expect(progress(page)).toHaveText('1 z 21')
  await expect(page.getByText('Nie udało się zapisać')).toBeHidden()
  expect(await savedSets(page)).toHaveLength(1)
})

test('manifest i ikona są dostępne', async ({ request }) => {
  const manifest = await (await request.get('manifest.webmanifest')).json()
  expect(manifest.name).toBe('Siłka')
  expect(manifest.display).toBe('standalone')
  expect((await request.get('apple-touch-icon.png')).ok()).toBe(true)
})

const seed = async (page: Page, workouts: object[], sets: object[], weighings: object[] = [], settings: object = {}) => {
  await expect(button(page, 'Zacznij Trening A')).toBeVisible() // baza już istnieje
  await page.evaluate((data) => new Promise<void>((resolve) => {
    indexedDB.open('silka').onsuccess = (open) => {
      const tx = (open.target as IDBOpenDBRequest).result.transaction(['workouts', 'sets', 'weighings', 'settings'], 'readwrite')
      data.workouts.forEach((w) => tx.objectStore('workouts').add(w))
      data.sets.forEach((s) => tx.objectStore('sets').add(s))
      data.weighings.forEach((w) => tx.objectStore('weighings').add(w))
      tx.objectStore('settings').put(data.settings, 'app')
      tx.oncomplete = () => resolve()
    }
  }), { workouts, sets, weighings, settings })
  await page.reload()
}
const stored = <T>(page: Page, store: 'workouts' | 'weighings' | 'activities') =>
  page.evaluate((name) => new Promise<unknown[]>((resolve) => {
    indexedDB.open('silka').onsuccess = (open) => {
      const request = (open.target as IDBOpenDBRequest).result.transaction(name).objectStore(name).getAll()
      request.onsuccess = () => resolve(request.result)
    }
  }), store) as Promise<T[]>
type Weighing = { date: string; kg: number }
const at = (day: number) => new Date(2027, 1, day, 18).getTime() // luty 2027
const twoWorkouts = (page: Page) => seed(page,
  [{ id: 'w1', plan: 'A', start: at(1), end: at(1) + 1, swaps: {} }, { id: 'w2', plan: 'A', start: at(8), end: at(8) + 1, swaps: {} }],
  [
    { workout: 'w1', item: 'A1', number: 1, exercise: 'suwnica', kg: 100, reps: 8, time: at(1) },
    { workout: 'w2', item: 'A1', number: 1, exercise: 'suwnica', kg: 105, reps: 6, time: at(8) },
    { workout: 'w2', item: 'A1', number: 2, exercise: 'suwnica', kg: 105, reps: 7, time: at(8) + 1 },
  ])

test('historia: wykres, rekord, poprawka i usunięcie przeliczają wszystko', async ({ page }) => {
  await twoWorkouts(page)
  await open(page, 'Historia')
  const caption = panel(page).locator('figcaption b')
  const [oneRm, top, volume] = ['Szacowane 1RM', 'Największy ciężar', 'Najlepsza objętość'].map((name) => panel(page).getByRole('button', { name }))
  // 105 × (1 + 7/30) = 129,5; 105 × 6 + 105 × 7 = 1365
  await expect(oneRm).toContainText('129,5 kg')
  await expect(caption).toHaveText('129,5 kg, 8 lutego')
  await volume.click()
  await expect(caption).toHaveText('1365 kg, 8 lutego')
  await top.click()
  await expect(caption).toHaveText('105 kg × 7, 8 lutego')
  await expect(page.getByText('Rekord: 105 kg × 7, 8 lutego')).toBeVisible()
  const chart = panel(page).getByRole('slider', { name: 'Wykres postępu' })
  await chart.click({ position: { x: 60, y: 20 } }) // lewa strona wykresu, z dala od punktu: wybiera najbliższy
  await expect(caption).toHaveText('100 kg × 8, 1 lutego')
  await chart.press('ArrowRight')
  await expect(caption).toHaveText('105 kg × 7, 8 lutego')
  await checkScreen(page)

  await page.getByText('8 lutego · Trening Aserie: 2 · 1365 kg').click()
  await page.getByLabel('S2 kg').fill('120')
  await expect(page.getByText('Rekord: 120 kg × 7, 8 lutego')).toBeVisible()
  await checkScreen(page)
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)

  await panel(page).getByRole('button', { name: 'Usuń', exact: true }).first().click()
  await page.getByRole('button', { name: 'Na pewno?' }).click()
  await expect(page.getByText('8 lutego · Trening Aserie: 1 · 840 kg')).toBeVisible()

  await button(page, 'Usuń ten trening').first().click()
  expect(await savedSets(page)).toHaveLength(2) // jedno tapnięcie nie usuwa
  await button(page, 'Tapnij jeszcze raz: usuń na stałe').click()
  await expect(page.getByText(/8 lutego · Trening A/)).toBeHidden()
  await expect.poll(async () => (await savedSets(page)).map((s) => s.kg)).toEqual([100])
  await expect(page.getByText('Rekord: 100 kg × 8, 1 lutego')).toBeVisible()
  await page.clock.runFor(700)
  await open(page, 'Trening')
  await start(page, 'Zacznij Trening A') // po usunięciu cel liczy się z tego, co zostało
  await expect(before(page)).toHaveText(['było 100×8'])
})

test('podsumowanie w Historii i statystyki: rekord, porównanie, zmiana z 30 dni, pusty okres', async ({ page }) => {
  const january = new Date(2027, 0, 5, 18).getTime() // 55 dni przed dniem testu, w poprzednich 30 dniach
  const set = (workout: string, item: string, number: number, exercise: string, kg: number, reps: number, time: number) => ({ workout, item, number, exercise, kg, reps, time })
  await seed(page, [['w0', january], ['w1', at(1)], ['w2', at(8)]].map(([id, start]) => ({ id, plan: 'A', start, end: (start as number) + 9_000_000, swaps: {} })), [
    set('w0', 'A1', 1, 'suwnica', 100, 8, january), set('w0', 'A3', 1, 'podciaganie', 0, 6, january + 1), set('w0', 'A5', 1, 'wznosy', 9, 12, january + 2),
    set('w1', 'A1', 1, 'suwnica', 100, 9, at(1)), set('w1', 'A3', 1, 'podciaganie', 0, 8, at(1) + 1),
    set('w2', 'A1', 1, 'suwnica', 100, 9, at(8)), set('w2', 'A1', 2, 'suwnica', 100, 8, at(8) + 1), set('w2', 'A3', 1, 'podciaganie', 5, 6, at(8) + 50 * 60_000),
  ])
  await open(page, 'Historia')
  const tiles = panel(page).getByRole('group', { name: 'Co pokazać na wykresie' }).getByRole('button')
  await button(page, 'Wypychanie nóg na suwnicy').click()
  // 1RM: 130 wobec 126,5; ciężar bez zmian; objętość 1700 wobec 800
  await expect(tiles).toHaveText(['Szacowane 1RM130 kg+3%', 'Największy ciężar100 kgutrzymane', 'Najlepsza objętość1700 kg+113%'])
  await button(page, 'Podciąganie chwytem neutralnym').click()
  await expect(tiles).toHaveText(['Największy ciężar5 kg', 'Suma powtórzeń8 powt.+33%']) // bez 1RM: nie znamy masy ciała
  await button(page, 'Wznosy bokiem').click()
  await expect(panel(page).locator('figcaption b')).toHaveText('12,5 kg, 5 stycznia')
  await button(page, '30 dni').click()
  await expect(page.getByText('Brak treningów z tym ćwiczeniem w tym okresie.')).toBeVisible()
  await checkScreen(page)
  await button(page, 'Wszystko').click()
  await expect(panel(page).locator('figcaption b')).toHaveText('12,5 kg, 5 stycznia')

  await page.getByText('8 lutego · Trening A').click()
  await expect(panel(page).locator('.figures dd')).toHaveText(['50 min', '1730 kg', '3']) // czas do ostatniej serii
  await expect(page.getByText('Objętość o 92% większa niż 1 lutego')).toBeVisible()
  const records = page.getByRole('region', { name: 'Nowe rekordy' })
  await expect(records.getByRole('listitem')).toHaveText(['Podciąganie chwytem neutralnym5 kg × 6było 8 powt.'])
  await expect(page.getByRole('region', { name: 'Ćwiczenia w treningu' }).getByRole('listitem')).toHaveText(['Wypychanie nóg na suwnicylepiej100×9, 100×8', 'Podciąganie chwytem neutralnymlepiej5×6'])
  await page.getByText('5 stycznia · Trening A').click() // pierwszy trening: bez rekordów i bez oceny
  await expect(records).toHaveCount(1)
  await expect(page.getByRole('region', { name: 'Ćwiczenia w treningu' }).last().getByRole('listitem')).toHaveText(['Wypychanie nóg na suwnicy100×8', 'Podciąganie chwytem neutralnym6 powt.', 'Wznosy bokiem9×12'])
  await checkScreen(page)
})

test('starsza baza na telefonie rozszerza się bez utraty danych', async ({ page }) => {
  // strona bez aplikacji: tworzymy bazę w wersji 1, jak ma ją telefon po E5
  await page.goto('manifest.webmanifest')
  await page.evaluate(() => new Promise<void>((resolve) => {
    indexedDB.deleteDatabase('silka').onsuccess = () => {
      const open = indexedDB.open('silka', 1)
      open.onupgradeneeded = () => {
        open.result.createObjectStore('workouts', { keyPath: 'id' }).add({ id: 'stary', plan: 'A', start: 1, end: 2, swaps: {} })
        open.result.createObjectStore('sets', { keyPath: 'id', autoIncrement: true }).add({ workout: 'stary', item: 'A1', number: 1, exercise: 'suwnica', kg: 90, reps: 8, time: 1 })
      }
      open.onsuccess = () => { open.result.close(); resolve() }
    }
  }))
  await page.goto('./')
  await expect(next(page)).toHaveText('Trening B')
  expect((await savedSets(page)).map((s) => s.kg)).toEqual([90])
})

test('baza sprzed biegu i boksu rozszerza się bez utraty danych', async ({ page }) => {
  await page.goto('manifest.webmanifest')
  await page.evaluate(() => new Promise<void>((resolve) => {
    indexedDB.deleteDatabase('silka').onsuccess = () => {
      const open = indexedDB.open('silka', 2) // wersja z telefonu przed „Moim tygodniem”
      open.onupgradeneeded = () => {
        const d = open.result
        d.createObjectStore('workouts', { keyPath: 'id' }).add({ id: 'stary', plan: 'B', start: 1, end: 2, swaps: {} })
        d.createObjectStore('sets', { keyPath: 'id', autoIncrement: true }).add({ workout: 'stary', item: 'B1', number: 1, exercise: 'rdl', kg: 90, reps: 8, time: 1 })
        d.createObjectStore('weighings', { keyPath: 'date' }).add({ date: '2027-02-01', kg: 80 })
        d.createObjectStore('settings').add({ steps: { suwnica: 2.5 }, lastExport: 5 }, 'app')
      }
      open.onsuccess = () => { open.result.close(); resolve() }
    }
  }))
  await page.goto('./')
  await expect(next(page)).toHaveText('Trening A')
  expect((await savedSets(page)).map((s) => s.kg)).toEqual([90])
  expect(await stored(page, 'weighings')).toEqual([{ date: '2027-02-01', kg: 80 }])
  await tap(page, 'Dodaj bieg lub boks')
  await tap(page, 'Dodaj boks')
  await expect.poll(() => stored(page, 'activities')).toEqual([{ id: 1, date: '2027-03-01', kind: 'boks' }])
  await open(page, 'Ustawienia')
  await expect(page.getByText('Jeszcze nie było kopii.')).toBeHidden() // ustawienia zostały
})

test('kalendarz: siłownia, bieg i boks, zasady z planu, usuwanie i kopia', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined })) // w teście pobieramy plik
  const day = (name: string) => page.getByRole('group', { name: 'Dni miesiąca' }).getByRole('button', { name: new RegExp(`^${name}`) })
  const form = page.getByRole('region', { name: 'Bieg i boks' })
  const addRun = async (km: string, hard = false) => {
    await tap(page, 'Dodaj bieg')
    if (hard) await tap(page, 'Długi lub szybki')
    await page.getByLabel('Kilometry').fill(km)
    await tap(page, 'Zapisz bieg')
    await expect(form).toBeHidden()
  }
  // Trening A dziś (poniedziałek, 1 marca) do 18:00
  const now = new Date('2027-03-01T18:00:00').getTime()
  await seed(page, [{ id: 'w', plan: 'A', start: now - 3_600_000, end: now, swaps: {} }], [{ workout: 'w', item: 'A1', number: 1, exercise: 'suwnica', kg: 60, reps: 8, time: now - 1000 }])
  await expect(day('1 marca, Trening A')).toBeVisible()
  await checkScreen(page)

  // bez kilometrów się nie zapisze
  await day('3 marca').click()
  await tap(page, 'Dodaj bieg')
  await tap(page, 'Zapisz bieg')
  await expect(page.getByRole('alert')).toHaveText('Wpisz liczbę kilometrów.')
  await checkScreen(page)
  await page.getByLabel('Kilometry').fill('8,5')
  await tap(page, 'Zapisz bieg')
  await expect(day('3 marca, Bieg spokojny, 8,5')).toBeVisible()
  await expect(page.getByText(/za blisko siłowni/)).toBeHidden()

  await day('2 marca').click()
  await addRun('14', true)
  await expect(page.getByText(/Bieg 2 marca jest za blisko siłowni/)).toBeVisible()
  await day('2 marca').click()
  await button(page, 'Dodaj boks').dblclick() // drugie szybkie tapnięcie nic nie dodaje
  await expect(page.getByText('Boks najwcześniej 2 marca o 18:00, czyli 24 h po Treningu A.')).toBeVisible()
  await day('6 marca').click()
  await addRun('8')
  await expect(page.getByText('W tym tygodniu 30,5 km biegu. Plan: najwyżej 30 km.')).toBeVisible()
  expect(await stored(page, 'activities')).toHaveLength(4)
  await page.reload()
  await expect(page.getByText('30,5 z maks. 30 km')).toBeVisible()

  // kopia → usunięcie → przywrócenie
  await open(page, 'Ustawienia')
  const download = page.waitForEvent('download')
  await tap(page, 'Zapisz kopię')
  const path = await (await download).path()
  const before = await stored(page, 'activities')
  await open(page, 'Trening')
  await day('2 marca').click()
  await form.getByRole('listitem').filter({ hasText: 'długi lub szybki' }).getByRole('button').click()
  await button(page, 'Na pewno?').click()
  await expect(page.getByText(/za blisko siłowni|najwyżej 30 km/)).toHaveCount(0)
  await expect(day('2 marca, Boks')).toBeVisible()
  await open(page, 'Ustawienia')
  await page.getByLabel('Przywróć z pliku kopii').setInputFiles(path)
  await expect(page.getByText('W pliku: treningi 1, serie 1, ważenia 0, bieg i boks 4.')).toBeVisible()
  await tap(page, 'Przywróć tę kopię')
  await tap(page, 'Tapnij jeszcze raz: zastąp dane')
  await expect.poll(() => stored(page, 'activities')).toEqual(before)
})

test('bieg z niedzieli wpisany w poniedziałek ostrzega przed siłownią', async ({ page }) => {
  await tap(page, 'Dodaj bieg lub boks')
  await tap(page, 'Poprzedni miesiąc') // zamyka dzisiejszy dzień
  await expect(page.getByRole('heading', { name: 'luty 2027' })).toBeVisible()
  await page.getByRole('button', { name: /^28 lutego/ }).click()
  await tap(page, 'Dodaj bieg')
  await tap(page, 'Długi lub szybki')
  await page.getByLabel('Kilometry').fill('14')
  await tap(page, 'Zapisz bieg')
  await expect(page.getByRole('button', { name: /^28 lutego, Bieg długi lub szybki, 14/ })).toBeVisible()
  await expect(page.getByText('Wczoraj był długi lub szybki bieg. Plan: siłownia najwcześniej jutro.')).toBeVisible()
  await expect(page.getByText(/z maks. 30 km/)).toBeHidden() // to poprzedni tydzień
  await page.clock.fastForward('24:00:00')
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')) })
  await expect(page.getByText(/Wczoraj był/)).toBeHidden()
})

test('waga: średnia tygodniowa, tempo i usuwanie', async ({ page }) => {
  await open(page, 'Waga')
  await checkScreen(page)
  await tap(page, 'Zapisz wagę')
  await expect(page.getByRole('alert')).toHaveText('Wpisz wagę w kg.')
  // dwa tygodnie lutego 2027 (1.02 to poniedziałek): średnie 80 i 79,5
  for (const [date, kg] of [['2027-02-01', '80,2'], ['2027-02-02', '80'], ['2027-02-03', '79,8'], ['2027-02-08', '79,6'], ['2027-02-09', '79,5'], ['2027-02-10', '79,4']]) {
    await page.getByLabel('Waga w kg').fill(kg)
    await page.getByLabel('Dzień', { exact: true }).fill(date)
    await tap(page, 'Zapisz wagę')
  }
  await expect(panel(page).locator('figcaption b')).toHaveText('79,5 kg, tydzień od 8 lutego')
  await expect(page.getByText('Tempo: −0,5 kg na tydzień.')).toBeVisible()
  await checkScreen(page)
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)
  await panel(page).getByRole('button', { name: 'Usuń', exact: true }).first().click()
  await button(page, 'Na pewno?').click()
  await expect(page.getByText('Tempo:')).toBeHidden() // tydzień z 2 pomiarami nie ma średniej
})

test('redukcja: włączana ręcznie, sygnał spadku ciężaru na starcie i na ekranie fazy', async ({ page }) => {
  // tydzień 15–21.02 wyjściowy, dwa kolejne niżej; „dziś” to 1.03
  const sets = [[15, 100, 80], [22, 95, 75], [29, 95, 75]].flatMap(([d, legs, rdl], i) => [
    { workout: `w${i}`, item: 'A1', number: 1, exercise: 'suwnica', kg: legs, reps: 8, time: at(d) },
    { workout: `w${i}`, item: 'B1', number: 1, exercise: 'rdl', kg: rdl, reps: 8, time: at(d) + 1 },
  ])
  await seed(page, [15, 22, 29].map((d, i) => ({ id: `w${i}`, plan: 'B', start: at(d), end: at(d) + 1, swaps: {} })), sets)
  await expect(panel(page).getByText(/dodaj 200–300 kcal/)).toBeHidden() // faza wyłączona
  await open(page, 'Waga')
  await page.getByLabel('Faza').selectOption('redukcja')
  await page.getByLabel('Start fazy').fill('2027-01-18')
  await expect(page.getByText('Tydzień 7')).toBeVisible()
  await expect(panel(page).getByText(/dodaj 200–300 kcal/)).toBeVisible()
  await checkScreen(page)
  await tap(page, 'Zrobiłem deload w tym tygodniu')
  await expect(page.getByText(/Deload .*jeszcze nie/)).toBeVisible()
  await open(page, 'Trening')
  await expect(panel(page).getByText(/dodaj 200–300 kcal/)).toBeVisible()
  await expect(page.getByText(/nie było kopii danych/)).toBeVisible()
})

test('deload: o serię mniej, ten sam ciężar, a po 7 dniach cele z ostatniego zwykłego treningu', async ({ page }) => {
  await twoWorkouts(page)
  await open(page, 'Waga')
  await tap(page, 'Zacznij tydzień deloadu') // działa też bez włączonej fazy
  await expect(page.getByText('Trwa do 7 marca.')).toBeVisible()
  await checkScreen(page)
  await tap(page, 'Wyłącz deload')
  await tap(page, 'Tapnij jeszcze raz: wyłącz deload')
  await tap(page, 'Zacznij tydzień deloadu')

  await open(page, 'Trening')
  await expect(page.getByText('Tydzień deloadu do 7 marca')).toBeVisible()
  await checkScreen(page)
  await start(page, 'Zacznij Trening A')
  await expect(page.getByText('Trening A · deload · A1')).toBeVisible()
  await expect(progress(page)).toHaveText('0 z 14')
  await expect(page.getByText('Seria 1 z 2 · RIR 2')).toBeVisible()
  await expect(before(page)).toHaveText(['było 105×6', 'było 105×7'])
  await expect(today(page)).toHaveText(['105×6', '105×7']) // to samo co ostatnio
  await expect(page.getByRole('button', { name: /^Dołóż/ })).toBeHidden()
  await checkScreen(page)
  await doSet(page)
  await finish(page)
  await open(page, 'Historia')
  await page.getByText('Trening A · deload').click()
  await expect(page.getByText('Tydzień deloadu: bez porównania z poprzednim treningiem.')).toBeVisible()
  await expect(page.getByText(/Objętość o/)).toBeHidden()
  await checkScreen(page)

  await page.clock.setSystemTime(new Date('2027-03-08T18:00:00'))
  await page.reload()
  await expect(page.getByText(/Tydzień deloadu do/)).toBeHidden()
  await start(page, 'Zacznij Trening A')
  await expect(progress(page)).toHaveText('0 z 21')
  await expect(before(page)).toHaveText(['było 105×6', 'było 105×7'])
  await expect(button(page, 'Dołóż: 110 kg')).toBeVisible()
})

test('kopia: zapis → skasowanie danych → przywrócenie daje to samo; zły plik nic nie zmienia', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined })) // w teście pobieramy plik
  await twoWorkouts(page)
  const before = await savedSets(page)
  await open(page, 'Ustawienia')
  await checkScreen(page)
  const download = page.waitForEvent('download')
  await tap(page, 'Zapisz kopię')
  const path = await (await download).path()
  await expect(page.getByText('Ostatnia kopia: 1 marca.')).toBeVisible()

  await open(page, 'Trening')
  await open(page, 'Historia')
  for (const name of ['8 lutego', '1 lutego']) {
    await page.getByText(new RegExp(`^${name} · Trening A`)).click()
    await page.getByRole('group').filter({ hasText: name }).getByRole('button', { name: 'Usuń ten trening' }).click()
    await button(page, 'Tapnij jeszcze raz: usuń na stałe').click()
    await expect(page.getByText(new RegExp(`^${name} · Trening A`))).toBeHidden()
  }
  expect(await savedSets(page)).toHaveLength(0)
  await open(page, 'Trening')
  await open(page, 'Ustawienia')

  await page.getByLabel('Przywróć z pliku kopii').setInputFiles({ name: 'zly.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"silka"}') })
  await expect(panel(page).getByRole('status')).toHaveText('To nie jest poprawna kopia Siłki.')
  await page.getByLabel('Przywróć z pliku kopii').setInputFiles(path)
  await expect(page.getByText('W pliku: treningi 2, serie 3, ważenia 0, bieg i boks 0.')).toBeVisible()
  await tap(page, 'Przywróć tę kopię')
  await tap(page, 'Tapnij jeszcze raz: zastąp dane')
  await expect(page.getByText('Przywrócono dane z kopii.')).toBeVisible()
  await expect.poll(() => savedSets(page)).toEqual(before)
})

test('kopia raz w tygodniu: okno zapisu otwiera się po treningu, anulowane wraca, wyłączone milczy', async ({ page }) => {
  // udawane okno iPhone'a: zapamiętuje pliki, a pierwsze użytkownik anuluje
  await page.addInitScript(() => {
    const files: File[] = []
    Object.assign(window, { shared: () => Promise.all(files.map(async (f) => ({ name: f.name, text: await f.text() }))) })
    Object.defineProperty(navigator, 'canShare', { value: () => true })
    Object.defineProperty(navigator, 'share', { value: async (data: { files: File[] }) => {
      if (!navigator.userActivation.isActive) throw new DOMException('', 'NotAllowedError')
      if (files.push(...data.files) === 1) throw new DOMException('', 'AbortError')
    } })
  })
  const shared = () => page.evaluate(() => (window as unknown as { shared: () => Promise<{ name: string; text: string }[]> }).shared())
  await page.reload()
  await twoWorkouts(page)
  const train = async (name: string, kg: string) => {
    await start(page, name)
    await kgField(page).or(button(page, 'Inny wynik')).first().waitFor()
    if (await kgField(page).count()) await kgField(page).fill(kg)
    await doSet(page)
    await finish(page)
    await expect(next(page)).toBeVisible()
  }
  const reminder = page.getByText(/nie było kopii danych/)

  await train('Zacznij Trening A', '100')
  await expect.poll(async () => (await shared()).length).toBe(1)
  await expect(reminder).toBeVisible() // anulowane: kopii nie ma
  await train('Zacznij Trening B', '80')
  await expect(reminder).toBeHidden()
  const [, saved] = await shared()
  expect(saved.name).toBe('silka-kopia-2027-03-01.json')
  const copy = JSON.parse(saved.text)
  expect(copy.sets).toHaveLength(5)
  expect(copy.workouts.map((w: { end?: number }) => typeof w.end)).toEqual(Array(4).fill('number')) // z właśnie zakończonym treningiem
  await train('Zacznij Trening A', '100')
  expect(await shared()).toHaveLength(2) // w tym tygodniu już jest

  await open(page, 'Ustawienia')
  const weekly = page.getByLabel(/Raz w tygodniu po treningu/)
  await weekly.click() // zaznaczenie zmienia się dopiero po zapisie
  await expect(weekly).not.toBeChecked()
  await checkScreen(page)
  await page.clock.setSystemTime(new Date('2027-03-09T18:00:00'))
  await page.reload()
  await train('Zacznij Trening B', '80')
  expect(await shared()).toHaveLength(0) // strona wczytana od nowa liczy od zera
  await expect(reminder).toBeVisible()
})

test('własny skok zmienia propozycję „Dołóż”', async ({ page }) => {
  await twoWorkouts(page)
  await open(page, 'Ustawienia')
  await panel(page).getByLabel('Wypychanie nóg na suwnicy').fill('2,5')
  await page.clock.runFor(700)
  await open(page, 'Trening')
  await start(page, 'Zacznij Trening A')
  await expect(button(page, 'Dołóż: 107,5 kg')).toBeVisible()
})

test('edytor planu: serie i przerwa działają w treningu, limit 7 ćwiczeń, powrót do PDF', async ({ page }) => {
  await open(page, 'Plan')
  await expect(page.getByText('Masz 7 ćwiczeń, to limit.')).toBeVisible()
  await checkScreen(page)
  const a1 = page.getByRole('region', { name: 'A1 Wypychanie nóg na suwnicy' })
  await expect(a1.getByLabel('Serie')).toBeHidden() // zwinięte
  await a1.locator('summary').click()
  await a1.getByLabel('Serie').selectOption('2')
  await a1.getByLabel('Przerwa (od niej liczy timer)').selectOption('120')
  await expect(page.getByText('Ten trening różni się od planu z PDF.')).toBeVisible()
  await checkScreen(page)
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)

  const a6 = page.getByRole('region', { name: 'A6 Ab wheel rollout' })
  await a6.locator('summary').click()
  await a6.getByRole('button', { name: 'Usuń z planu' }).click()
  await button(page, 'Tapnij jeszcze raz: usuń z planu').click()
  await expect(page.getByText(/superseria z A/)).toHaveCount(0)
  await page.getByRole('combobox', { name: 'Dodaj ćwiczenie' }).selectOption({ label: 'Hack squat' })
  await tap(page, 'Dodaj na koniec')
  await expect(page.getByRole('region', { name: 'A7 Hack squat' })).toBeVisible()
  await expect(page.getByText('Masz 7 ćwiczeń, to limit.')).toBeVisible()

  await page.reload()
  await start(page, 'Zacznij Trening A')
  await expect(page.getByText('Seria 1 z 2 · RIR 2')).toBeVisible()
  await expect(progress(page)).toHaveText('0 z 20')
  await kgField(page).fill('50')
  await doSet(page)
  await expect(page.getByRole('timer')).toHaveText(/(2:00|1:59)/)
  await tap(page, 'Cofnij ostatnią serię')
  await expect(page.getByRole('timer')).toBeHidden() // cofnięcie zapisane
  await finish(page)

  await open(page, 'Plan')
  await tap(page, 'Przywróć plan z PDF')
  await tap(page, 'Tapnij jeszcze raz: przywróć')
  await expect(page.getByRole('region', { name: 'A6 Ab wheel rollout' })).toBeVisible()
  await a1.locator('summary').click()
  await expect(a1.getByLabel('Serie')).toHaveValue('3')
})

test('edytor planu: kolejność, superseria i własne ćwiczenie działają w treningu i historii', async ({ page }) => {
  await open(page, 'Plan')
  const region = (name: string) => page.getByRole('region', { name })
  // uginanie ramion z miejsca 7 na sam początek
  await region('A7 Uginanie ramion na ławce skośnej').locator('summary').click()
  for (let from = 7; from > 1; from--) {
    await page.locator('details[open]').getByRole('button', { name: 'Wyżej' }).click()
    await expect(page.locator('details[open] summary')).not.toContainText(`A${from} `)
  }
  await expect(region('A1 Uginanie ramion na ławce skośnej')).toBeVisible()
  await tap(page, 'Superseria z następnym')
  await expect(region('A1 Uginanie ramion na ławce skośnej').locator('summary')).toContainText('superseria z A2')

  // własne ćwiczenie w treningu B po zwolnieniu miejsca
  await button(page, 'Trening B').click()
  await region('B7 Wyprost ramion nad głową na wyciągu').locator('summary').click()
  await tap(page, 'Usuń z planu')
  await tap(page, 'Tapnij jeszcze raz: usuń z planu')
  await page.getByText('Własne ćwiczenie', { exact: true }).click()
  const form = page.locator('details').filter({ hasText: 'Własne ćwiczenie' })
  await expect(button(page, 'Dodaj własne')).toBeDisabled()
  await form.getByLabel('Nazwa').fill('Moje spięcia')
  for (const [label, value] of [['Serie', '2'], ['Powt. od', '10'], ['Powt. do', '15'], ['RIR', '1'], ['Skok', '0'], ['Mięsień', 'core'], ['Przerwa', '60']]) {
    await form.getByRole('combobox', { name: label, exact: true }).selectOption(value)
  }
  await checkScreen(page)
  await tap(page, 'Dodaj własne')
  await expect(region('B7 Moje spięcia')).toBeVisible()

  await page.reload()
  await start(page, 'Zacznij Trening A')
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText('Uginanie ramion na ławce skośnej')
  await kgField(page).fill('10')
  await doSet(page) // superseria: od razu drugie ćwiczenie, bez przerwy
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText('Wypychanie nóg na suwnicy')
  await expect(main(page)).toHaveText('Zaczynam serię')
  await finish(page)
  await open(page, 'Plan')
  await expect(region('A1 Uginanie ramion na ławce skośnej')).toBeVisible()
})

test('edytor planu: to samo ćwiczenie nie wejdzie do planu dwa razy, gdy zapis trwa', async ({ page }) => {
  await open(page, 'Plan')
  for (const name of ['A6 Ab wheel rollout', 'A6 Uginanie ramion na ławce skośnej']) {
    const item = page.getByRole('region', { name })
    await item.locator('summary').click()
    await item.getByRole('button', { name: 'Usuń z planu' }).click()
    await item.getByRole('button', { name: 'Tapnij jeszcze raz: usuń z planu' }).click()
    await expect(item).toBeHidden()
  }
  await page.evaluate(async () => {
    const select = [...document.querySelectorAll('label')].find((l) => l.textContent!.startsWith('Dodaj ćwiczenie'))!.querySelector('select')!
    for (let i = 0; i < 2; i++) {
      select.value = 'hack-squat'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await Promise.resolve()
      ;[...document.querySelectorAll('button')].find((b) => b.textContent === 'Dodaj na koniec')!.click()
      await Promise.resolve()
    }
  })
  await expect(page.getByRole('region', { name: 'A6 Hack squat' })).toBeVisible()
  await tap(page, 'Trening B') // zapis obu tapnięć na pewno się skończył
  await tap(page, 'Trening A')
  await expect(page.getByRole('region', { name: /Hack squat/ })).toHaveCount(1)
})

test('zmiana nazwy ćwiczenia: widać ją w treningu i historii, wyniki zostają, puste pole ją cofa', async ({ page }) => {
  await twoWorkouts(page)
  const before = await savedSets(page)
  await open(page, 'Plan')
  const item = page.locator('details[open]')
  const summary = item.locator('summary')
  await page.getByRole('region', { name: 'A1 Wypychanie nóg na suwnicy' }).locator('summary').click()
  const field = item.getByLabel('Nazwa')
  await expect(field).toHaveValue('Wypychanie nóg na suwnicy')
  await field.fill('Prasa pod oknem')
  await expect(summary).toContainText('A1 Prasa pod oknem')

  // nazwa innego ćwiczenia jest zajęta: zostaje ta sprzed pisania
  await field.blur()
  await field.pressSequentially('X')
  await field.fill('wznosy bokiem')
  await expect(item.getByText('Ćwiczenie o tej nazwie już jest na liście.')).toBeVisible()
  await checkScreen(page)
  await expect(summary).toContainText('A1 Prasa pod oknem')
  await field.blur()
  await expect(field).toHaveValue('Prasa pod oknem')

  await page.reload()
  await open(page, 'Historia')
  await expect(panel(page).getByRole('group', { name: 'Ćwiczenie' }).getByRole('button').first()).toHaveText('Prasa pod oknem')
  await open(page, 'Trening')
  await start(page, 'Zacznij Trening A')
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText('Prasa pod oknem')
  await expect(button(page, 'Dołóż: 110 kg')).toBeVisible() // cel liczony z tej samej historii
  expect(await savedSets(page)).toEqual(before)
  await finish(page) // plan zmienia się tylko poza treningiem

  await open(page, 'Plan')
  await page.getByRole('region', { name: 'A1 Prasa pod oknem' }).locator('summary').click()
  await field.fill('')
  await expect(summary).toContainText('A1 Wypychanie nóg na suwnicy')
  await field.fill('Bardzo długa nazwa ćwiczenia na maszynie pod samym oknem, 60')
  await expect(summary).toContainText('oknem, 60')
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)
  await open(page, 'Trening')
  await start(page, 'Zacznij Trening A')
  await checkScreen(page)
})

test('zakładki: dotknięcie i przesunięcie palcem przełączają ekrany', async ({ page }) => {
  await expect(page.getByRole('tab')).toHaveText(['Trening', 'Historia', 'Waga', 'Plan'])
  const title = panel(page).getByRole('heading', { level: 1 })
  const pager = page.locator('.pager')
  // samo przewinięcie bez palca (np. przeglądarka pokazująca przycisk) nie może zmienić zakładki
  await pager.evaluate((el) => el.scrollTo({ left: el.clientWidth }))
  await expect.poll(() => pager.evaluate((el) => el.scrollLeft)).toBe(0)
  await expect(page.getByRole('tab', { name: 'Trening' })).toHaveAttribute('aria-selected', 'true')
  // przesunięcie palcem: dotyk, ruch, przewinięcie o szerokość ekranu
  const finger = [{ identifier: 0, clientX: 300, clientY: 400 }]
  await pager.dispatchEvent('touchstart', { touches: finger, changedTouches: finger, targetTouches: finger })
  await pager.dispatchEvent('touchmove', { touches: finger, changedTouches: finger, targetTouches: finger })
  await pager.evaluate((el) => el.scrollTo({ left: el.clientWidth }))
  await expect(page.getByRole('tab', { name: 'Historia' })).toHaveAttribute('aria-selected', 'true')
  await expect(title).toHaveText('Historia')
  await open(page, 'Ustawienia')
  await expect(title).toHaveText('Ustawienia')
  expect(await page.locator('.pager').evaluate((el) => Math.round(el.scrollLeft / el.clientWidth))).toBe(4)
  await expect(main(page)).toHaveCount(0) // przycisk treningu nie wisi nad innymi ekranami
  await checkScreen(page)
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)
})

test('w trakcie treningu: inne zakładki działają, przerwa liczy dalej, planu nie da się zmienić', async ({ page }) => {
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('100')
  await doSet(page)
  await open(page, 'Plan')
  await expect(panel(page).getByText('Plan zmienisz po zakończeniu treningu.')).toBeVisible()
  await open(page, 'Historia')
  await expect(panel(page).getByRole('button', { name: 'Usuń ten trening' })).toHaveCount(0)
  await open(page, 'Ustawienia')
  await page.clock.runFor(181_000)
  await expect(page.getByText('Przerwa skończona')).toBeVisible()
  await open(page, 'Trening')
  await expect(main(page)).toHaveText('Zaczynam serię')
  await expect(progress(page)).toHaveText('1 z 21')
})

// ---- E9: błędy znalezione w pełnym teście ----

test('waga: aplikacja otwarta od wczoraj zapisuje pod dzisiejszą datą, a zastąpienie wpisu widać przed zapisem', async ({ page }) => {
  await open(page, 'Waga')
  await page.getByLabel('Waga w kg').fill('80')
  await tap(page, 'Zapisz wagę')
  await page.clock.fastForward('14:00:00') // następny dzień, 8:00; aplikacja cały czas w pamięci
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByLabel('Dzień', { exact: true })).toHaveValue('2027-03-02')
  await page.getByLabel('Waga w kg').fill('79,5')
  await tap(page, 'Zapisz wagę')
  await expect.poll(async () => (await stored<Weighing>(page, 'weighings')).map((w) => [w.date, w.kg])).toEqual([['2027-03-01', 80], ['2027-03-02', 79.5]])
  await expect(page.getByText('Zapis zastąpi wpis z tego dnia: 79,5 kg.')).toBeVisible()
  await page.getByLabel('Dzień', { exact: true }).fill('2027-02-20')
  await expect(page.getByText(/Zapis zastąpi/)).toBeHidden()
})

test('kopia: nieudane przywrócenie nie udaje sukcesu i nie rusza danych', async ({ page }) => {
  await twoWorkouts(page)
  await open(page, 'Ustawienia')
  // ten sam dzień dwa razy: przechodzi sprawdzenie pliku, ale baza odrzuca całość
  const file = { app: 'silka', version: 1, workouts: [], sets: [], weighings: [{ date: '2027-02-01', kg: 80 }, { date: '2027-02-01', kg: 81 }], settings: {} }
  await page.getByLabel('Przywróć z pliku kopii').setInputFiles({ name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await tap(page, 'Przywróć tę kopię')
  await tap(page, 'Tapnij jeszcze raz: zastąp dane')
  await expect(page.getByRole('alert')).toHaveText(/Nie udało się zapisać/)
  await expect(page.getByText('Przywrócono dane z kopii.')).toBeHidden()
  expect(await savedSets(page)).toHaveLength(3)
})

test('kopia: ważenia, własny plan i skoki wracają, a pola na ekranie pokazują przywrócone liczby', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  await seed(page, [], [], [{ date: '2027-02-01', kg: 80 }])
  await open(page, 'Plan')
  const a1 = page.getByRole('region', { name: 'A1 Wypychanie nóg na suwnicy' })
  await a1.locator('summary').click()
  await a1.getByLabel('Serie').selectOption('2')
  await expect(page.getByText('Ten trening różni się od planu z PDF.')).toBeVisible()
  await open(page, 'Ustawienia')
  const step = panel(page).getByLabel('Wypychanie nóg na suwnicy')
  await step.fill('2,5')
  await page.clock.runFor(700)
  const download = page.waitForEvent('download')
  await tap(page, 'Zapisz kopię')
  const path = await (await download).path()
  await expect(page.getByText('Ostatnia kopia: 1 marca.')).toBeVisible()

  await step.fill('10')
  await open(page, 'Plan')
  await tap(page, 'Przywróć plan z PDF')
  await tap(page, 'Tapnij jeszcze raz: przywróć')
  await expect(page.getByText('Ten trening różni się od planu z PDF.')).toBeHidden()
  await open(page, 'Waga')
  await panel(page).getByRole('button', { name: 'Usuń', exact: true }).click()
  await button(page, 'Na pewno?').click()
  await expect.poll(() => stored(page, 'weighings')).toEqual([])

  await open(page, 'Ustawienia')
  await expect(step).toHaveValue('10')
  await page.getByLabel('Przywróć z pliku kopii').setInputFiles(path)
  await tap(page, 'Przywróć tę kopię')
  await tap(page, 'Tapnij jeszcze raz: zastąp dane')
  await expect(page.getByText('Przywrócono dane z kopii.')).toBeVisible()
  await expect(step).toHaveValue('2,5')
  expect(await stored(page, 'weighings')).toEqual([{ date: '2027-02-01', kg: 80 }])
  await open(page, 'Trening')
  await start(page, 'Zacznij Trening A')
  await expect(page.getByText('Seria 1 z 2 · RIR 2')).toBeVisible()
})

test('podwójne tapnięcia: jeden trening, bez przypadkowej serii, bez zamknięcia podsumowania', async ({ page }) => {
  test.setTimeout(60_000)
  // poprzedni trening B, więc następny jest A, a suwnica ma już ciężar
  await seed(page, [{ id: 'w0', plan: 'B', start: at(1), end: at(1) + 1, swaps: {} }], [{ workout: 'w0', item: 'B1', number: 1, exercise: 'suwnica', kg: 100, reps: 8, time: at(1) }])
  await page.clock.pauseAt(new Date('2027-03-01T18:05:00')) // na wolnym komputerze drugie tapnięcie przestawało być szybkie
  const active = async () => (await stored<{ end?: number }>(page, 'workouts')).filter((w) => !w.end).length
  await button(page, 'Zacznij Trening A').evaluate((el: HTMLElement) => { el.click(); el.click() })
  await expect(main(page)).toHaveText('Przejdź do ćwiczeń')
  expect(await active()).toBe(1)
  await main(page).click() // drugie tapnięcie trafia już w przycisk rozgrzewki
  await page.clock.runFor(100)
  await expect(main(page)).toHaveText('Przejdź do ćwiczeń')
  await page.clock.runFor(700)
  await tap(page, 'Przejdź do ćwiczeń')

  for (let i = 0; i < 20; i++) {
    if (await kgField(page).count()) await kgField(page).fill('50')
    await doSet(page)
    await expect(main(page)).not.toHaveText('Seria zrobiona')
    if ((await main(page).innerText()) === 'Pomiń przerwę') await tap(page, 'Pomiń przerwę')
    await expect(main(page)).toHaveText('Zaczynam serię')
  }
  await tap(page, 'Zaczynam serię')
  await expect(main(page)).toHaveText('Seria zrobiona')
  await main(page).click() // ostatnia „Seria zrobiona”
  await expect(main(page)).toHaveText('Zakończ trening')
  await main(page).click()
  await page.clock.runFor(100)
  await expect(page.getByRole('heading', { name: 'Trening skończony' })).toBeVisible()
  await page.clock.runFor(700)
  await main(page).click()
  await expect(next(page)).toHaveText('Trening B')
  await button(page, 'Zacznij Trening B').evaluate((el: HTMLElement) => el.click()) // palec nie czeka, aż kafle wejdą na miejsce
  await page.clock.runFor(100)
  expect(await active()).toBe(0)
})

test('ostrzeżenie 48 h tylko wtedy, gdy następny jest trening B', async ({ page }) => {
  const now = new Date('2027-03-01T18:00:00').getTime()
  const hour = 3_600_000
  await seed(page, [{ id: 'a', plan: 'A', start: now - 40 * hour, end: now - 39 * hour, swaps: {} }, { id: 'b', plan: 'B', start: now - 10 * hour, end: now - 9 * hour, swaps: {} }], [])
  await expect(next(page)).toHaveText('Trening A')
  await expect(page.getByText(/mniej niż 48 h temu/)).toBeHidden()
})

const week = (from: string, ...kg: number[]) => kg.map((value, i) => ({ date: new Date(Date.parse(from) + i * 86_400_000).toISOString().slice(0, 10), kg: value }))

test('tempo i zmiana po 14 dniach: brak zmiany i wzrost masy mają poprawny opis', async ({ page }) => {
  await seed(page, [], [], [...week('2027-02-15', 80, 80, 80), ...week('2027-02-22', 80, 80, 80)], { phase: 'redukcja', phaseStart: '2027-02-15' })
  await open(page, 'Waga')
  await expect(page.getByText('Tempo: bez zmian.')).toBeVisible()
  await page.getByLabel('Dzień', { exact: true }).fill('2027-02-25')
  await page.getByLabel('Waga w kg').fill('81,2')
  await tap(page, 'Zapisz wagę')
  await expect(page.getByText('Tempo: +0,3 kg na tydzień.')).toBeVisible()
  await open(page, 'Waga')
  await expect(page.getByText('Zmiana: 0,3 kg w górę na tydzień.')).toBeVisible()
})

test('cały Trening B i cały awaryjny: kolejność, superseria i liczba serii', async ({ page }) => {
  test.setTimeout(120_000)
  const whole = async (sets: number) => {
    const log: string[] = []
    for (let i = 0; i < sets; i++) {
      await expect(main(page)).toHaveText('Zaczynam serię')
      const name = await panel(page).getByRole('heading', { level: 1 }).innerText()
      if (await kgField(page).count()) await kgField(page).fill('50')
      await doSet(page)
      await expect(main(page)).not.toHaveText('Seria zrobiona')
      const rest = (await main(page).innerText()) === 'Pomiń przerwę'
      log.push(`${name}${rest ? ' | przerwa' : ''}`)
      if (rest) await tap(page, 'Pomiń przerwę')
    }
    await expect(panel(page).locator('.figures dd').last()).toHaveText(`${sets}`)
    await expect(page.getByRole('region', { name: 'Ćwiczenia w treningu' }).getByRole('listitem')).toHaveCount(sets === 21 ? 7 : 6)
    await tap(page, 'Zakończ trening')
    return log
  }
  await start(page, 'Zacznij Trening B')
  const b = await whole(21)
  expect(b.slice(0, 3)).toEqual(Array(3).fill('Rumuński martwy ciąg (RDL) | przerwa'))
  expect(b.slice(12, 18)).toEqual(['Wznosy bokiem na wyciągu', 'Unoszenie nóg w zwisie | przerwa', 'Wznosy bokiem na wyciągu', 'Unoszenie nóg w zwisie | przerwa', 'Wznosy bokiem na wyciągu', 'Unoszenie nóg w zwisie | przerwa'])
  expect(b.at(-1)).toBe('Wyprost ramion nad głową na wyciągu')

  await start(page, 'W tym tygodniu tylko jeden trening')
  const emergency = await whole(12)
  expect(emergency.at(-1)).toBe('Ab wheel rollout')
  await expect(next(page)).toHaveText('Trening A') // awaryjny nie zmienia kolejności A i B
})

test('redukcja: szybki spadek masy i ocena po 14 dniach; faza masy nic nie ocenia', async ({ page }) => {
  // średnie: 82, 81, 80 kg, czyli 1 kg na tydzień
  await seed(page, [], [], [...week('2027-02-08', 82.1, 82, 81.9), ...week('2027-02-15', 81.1, 81, 80.9), ...week('2027-02-22', 80.1, 80, 79.9)], { phase: 'redukcja', phaseStart: '2027-02-08' })
  await expect(panel(page).getByText('Masa spada szybciej niż 0,7 kg na tydzień przez 2 tygodnie: dodaj 200 kcal.')).toBeVisible()
  await open(page, 'Waga')
  await expect(page.getByText('Tempo: −1 kg na tydzień.')).toBeVisible()
  await open(page, 'Waga')
  await expect(panel(page).getByText(/Masa spada szybciej/)).toBeVisible()
  await expect(page.getByText('Zmiana: 1 kg w dół na tydzień. Deficyt za duży. Dodaj 250 kcal (węglowodany).')).toBeVisible()
  await page.getByLabel('Faza').selectOption('masa')
  await expect(page.getByText(/aplikacja nic przy niej nie ocenia/)).toBeVisible()
  await expect(panel(page).getByText(/Masa spada szybciej/)).toBeHidden()
  await checkScreen(page)
})

test('tabela CSV: serie i ważenia z polskimi przecinkami', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  await seed(page, [{ id: 'w1', plan: 'A', start: at(1), end: at(1) + 1, swaps: {} }], [{ workout: 'w1', item: 'A1', number: 1, exercise: 'hack-squat', kg: 62.5, reps: 8, rir: 2, time: at(1) }], [{ date: '2027-02-01', kg: 80.4 }])
  await open(page, 'Ustawienia')
  const download = page.waitForEvent('download')
  await tap(page, 'Zapisz tabelę (CSV)')
  const file = await download
  expect(file.suggestedFilename()).toBe('silka-tabela-2027-03-01.csv')
  const text = readFileSync(await file.path(), 'utf8')
  expect(text).toContain('"2027-02-01";"A";"Hack squat";"1";"62,5";"8";"2";""')
  expect(text).toContain('"2027-02-01";"80,4"')
  await expect(page.getByText('Jeszcze nie było kopii.')).toBeVisible() // tabela nie zastępuje kopii
})

const A = ['suwnica', 'hantle-skos', 'podciaganie', 'uginanie-nog', 'wznosy', 'ab-wheel', 'uginanie-skos']
const B = ['rdl', 'sztanga-lezac', 'wioslowanie', 'prostowanie-nog', 'wznosy-wyciag', 'unoszenie-nog', 'wyprost-nad-glowa']
/** Fikcyjna historia: 2 treningi tygodniowo po 21 serii i 3 ważenia, ostatni trening to B. */
const longHistory = (weeks: number) => {
  const workouts: object[] = [], sets: object[] = [], weighings: object[] = []
  const now = new Date('2027-03-01T18:00:00').getTime()
  for (let w = 0; w < weeks; w++) {
    for (const [plan, days, list] of [['A', 6, A], ['B', 3, B]] as const) {
      const start = now - ((weeks - 1 - w) * 7 + days) * 86_400_000
      const id = `${plan}${w}`
      workouts.push({ id, plan, start, end: start + 3_600_000, swaps: {} })
      list.forEach((exercise, i) => [1, 2, 3].forEach((number) =>
        sets.push({ workout: id, item: `${plan}${i + 1}`, number, exercise, kg: exercise === 'ab-wheel' || exercise === 'unoszenie-nog' ? 0 : 40 + Math.floor(w / 4) * 2.5, reps: 6 + (w % 4), rir: 1, time: start + (i * 3 + number) * 120_000 })))
    }
    weighings.push(...week(new Date(now - ((weeks - 1 - w) * 7 + 6) * 86_400_000).toISOString().slice(0, 10), 85 - w * 0.05, 85 - w * 0.05, 85 - w * 0.05))
  }
  return [workouts, sets, weighings] as const
}

test('duża baza: 2 lata treningów nie spowalniają zapisu serii ani historii', async ({ page }) => {
  await seed(page, ...longHistory(104))
  const measure = async (action: () => Promise<unknown>) => { const from = performance.now(); await action(); return Math.round(performance.now() - from) }
  await start(page, 'Zacznij Trening A')
  // sprawdzanie co klatkę: expect patrzy co 100–250 ms i zawyżałby wynik
  const seen = (selector: string, text = '') => page.waitForFunction(([selector, text]) => document.querySelector(selector)?.textContent?.includes(text), [selector, text], { polling: 'raf' })
  const sets: number[] = []
  for (let i = 0; i < 3; i++) {
    await tap(page, 'Zaczynam serię')
    sets.push(await measure(async () => { await button(page, 'Seria zrobiona').click(); await seen('.dock .main', 'Pomiń przerwę') }))
    await page.clock.runFor(700)
    await tap(page, 'Pomiń przerwę')
  }
  await button(page, 'Menu').click()
  const historyTab = await measure(async () => { await page.getByRole('tab', { name: 'Historia' }).click(); await seen('.page:not([inert]) .chart') })
  await open(page, 'Trening')
  await expect(progress(page)).toHaveText('3 z 21')
  await button(page, 'Menu').click()
  const weight = await measure(async () => { await page.getByRole('tab', { name: 'Waga' }).click(); await seen('.page:not([inert]) .chart') })
  console.log(`${test.info().project.name}: zapis serii ${sets.join(', ')} ms, Historia ${historyTab} ms, Waga ${weight} ms`)
  for (const time of [...sets, historyTab, weight]) expect(time).toBeLessThan(1500) // próg z zapasem na wolne maszyny GitHuba
})

// prawdziwy iPhone ma tekst 17 px, a WebKit na Macu 13 px, więc zwykły rozmiar ustawiamy sami
const TEXT = { zwykły: 'html{font:17px system-ui !important}', duży: 'html{font:150% system-ui !important}' }
for (const [size, content] of Object.entries(TEXT)) {
  test(`wygląd każdego ekranu: ${size} tekst, przyciski min. 44 px`, async ({ page }) => {
    test.setTimeout(150_000) // kilkanaście widoków, a komputer GitHuba bywa 2–3 razy wolniejszy
    await seed(page, ...longHistory(8), { phase: 'redukcja', phaseStart: '2027-01-18' })
    await page.addStyleTag({ content })
    const small: string[] = []
    const look = async (name: string) => {
      await checkScreen(page)
      small.push(...await page.evaluate((name) => [...document.querySelectorAll('.tabs button, .menu, .plus, .page:not([inert]) :is(button, select, input:not([type=checkbox]), textarea, summary), .dock button, .sheet :is(button, input)')]
        .filter((el) => el.getClientRects().length)
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.height < 43.5 || box.width < 43.5)
        .map(({ el, box }) => `${name}: ${el.getAttribute('aria-label') ?? el.textContent} ${Math.round(box.width)}×${Math.round(box.height)}`), name))
      await page.screenshot({ path: test.info().outputPath(`${name}.png`) })
    }
    for (const name of ['Trening', 'Historia', 'Waga', 'Plan', 'Ustawienia']) {
      await open(page, name)
      await look(name)
    }
    await open(page, 'Trening')
    await tap(page, 'Dodaj bieg lub boks')
    await look('dzień')
    await tap(page, 'Dodaj bieg')
    await look('bieg')
    await tap(page, 'Zamknij')
    await page.getByText('Wszystkie mięśnie').click()
    await look('mięśnie')
    await page.getByText('Podsumowanie miesiąca').click()
    await look('miesiąc')
    await tap(page, 'Dodaj wagę, bieg lub boks')
    for (const kind of ['Waga', 'Bieg', 'Boks']) {
      await page.getByRole('dialog').getByRole('button', { name: kind, exact: true }).click()
      await look(`plus ${kind}`)
    }
    await tap(page, 'Zamknij')
    await open(page, 'Historia')
    await page.locator('.workout summary').first().click()
    await page.getByRole('region', { name: 'Podsumowanie' }).scrollIntoViewIfNeeded()
    await look('podsumowanie')
    await open(page, 'Trening')
    await tap(page, 'Zacznij Trening A')
    for (const [state, next] of [['rozgrzewka', 'Przejdź do ćwiczeń'], ['gotowość', 'Zaczynam serię'], ['seria', 'Seria zrobiona'], ['przerwa', 'Pomiń przerwę']]) {
      await expect(main(page)).toHaveText(next)
      await look(state)
      if (state === 'seria') {
        await tap(page, 'Pokaż wszystko')
        await look('seria, wszystko')
      }
      if (state !== 'przerwa') await tap(page, next)
    }
    await tile(page, 1).click()
    await look('poprawka')
    await button(page, 'Gotowe').click()
    await button(page, 'Menu').click()
    await look('menu')
    expect([...new Set(small)]).toEqual([])
  })
}

for (const [size, content] of Object.entries(TEXT)) {
  test(`cel z ułamkiem mieści się w całości: ${size} tekst`, async ({ page }) => {
    // najdłuższy realny cel: 102,5 kg × 10
    await seed(page, [{ id: 'w1', plan: 'A', start: at(1), end: at(1) + 1, swaps: {} }], [1, 2, 3].map((number) => ({ workout: 'w1', item: 'A1', number, exercise: 'suwnica', kg: 102.5, reps: 9, time: at(1) + number })))
    await page.addStyleTag({ content })
    await start(page, 'Zacznij Trening A')
    // szerokość samego tekstu w obrębie wnętrza pierścienia
    const fits = (box: string) => page.evaluate((box) => {
      const range = document.createRange()
      range.selectNodeContents(document.querySelector('.target')!)
      const [text, area] = [range.getBoundingClientRect(), document.querySelector(box)!.getBoundingClientRect()]
      return { left: text.left >= area.left, right: text.right <= area.right }
    }, box)
    await expect(page.locator('.target')).toHaveText('102,5kg× 10')
    expect(await fits('.disc .in')).toEqual({ left: true, right: true })
    await checkScreen(page)
    await tap(page, 'Zaczynam serię')
    await expect(main(page)).toHaveText('Seria zrobiona')
    expect(await fits('.solo')).toEqual({ left: true, right: true })
    await checkScreen(page)
    await tap(page, 'Pokaż wszystko')
    expect(await fits('.disc .in')).toEqual({ left: true, right: true })
    await checkScreen(page)
  })
}

test('trzy serie wpisane raz widać w treningu, historii, objętości tygodnia, tabeli CSV i następnym celu', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  await page.reload()
  await start(page, 'Zacznij Trening A')
  await kgField(page).fill('60')
  await tap(page, 'Inny wynik')
  for (let i = 0; i < 2; i++) await button(page, 'Powtórzenia +1').click() // 6 → 8
  for (let set = 1; set <= 3; set++) {
    if (set === 3) {
      await expect(today(page)).toHaveText(['60×8', '60×8', '60×8'])
      await tap(page, 'Inny wynik')
      await button(page, 'Powtórzenia −1').click()
    }
    await doSet(page)
    await tap(page, 'Pomiń przerwę')
  }
  await finish(page)

  await open(page, 'Historia')
  await expect(panel(page).locator('figcaption b')).toHaveText('76 kg, 1 marca') // 60 × (1 + 8/30)
  await panel(page).getByRole('button', { name: 'Największy ciężar' }).click()
  await expect(panel(page).locator('figcaption b')).toHaveText('60 kg × 8, 1 marca')
  await expect(page.getByText('Rekord: 60 kg × 8, 1 marca')).toBeVisible()
  await open(page, 'Trening')
  await page.getByText('Wszystkie mięśnie').click()
  const muscles = page.locator('.bars > li')
  await expect(muscles.filter({ hasText: 'czworogłowe' })).toContainText('3 z 6')
  await expect(muscles.filter({ hasText: 'pośladki' })).toContainText('1,5 z 3') // pośrednio: 3 × 0,5
  await page.locator('.figure path[d^="M63 107"]').first().click() // ten sam mięsień na rysunku
  await expect(page.locator('.said')).toHaveText('czworogłowe3 z 6 serii')
  await open(page, 'Ustawienia')
  const download = page.waitForEvent('download')
  await tap(page, 'Zapisz tabelę (CSV)')
  const rows = readFileSync(await (await download).path(), 'utf8').split('\r\n').filter((r) => r.includes('Wypychanie nóg'))
  expect(rows.map((r) => r.split(';').slice(3, 6).join(' '))).toEqual(['"1" "60" "8"', '"2" "60" "8"', '"3" "60" "7"'])
  await open(page, 'Trening')
  await start(page, 'Zacznij Trening A')
  await expect(before(page)).toHaveText(['było 60×8', 'było 60×8', 'było 60×7'])
  await expect(page.locator('.target')).toHaveText('60kg× 9')
})

// ---- E10: nowy wygląd „Barwione szkło” ----
test('„+”: waga, bieg i boks na dziś z dowolnego ekranu', async ({ page }) => {
  const panelPlus = page.getByRole('dialog', { name: 'Dodaj na dziś' })
  const add = async (kind: string) => {
    await tap(page, 'Dodaj wagę, bieg lub boks')
    await panelPlus.getByRole('button', { name: kind, exact: true }).click()
  }
  await open(page, 'Historia')
  await add('Waga')
  await panelPlus.getByRole('button', { name: 'Zapisz wagę' }).click()
  await expect(panelPlus.getByRole('alert')).toHaveText('Wpisz wagę w kg.') // puste pole niczego nie zapisuje
  await panelPlus.getByLabel('Waga w kg').fill('70,5')
  await panelPlus.getByRole('button', { name: 'Zapisz wagę' }).click()
  await expect(page.getByText('Zapisane: 70,5 kg')).toBeVisible()
  await expect(panelPlus).toBeHidden()
  await expect.poll(() => stored(page, 'weighings')).toEqual([{ date: '2027-03-01', kg: 70.5 }])

  await add('Waga')
  await expect(panelPlus.getByText('Zapis zastąpi wpis z tego dnia: 70,5 kg.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panelPlus).toBeHidden()

  await add('Bieg')
  await panelPlus.getByRole('button', { name: 'Długi lub szybki' }).click()
  await panelPlus.getByLabel('Kilometry').fill('12')
  await panelPlus.getByRole('button', { name: 'Zapisz bieg' }).click()
  await expect(page.getByText('Zapisane: bieg 12 km')).toBeVisible()
  await add('Boks')
  await panelPlus.getByRole('button', { name: 'Zapisz boks' }).click()
  await expect(page.getByText('Zapisane: boks')).toBeVisible()
  expect(await stored(page, 'activities')).toEqual([
    { id: 1, date: '2027-03-01', kind: 'bieg', km: 12, hard: true }, { id: 2, date: '2027-03-01', kind: 'boks' },
  ])
  await open(page, 'Trening')
  await expect(page.getByRole('button', { name: /^1 marca, Bieg długi lub szybki, 12.km, Boks/ })).toBeVisible()
})

test('„Wróć”: po tapnięciu, przesunięciu palcem, z Ustawień i w trakcie treningu', async ({ page }) => {
  const title = panel(page).getByRole('heading', { level: 1 })
  const back = panel(page).getByRole('button', { name: /^Wróć: / })
  await expect(back).toHaveCount(0) // na pierwszej karcie nie ma dokąd
  await open(page, 'Waga')
  await expect(back).toHaveAccessibleName('Wróć: Trening')
  const pager = page.locator('.pager')
  const finger = [{ identifier: 0, clientX: 300, clientY: 400 }]
  await pager.dispatchEvent('touchstart', { touches: finger, changedTouches: finger, targetTouches: finger })
  await pager.dispatchEvent('touchmove', { touches: finger, changedTouches: finger, targetTouches: finger })
  await pager.evaluate((el) => el.scrollTo({ left: 3 * el.clientWidth }))
  await expect(title).toHaveText('Plan')
  await open(page, 'Ustawienia')
  for (const name of ['Plan', 'Waga', 'Trening']) {
    await expect(back).toHaveAccessibleName(`Wróć: ${name}`)
    await back.click()
    await expect(title).toHaveText(name)
  }
  await expect(back).toHaveCount(0)

  await start(page, 'Zacznij Trening A')
  await open(page, 'Historia')
  await back.click()
  await expect(main(page)).toHaveText('Zaczynam serię')
  await expect(back).toHaveCount(0)
})

test('seria na pełnym ekranie: ciężar, czas i wyjście „Pokaż wszystko”, także po ponownym otwarciu', async ({ page }) => {
  await tap(page, 'Zacznij Trening B') // ten przycisk jest na dole ekranu, a trening ma się otworzyć od góry
  await expect(main(page)).toHaveText('Przejdź do ćwiczeń') // start treningu jest już zapisany
  expect(await panel(page).evaluate((el) => el.scrollTop)).toBe(0)
  await tap(page, 'Przejdź do ćwiczeń')
  await kgField(page).fill('50')
  await tap(page, 'Zaczynam serię')
  const set = page.getByRole('region', { name: 'Aktualna seria' })
  await expect(set.locator('.target')).toHaveText('50kg× 6')
  await expect(set.getByText('Seria 1 z 3')).toBeVisible()
  await expect(page.locator('.sets')).toHaveCount(0)
  await expect(button(page, 'Menu')).toBeHidden()
  await page.clock.runFor(20_000)
  await expect(page.getByRole('timer')).toHaveText(/0:2\d/)
  await page.reload()
  await expect(button(page, 'Pokaż wszystko')).toBeVisible()
  await expect(page.getByRole('timer')).toHaveText(/0:2\d/)
  await tap(page, 'Pokaż wszystko')
  await expect(page.locator('.sets')).toBeVisible()
  await expect(button(page, 'Menu')).toBeVisible()
  await expect(main(page)).toHaveText('Seria zrobiona')
  await tap(page, 'Seria zrobiona')
  await tap(page, 'Pomiń przerwę')
  await tap(page, 'Zaczynam serię')
  await expect(button(page, 'Pokaż wszystko')).toBeVisible() // następna seria znowu na pełnym ekranie
})

test('podsumowanie miesiąca: liczby obok poprzedniego, plan na przyszłość się nie liczy', async ({ page }) => {
  // luty: 2 treningi suwnicy (100×8, potem 105×6 i 105×7), w drugim rekord
  await twoWorkouts(page)
  await tap(page, 'Dodaj wagę, bieg lub boks')
  await page.getByRole('dialog').getByRole('button', { name: 'Bieg', exact: true }).click()
  await page.getByLabel('Kilometry').fill('7,5')
  await tap(page, 'Zapisz bieg')
  await page.getByRole('button', { name: /^5 marca/ }).click()
  await tap(page, 'Dodaj boks') // dopiero zaplanowany
  await expect(page.getByRole('button', { name: /^5 marca, Boks/ })).toBeVisible()
  await page.getByText('Podsumowanie miesiąca').click()
  const sums = page.locator('.sums > div')
  await expect(sums).toHaveText(['Treningi0luty: 2', 'Objętość0 tluty: 2,2', 'Rekordy0luty: 1', 'Bieg7,5 kmluty: 0', 'Boks0luty: 0', 'Waga– kgluty: –'])
  await tap(page, 'Poprzedni miesiąc')
  await expect(sums.first()).toHaveText('Treningi2styczeń: 0')
  await expect(sums.nth(1)).toHaveText('Objętość2,2 tstyczeń: 0') // 800 + 630 + 735 = 2165 kg
})

test('przy ograniczonym ruchu ekrany się nie animują, a potwierdzenie zapisu i tak znika', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await open(page, 'Historia')
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await tap(page, 'Dodaj wagę, bieg lub boks')
  await page.getByRole('dialog').getByRole('button', { name: 'Boks', exact: true }).click()
  await tap(page, 'Zapisz boks')
  await expect(page.getByText('Zapisane: boks')).toBeVisible()
  await expect(page.getByText('Zapisane: boks')).toHaveCount(0)
})
