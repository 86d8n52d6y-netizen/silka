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
const main = (page: Page) => page.locator('.dock .main')
const panel = (page: Page) => page.locator('.page:not([inert])') // ekran wybranej zakładki
const open = async (page: Page, name: string) => {
  await page.getByRole('tab', { name, exact: true }).click()
  await page.clock.runFor(700)
}
const kgField = (page: Page) => page.getByLabel('Ciężar w kg')
const checkScreen = async (page: Page) => {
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
      request.onsuccess = () => resolve(request.result.find((w) => !w.end)?.draft?.kg)
    }
  }))
const doSet = async (page: Page) => {
  await tap(page, 'Zaczynam serię')
  await tap(page, 'Seria zrobiona')
}

test('start: Trening A, plan do wglądu, oba motywy, wybór zostaje', async ({ page }) => {
  await expect(button(page, 'Zacznij Trening A')).toBeVisible()
  await expect(page.getByText(/Przechowywanie danych: (trwałe|nietrwałe|nieobsługiwane)/)).toBeVisible()
  await page.getByText('Zobacz plan').click()
  for (const [name, count] of [['Trening A', 7], ['Trening B', 7], ['Trening awaryjny (1× w tygodniu)', 6]] as const) {
    await expect(page.getByRole('region', { name, exact: true }).getByRole('listitem')).toHaveCount(count)
  }
  await checkScreen(page)
  await open(page, 'Ustawienia')
  await button(page, 'Żółty').click()
  await page.reload()
  await open(page, 'Ustawienia')
  await expect(button(page, 'Żółty')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await checkScreen(page)
})

test('seria → przerwa → błysk; zamknięcie aplikacji w trakcie niczego nie gubi', async ({ page }) => {
  await tap(page, 'Zacznij Trening A')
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
  await expect(page.getByText('1 z 21 serii')).toBeVisible()
  await expect(page.getByText('Zapisane: 100 kg × 6')).toBeVisible()
  await checkScreen(page)

  await page.clock.runFor(60_000)
  await page.reload()
  await expect(page.getByText('1 z 21 serii')).toBeVisible()
  await expect(page.getByRole('timer')).toHaveText(/1:5\d/)

  await page.clock.runFor(121_000)
  await expect(page.getByText('Przerwa skończona')).toBeVisible()
  await expect(main(page)).toHaveText('Zaczynam serię')
  await expect(page.getByText('Seria 2 z 3 · RIR 2')).toBeVisible()
  await expect(page.getByText('Dziś: 100×6')).toBeVisible()
  await page.clock.runFor(2500)
  await expect(page.getByText('Przerwa skończona')).toBeHidden()

  // duży tekst
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)
})

test('cały Trening A: 21 serii, superseria bez przerwy między parą, następnym razem +1 powtórzenie', async ({ page }) => {
  test.setTimeout(120_000)
  await tap(page, 'Zacznij Trening A')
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
  await expect(page.getByText('Zapisane serie: 21, ćwiczenia: 7.')).toBeVisible()
  await checkScreen(page)
  await tap(page, 'Zakończ trening')
  await expect(panel(page).getByText('Dziś pora na')).toBeVisible()
  await expect(main(page)).toHaveText('Zacznij Trening B')

  await tap(page, 'Zacznij Trening A')
  await expect(page.locator('.target')).toHaveText('50kg× 7')
  await expect(page.getByText('Ostatnio: 50×6, 50×6, 50×6')).toBeVisible()
})

test('wpisane liczby zapisują się same i przetrwają zamknięcie aplikacji', async ({ page }) => {
  await tap(page, 'Zacznij Trening A')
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
  await expect(page.getByText('1 z 21 serii')).toBeVisible()
  expect((await savedSets(page)).map((s) => [s.kg, s.reps])).toEqual([[82.5, 7]])
})

test('następnym razem pamięta wynik i podpowiada: zostaw albo dołóż', async ({ page }) => {
  await tap(page, 'Zacznij Trening A')
  await kgField(page).fill('100')
  await tap(page, 'Inny wynik')
  for (let i = 0; i < 4; i++) await button(page, 'Powtórzenia +1').click() // 6 → 10
  for (let set = 0; set < 3; set++) {
    await doSet(page)
    await tap(page, 'Pomiń przerwę')
  }
  await tap(page, 'Zakończ trening')
  await tap(page, 'Tapnij jeszcze raz, aby zakończyć')

  await tap(page, 'Zacznij Trening A')
  await expect(page.getByText('Ostatnio: 100×10, 100×10, 100×10')).toBeVisible()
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
  await tap(page, 'Zacznij Trening A')
  await page.getByLabel('Zamień ćwiczenie').selectOption({ label: 'Hack squat' })
  await expect(page.getByRole('heading', { name: 'Hack squat' })).toBeVisible()
  await kgField(page).fill('20')
  await tap(page, 'Inny wynik')
  await page.getByLabel(/Seria rozgrzewkowa/).check()
  await tap(page, 'Zaczynam serię')
  await tap(page, 'Rozgrzewka zrobiona')
  await expect(main(page)).toHaveText('Zaczynam serię') // bez przerwy
  await expect(page.getByText('0 z 21 serii')).toBeVisible()

  await kgField(page).fill('62,5')
  await tap(page, 'Zaczynam serię')
  await tap(page, 'Inny wynik')
  await button(page, 'Powtórzenia +1').click()
  await button(page, 'Ciężar +5').click()
  await checkScreen(page)
  await tap(page, 'Seria zrobiona')
  await expect(page.getByText('1 z 21 serii')).toBeVisible()
  expect((await savedSets(page)).map((s) => [s.exercise, s.kg, s.reps, !!s.warmup])).toEqual([
    ['hack-squat', 20, 6, true], ['hack-squat', 67.5, 7, false],
  ])

  await tap(page, 'Cofnij ostatnią serię')
  await expect(page.getByText('0 z 21 serii')).toBeVisible()
  expect(await savedSets(page)).toHaveLength(1)

  // notatka zostaje, także gdy zaraz po wpisaniu tapnie się przycisk serii
  await kgField(page).fill('60')
  await page.getByLabel('Notatka').fill('suwnica zajęta')
  await tap(page, 'Zaczynam serię')
  await expect(main(page)).toHaveText('Seria zrobiona')
  await page.reload()
  await expect(page.getByLabel('Notatka')).toHaveValue('suwnica zajęta')
  await expect(main(page)).toHaveText('Seria zrobiona')
})

test('trening zakończony bez serii nie zostawia śladu', async ({ page }) => {
  await tap(page, 'Zacznij Trening A')
  await tap(page, 'Zakończ trening')
  await tap(page, 'Tapnij jeszcze raz, aby zakończyć')
  await expect(main(page)).toHaveText('Zacznij Trening A')
  await expect(page.getByText(/Ostatnio:/)).toBeHidden()
})

test('ostrzeżenie, gdy od treningu A minęło mniej niż 48 h', async ({ page }) => {
  await tap(page, 'Zacznij Trening A')
  await kgField(page).fill('40')
  await doSet(page)
  await tap(page, 'Zakończ trening')
  await tap(page, 'Tapnij jeszcze raz, aby zakończyć')
  await expect(page.getByText(/mniej niż 48 h temu/)).toBeVisible()
  await page.clock.fastForward('49:00:00')
  await page.reload()
  await expect(button(page, 'Zacznij Trening B')).toBeVisible()
  await expect(page.getByText(/mniej niż 48 h temu/)).toBeHidden()
})

test('działa bez internetu', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit nie obsługuje przeładowania offline; sprawdzane na iPhonie')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await tap(page, 'Zacznij Trening A')
  await kgField(page).fill('40')
  await doSet(page)
  await page.reload()
  await expect(page.getByText('1 z 21 serii')).toBeVisible()
})

test('manifest i ikona są dostępne', async ({ request }) => {
  const manifest = await (await request.get('manifest.webmanifest')).json()
  expect(manifest.name).toBe('Siłka')
  expect(manifest.display).toBe('standalone')
  expect((await request.get('apple-touch-icon.png')).ok()).toBe(true)
})

const seed = async (page: Page, workouts: object[], sets: object[]) => {
  await expect(button(page, 'Zacznij Trening A')).toBeVisible() // baza już istnieje
  await page.evaluate(({ workouts, sets }) => new Promise<void>((resolve) => {
    indexedDB.open('silka').onsuccess = (open) => {
      const tx = (open.target as IDBOpenDBRequest).result.transaction(['workouts', 'sets'], 'readwrite')
      workouts.forEach((w) => tx.objectStore('workouts').add(w))
      sets.forEach((s) => tx.objectStore('sets').add(s))
      tx.oncomplete = () => resolve()
    }
  }), { workouts, sets })
  await page.reload()
}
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
  await expect(caption).toHaveText('105 kg × 7, 8 lutego')
  await expect(page.getByText('Rekord: 105 kg × 7, 8 lutego')).toBeVisible()
  await page.getByRole('button', { name: '100 kg × 8, 1 lutego' }).click()
  await expect(caption).toHaveText('100 kg × 8, 1 lutego')
  await checkScreen(page)

  await page.getByText('8 lutego · Trening A · serie: 2').click()
  await page.getByLabel('S2 kg').fill('120')
  await expect(page.getByText('Rekord: 120 kg × 7, 8 lutego')).toBeVisible()
  await checkScreen(page)
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)

  await panel(page).getByRole('button', { name: 'Usuń', exact: true }).first().click()
  await page.getByRole('button', { name: 'Na pewno?' }).click()
  await expect(page.getByText('8 lutego · Trening A · serie: 1')).toBeVisible()

  await button(page, 'Usuń ten trening').first().click()
  expect(await savedSets(page)).toHaveLength(2) // jedno tapnięcie nie usuwa
  await button(page, 'Tapnij jeszcze raz: usuń na stałe').click()
  await expect(page.getByText(/8 lutego · Trening A/)).toBeHidden()
  await expect.poll(async () => (await savedSets(page)).map((s) => s.kg)).toEqual([100])
  await expect(page.getByText('Rekord: 100 kg × 8, 1 lutego')).toBeVisible()
  await page.clock.runFor(700)
  await open(page, 'Trening')
  await tap(page, 'Zacznij Trening A') // po usunięciu cel liczy się z tego, co zostało
  await expect(page.getByText('Ostatnio: 100×8')).toBeVisible()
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
  await expect(main(page)).toHaveText('Zacznij Trening B')
  expect((await savedSets(page)).map((s) => s.kg)).toEqual([90])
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
  await open(page, 'Redukcja')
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
  await expect(page.getByRole('status')).toHaveText('To nie jest poprawna kopia Siłki.')
  await page.getByLabel('Przywróć z pliku kopii').setInputFiles(path)
  await expect(page.getByText('W pliku: treningi 2, serie 3, ważenia 0.')).toBeVisible()
  await tap(page, 'Przywróć tę kopię')
  await tap(page, 'Tapnij jeszcze raz: zastąp dane')
  await expect(page.getByText('Przywrócono dane z kopii.')).toBeVisible()
  await expect.poll(() => savedSets(page)).toEqual(before)
})

test('własny skok zmienia propozycję „Dołóż”', async ({ page }) => {
  await twoWorkouts(page)
  await open(page, 'Ustawienia')
  await panel(page).getByLabel('Wypychanie nóg na suwnicy').fill('2,5')
  await page.clock.runFor(700)
  await open(page, 'Trening')
  await tap(page, 'Zacznij Trening A')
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
  await tap(page, 'Zacznij Trening A')
  await expect(page.getByText('Seria 1 z 2 · RIR 2')).toBeVisible()
  await expect(page.getByText('0 z 20 serii')).toBeVisible()
  await kgField(page).fill('50')
  await doSet(page)
  await expect(page.getByRole('timer')).toHaveText(/(2:00|1:59)/)
  await tap(page, 'Cofnij ostatnią serię')
  await tap(page, 'Zakończ trening')
  await tap(page, 'Tapnij jeszcze raz, aby zakończyć')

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
  await page.getByLabel('Który trening').selectOption('B')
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
  await tap(page, 'Zacznij Trening A')
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText('Uginanie ramion na ławce skośnej')
  await kgField(page).fill('10')
  await doSet(page) // superseria: od razu drugie ćwiczenie, bez przerwy
  await expect(panel(page).getByRole('heading', { level: 1 })).toHaveText('Wypychanie nóg na suwnicy')
  await expect(main(page)).toHaveText('Zaczynam serię')
  await tap(page, 'Zakończ trening')
  await tap(page, 'Tapnij jeszcze raz, aby zakończyć')
  await open(page, 'Plan')
  await expect(region('A1 Uginanie ramion na ławce skośnej')).toBeVisible()
})

test('zakładki na górze: dotknięcie i przesunięcie palcem przełączają ekrany', async ({ page }) => {
  await expect(page.getByRole('tab')).toHaveText(['Trening', 'Historia', 'Waga', 'Redukcja', 'Plan', 'Ustawienia'])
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
  expect(await page.locator('.pager').evaluate((el) => Math.round(el.scrollLeft / el.clientWidth))).toBe(5)
  await expect(main(page)).toHaveCount(0) // przycisk treningu nie wisi nad innymi ekranami
  await checkScreen(page)
  await page.addStyleTag({ content: 'html{font:150% system-ui !important}' })
  await checkScreen(page)
})

test('w trakcie treningu: inne zakładki działają, przerwa liczy dalej, planu nie da się zmienić', async ({ page }) => {
  await tap(page, 'Zacznij Trening A')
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
  await expect(page.getByText('1 z 21 serii')).toBeVisible()
})
