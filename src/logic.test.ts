// Wartości oczekiwane policzone ręcznie. Numery to wiersze MAPA_POWIAZAN.md. Ciężary zmyślone.
import { describe, expect, test } from 'vitest'
import * as L from './logic'
import { plans } from './plan'

const [A, B] = plans
const item = (code: string) => [...A.items, ...B.items].find((i) => i.code === code)!
// 2027-03-01 to poniedziałek
const at = (day: number, hour = 18) => new Date(2027, 2, day, hour).getTime()
const sets = (day: number, exercise: string, kg: number, ...reps: number[]): L.SetLog[] =>
  reps.map((r, i) => ({ workout: `t${day}`, exercise, kg, reps: r, time: at(day) + i }))
const weigh = (day: number, ...kg: number[]): L.Weighing[] => kg.map((k, i) => ({ date: `2027-03-${String(day + i).padStart(2, '0')}`, kg: k }))

describe('1. seria: historia, rekord, objętość, podsumowanie', () => {
  const log = [...sets(1, 'suwnica', 100, 8, 8, 7), ...sets(8, 'suwnica', 105, 6), ...sets(8, 'hantle-skos', 20, 9)]
  test('historia i rekord', () => {
    expect(L.history(log, 'suwnica').map((t) => t.length)).toEqual([3, 1])
    expect(L.record(log, 'suwnica')).toMatchObject({ kg: 105, reps: 6 })
  })
  test('objętość i podsumowanie tylko z tego tygodnia i treningu', () => {
    expect(L.weeklyVolume(log, at(10))).toEqual({ czworogłowe: 1, pośladki: 0.5, klatka: 1, 'bark przedni': 0.5, triceps: 0.5 })
    expect(L.sessionSummary(log, 't8')).toEqual({ sets: 2, volume: 105 * 6 + 20 * 9, last: at(8) })
  })
  test('pełny tydzień A + B daje sumy z tabeli 7 × 3 w planie', () => {
    const week = [A, B].flatMap((p, d) => p.items.flatMap((i) => sets(1 + d * 3, i.exercise, 10, 8, 8, 8)))
    const sums = {
      klatka: 6, najszerszy: 4.5, 'górne plecy': 4.5, 'bark boczny': 6, 'bark przedni': 3, 'bark tylny': 3,
      biceps: 6, triceps: 6, czworogłowe: 6, dwugłowe: 6, pośladki: 3, core: 9,
    }
    expect(L.weeklyVolume(week, at(5))).toEqual(sums)
    expect(L.planVolume([A, B])).toEqual(sums) // cel tygodnia to ten sam rachunek
  })
})

describe('26. podsumowanie treningu', () => {
  const log = [
    ...sets(1, 'suwnica', 100, 8, 8, 7), ...sets(1, 'wznosy', 9, 12, 12), ...sets(1, 'uginanie-nog', 40, 10),
    ...sets(8, 'suwnica', 100, 9, 8, 7), ...sets(8, 'wznosy', 9, 12, 12), ...sets(8, 'uginanie-nog', 37.5, 12), ...sets(8, 'ab-wheel', 0, 10),
    ...sets(15, 'suwnica', 105, 6),
  ]
  test('rekord to więcej kg albo więcej powtórzeń; pierwszy i wyrównany się nie liczą, późniejsze treningi też nie', () => {
    expect(L.newRecords(log, 't1')).toEqual([])
    expect(L.newRecords(log, 't8').map((r) => [r.exercise, r.now.reps, r.was.reps])).toEqual([['suwnica', 9, 8]])
    expect(L.newRecords(log, 't15').map((r) => [r.exercise, r.now.kg, r.was.kg])).toEqual([['suwnica', 105, 100]])
    expect(L.newRecords(log, 'nie ma')).toEqual([])
  })
  test('rozgrzewka nie ustanawia rekordu', () => {
    expect(L.newRecords([...log, { workout: 't15', exercise: 'wznosy', kg: 20, reps: 5, time: at(15) + 9, warmup: true }], 't15')).toHaveLength(1)
  })
  test('porównanie z poprzednim treningiem; bez poprzedniego nie ma oceny', () => {
    expect(L.compareSessions(log, 't8', 't1').map((c) => [c.exercise, c.verdict])).toEqual([['suwnica', 'lepiej'], ['wznosy', 'utrzymane'], ['uginanie-nog', 'spadek'], ['ab-wheel', undefined]])
    expect(L.compareSessions(log, 't1').map((c) => c.verdict)).toEqual([undefined, undefined, undefined])
  })
})

describe('27. statystyki ćwiczenia', () => {
  test('1RM z serii 1–12 powtórzeń, najlepsza nie musi być najcięższa', () => {
    // 100 × (1 + 12/30) = 140 > 110 × (1 + 3/30) = 121; 13 powtórzeń się nie liczy
    expect(L.exerciseStats([...sets(1, 'suwnica', 110, 3), ...sets(1, 'suwnica', 100, 12, 13)], 'suwnica')).toMatchObject([{ oneRm: 140, top: { kg: 110 }, volume: 330 + 1200 + 1300, reps: 28 }])
    expect(L.exerciseStats(sets(1, 'suwnica', 100, 1), 'suwnica')[0].oneRm).toBe(100)
    expect(L.exerciseStats(sets(1, 'wznosy', 9, 13, 15), 'wznosy')[0].oneRm).toBeUndefined()
    expect(L.exerciseStats(sets(1, 'ab-wheel', 0, 10), 'ab-wheel')[0].oneRm).toBeUndefined()
  })
  test('bez 1RM i objętości w kg: podciąganie i ćwiczenia bez skoku ciężaru', () => {
    expect(['podciaganie', 'ab-wheel', 'unoszenie-nog', 'suwnica', 'sciaganie'].map(L.bodyweight)).toEqual([true, true, true, false, false])
  })
  test('zmiana: ostatnie 30 dni wobec poprzednich 30, na granicy dnia', () => {
    const now = at(61)
    const p = (daysBack: number, value: number) => ({ time: at(61 - daysBack), value })
    expect(L.monthChange([p(59, 100), p(30, 90), p(29, 110), p(0, 105)], now)).toBe(10)
    expect(L.monthChange([p(60, 200), p(31, 100), p(3, 100)], now)).toBe(0) // sprzed 60 dni już się nie liczy
    expect(L.monthChange([p(40, 100), p(2, 90)], now)).toBe(-10)
    expect(L.monthChange([p(3, 100)], now)).toBeUndefined()
    expect(L.monthChange([p(40, 100)], now)).toBeUndefined()
    expect(L.monthChange([], now)).toBeUndefined()
  })
})

describe('2. podwójna progresja', () => {
  const goal = (log: L.SetLog[], code = 'A1') => L.targets(log, item(code)).sets.map((s) => `${s.kg}×${s.reps}`)
  test('bez historii: dolna granica, ciężar do wpisania', () => {
    expect(goal([])).toEqual(['undefined×6', 'undefined×6', 'undefined×6'])
  })
  test('8, 8, 7 → cel 9, 9, 8', () => {
    expect(goal(sets(1, 'suwnica', 100, 8, 8, 7))).toEqual(['100×9', '100×9', '100×8'])
  })
  test('10, 10, 9 = ten sam ciężar; 10, 10, 10 = +skok i dolna granica', () => {
    expect(goal(sets(1, 'suwnica', 100, 10, 10, 9))).toEqual(['100×10', '100×10', '100×10'])
    expect(goal(sets(1, 'suwnica', 100, 10, 10, 10))).toEqual(['105×6', '105×6', '105×6'])
  })
  test('dwie serie to za mało na skok', () => {
    expect(L.targets(sets(1, 'suwnica', 100, 10, 10), item('A1')).progressed).toBe(false)
  })
  test('ab wheel: progresja zakresem, bez dokładania kg', () => {
    expect(L.targets(sets(1, 'ab-wheel', 0, 12, 12, 12), item('A6'))).toMatchObject({ progressed: true, sets: [{ kg: 0, reps: 6 }, { kg: 0, reps: 6 }, { kg: 0, reps: 6 }] })
  })
  test('ocena serii: utrzymanie to sukces, regresja to spadek ciężaru', () => {
    const prev = { kg: 100, reps: 8 }
    expect([[100, 8], [100, 9], [105, 6], [100, 7], [95, 10]].map(([kg, reps]) => L.compare(prev, { kg, reps })))
      .toEqual(['utrzymane', 'lepiej', 'lepiej', 'mniej powtórzeń', 'spadek'])
  })
})

describe('3. i 12. spadek ciężaru w ćwiczeniach głównych', () => {
  // tydzień 1: poziom wyjściowy, tydzień 2 i 3: niżej
  const log = [
    ...sets(1, 'suwnica', 100, 8), ...sets(4, 'rdl', 80, 8),
    ...sets(8, 'suwnica', 95, 8), ...sets(11, 'rdl', 75, 8),
    ...sets(15, 'suwnica', 95, 8), ...sets(18, 'rdl', 75, 8),
  ]
  test('sygnał pojawia się dokładnie w 2. tygodniu spadku', () => {
    expect(L.strengthSignal(log.slice(0, 4), at(12))).toBe(false)
    expect(L.strengthSignal(log, at(19))).toBe(true)
    expect(L.strengthSignal(log, at(22))).toBe(true) // poniedziałek przed treningiem: sygnał nie znika
    expect(L.strengthSignal(log, at(30))).toBe(false) // dane przestarzałe
  })
  test('jedno ćwiczenie to za mało', () => {
    expect(L.strengthSignal(log.filter((s) => s.exercise === 'suwnica'), at(19))).toBe(false)
  })
  test('edycja serii sprzed 2 tygodni zmienia sygnał', () => {
    const edited = log.map((s) => (s.exercise === 'rdl' && s.workout === 't11' ? { ...s, kg: 80 } : s))
    expect(L.strengthSignal(edited, at(19))).toBe(false)
  })
})

describe('4. ważenia', () => {
  test('średnia od 3 pomiarów i tempo', () => {
    const w = [...weigh(1, 80.2, 80, 79.8), ...weigh(8, 79.6, 79.5, 79.4)]
    expect([...L.weeklyAverages(w).values()]).toEqual([80, 79.5])
    expect(L.weightRate(w)).toBe(0.5)
    expect(L.weeklyAverages(weigh(1, 80, 80)).size).toBe(0)
  })
  test('sygnał dopiero po 2 tygodniach powyżej 0,7 kg; równe 0,7 nie ostrzega', () => {
    const fast = [...weigh(1, 80, 80, 80), ...weigh(8, 79.2, 79.2, 79.2), ...weigh(15, 78.4, 78.4, 78.4)]
    expect(L.weightSignal(fast.slice(0, 6), at(14))).toBe(false)
    expect(L.weightSignal(fast, at(18))).toBe(true)
    const edge = [...weigh(1, 80, 80, 80), ...weigh(8, 79.3, 79.3, 79.3), ...weigh(15, 78.6, 78.6, 78.6)]
    expect(L.weightSignal(edge, at(18))).toBe(false)
  })
})

describe('5. protokół 14 dni', () => {
  const after = (second: number) => L.protocol14([...weigh(1, 80, 80, 80), ...weigh(8, second, second, second)], '2027-03-01', at(15))
  test('4 przypadki z tabeli PDF i luka 0,6–0,7', () => {
    expect(after(79.2)).toMatchObject({ loss: 0.8, action: 'Dodaj 250 kcal (węglowodany)' })
    expect(after(79.5)).toMatchObject({ loss: 0.5, action: 'Nic nie zmieniaj' })
    expect(after(79.35)).toMatchObject({ loss: 0.65, action: 'Nic nie zmieniaj' })
    expect(after(79.7)?.meaning).toBe('Deficyt lekko za mały')
    expect(after(79.9)?.meaning).toBe('Deficyt zbyt mały lub błąd pomiaru podaży')
  })
  test('przed 14. dniem nic; za mało pomiarów to komunikat', () => {
    expect(L.protocol14(weigh(1, 80, 80, 80), '2027-03-01', at(14))).toBeUndefined()
    expect(L.protocol14(weigh(1, 80, 80, 80), '2027-03-01', at(15))?.meaning).toBe('Za mało pomiarów')
  })
})

describe('6. i 7. przebieg treningu', () => {
  const steps = L.workoutSteps(A)
  const label = (s: (typeof steps)[number]) => `${s.item.code}.${s.set} ${s.rest}`
  test('ćwiczenie poza kolejką: najpierw ono (superseria razem), potem powrót do pominiętych', () => {
    const order = (first?: string, ...done: string[]) => L.upcoming(steps, new Set(done), first).map((s) => `${s.item.code}.${s.set}`)
    expect(order()).toEqual(steps.map((s) => `${s.item.code}.${s.set}`))
    expect(order('A4', 'A1.1').slice(0, 6)).toEqual(['A4.1', 'A4.2', 'A4.3', 'A1.2', 'A1.3', 'A2.1'])
    expect(order('A4', 'A1.1', 'A4.1', 'A4.2', 'A4.3')[0]).toBe('A1.2')
    for (const code of ['A5', 'A6']) expect(order(code).slice(0, 7)).toEqual(['A5.1', 'A6.1', 'A5.2', 'A6.2', 'A5.3', 'A6.3', 'A1.1'])
    expect(order('A4')).toHaveLength(21)
    expect(order('nie ma')).toEqual(order())
  })
  test('21 serii, timer od dolnej granicy przerwy', () => {
    expect(steps).toHaveLength(21)
    expect(label(steps[3])).toBe('A2.1 150') // 2,5–3 min
  })
  test('superseria: A5, od razu A6, potem 90 s', () => {
    expect(steps.slice(12, 18).map(label)).toEqual(['A5.1 0', 'A6.1 90', 'A5.2 0', 'A6.2 90', 'A5.3 0', 'A6.3 90'])
  })
  test('superseria z różną liczbą serii: każde ćwiczenie ma tyle, ile w planie', () => {
    const pair = (a5: number, a6: number) => L.workoutSteps({ ...A, items: A.items.filter((i) => ['A5', 'A6'].includes(i.code)).map((i) => ({ ...i, rir: i.rir.slice(0, i.code === 'A5' ? a5 : a6) })) }).map(label)
    expect(pair(3, 2)).toEqual(['A5.1 0', 'A6.1 90', 'A5.2 0', 'A6.2 90', 'A5.3 90'])
    expect(pair(1, 3)).toEqual(['A5.1 0', 'A6.1 90', 'A6.2 90', 'A6.3 90'])
  })
  test('zmiana przerwy w planie zmienia timer; 8. ćwiczenie lub 4. seria = ostrzeżenie', () => {
    const changed = { ...A, items: [{ ...A.items[0], rest: [120, 120] as [number, number] }] }
    expect(L.workoutSteps(changed)[0].rest).toBe(120)
    expect(L.overLimit(A.items)).toBe(false)
    expect(L.overLimit([...A.items, B.items[0]])).toBe(true)
    expect(L.overLimit([{ ...A.items[0], rir: ['1', '1', '1', '1'] }])).toBe(true)
  })
})

test('2. podpowiedź: zostaw albo dołóż', () => {
  expect(L.advice([], item('A1'), 'suwnica')).toBeUndefined()
  expect(L.advice(sets(1, 'suwnica', 100, 8, 8, 7), item('A1'), 'suwnica'))
    .toEqual({ progressed: false, keep: { kg: 100, reps: 9 }, up: { kg: 105, reps: 6 }, hi: 10 })
  expect(L.advice(sets(1, 'suwnica', 100, 10, 10, 10), item('A1'), 'suwnica'))
    .toEqual({ progressed: true, keep: { kg: 100, reps: 10 }, up: { kg: 105, reps: 6 }, hi: 10 })
  expect(L.advice(sets(1, 'ab-wheel', 0, 12, 12, 12), item('A6'), 'ab-wheel')?.up).toBeUndefined()
})

test('po dołożeniu ciężaru w 1. serii kolejne trzymają dzisiejsze powtórzenia', () => {
  const log = [...sets(1, 'suwnica', 100, 8, 8, 7), ...sets(8, 'suwnica', 105, 6)]
  expect(L.nextTarget(log, 't8', item('A1'), 'suwnica', 2)).toMatchObject({ kg: 105, reps: 6 })
})

test('8. zamiennik ma własną historię i cel', () => {
  const log = [...sets(1, 'suwnica', 100, 10, 10, 10), ...sets(8, 'hack-squat', 60, 7, 7, 7)]
  expect(L.history(log, 'suwnica')).toHaveLength(1)
  expect(L.targets(log, item('A1'), 'hack-squat').sets[0]).toMatchObject({ kg: 60, reps: 8 })
  expect(L.targets(log, item('A1')).sets[0]).toMatchObject({ kg: 105, reps: 6 })
})

test('9. rozgrzewka nie liczy się do sum, rekordów ani celów', () => {
  const log = sets(1, 'suwnica', 100, 8, 8, 7)
  const warm: L.SetLog = { workout: 't1', exercise: 'suwnica', kg: 200, reps: 20, time: at(1) - 1, warmup: true }
  expect(L.record([warm, ...log], 'suwnica')?.kg).toBe(100)
  expect(L.sessionSummary([warm, ...log], 't1').sets).toBe(3)
  expect(L.weeklyVolume([warm, ...log], at(2))).toEqual(L.weeklyVolume(log, at(2)))
  expect(L.targets([warm, ...log], item('A1'))).toEqual(L.targets(log, item('A1')))
})

test('10. B wcześniej niż 48 h po A', () => {
  expect([24, 48, 72].map((h) => L.tooSoonAfterA(at(1), at(1) + h * 3_600_000))).toEqual([true, false, false])
})

test('11. kalendarz fazy: daty graniczne', () => {
  const day = (n: number) => L.phaseStatus('2027-03-01', at(n))
  expect(day(0)).toBeUndefined()
  expect(day(1)).toEqual({ week: 1, deload: 'jeszcze nie', end: 'trwa' })
  expect(day(36)).toEqual({ week: 6, deload: 'czas na deload', end: 'trwa' })
  expect(day(50)).toEqual({ week: 8, deload: 'czas na deload', end: 'można kończyć' })
  expect(day(57)).toEqual({ week: 9, deload: 'zaległy', end: 'można kończyć' })
  expect(day(85)).toEqual({ week: 13, deload: 'zaległy', end: 'koniec fazy' })
  expect(L.phaseStatus('2027-03-01', at(57), '2027-04-12')?.deload).toBe('jeszcze nie')
})

describe('cel w trakcie treningu', () => {
  const next = (log: L.SetLog[], number: number, exercise = 'suwnica') => {
    const t = L.nextTarget(log, 't8', item('A1'), exercise, number)
    return `${t.kg}×${t.reps}`
  }
  test('pierwszy raz: ciężar do wpisania, potem przenosi się na kolejne serie', () => {
    expect(next([], 1)).toBe('undefined×6')
    expect(next(sets(8, 'suwnica', 90, 8), 2)).toBe('90×8')
  })
  test('z historią: seria zgodna z celem → cel z historii; inny ciężar dziś → dzisiejszy', () => {
    const before = sets(1, 'suwnica', 100, 8, 8, 7)
    expect(next([...before, ...sets(8, 'suwnica', 100, 9)], 3)).toBe('100×8')
    expect(next([...before, ...sets(8, 'suwnica', 95, 9)], 2)).toBe('95×9')
  })
  test('ćwiczenie bez kg startuje od 0', () => {
    expect(L.nextTarget([], 't8', item('A6'), 'ab-wheel', 1).kg).toBe(0)
  })
})

describe('tydzień deloadu', () => {
  test('o serię mniej w każdym ćwiczeniu, najmniej jedna', () => {
    expect([A, B].map((p) => L.workoutSteps(L.deloadPlan(p)).length)).toEqual([14, 14])
    expect(L.deloadPlan(A).items[0].rir).toEqual(['2', '2'])
    expect(L.deloadPlan({ ...A, items: [{ ...A.items[0], rir: ['1'] }] }).items[0].rir).toEqual(['1'])
    expect(L.workoutSteps(A)).toHaveLength(21) // plan zostaje nietknięty
  })
  test('trwa 7 dni od startu', () => {
    const end = Date.parse('2027-03-07')
    expect([at(1, 0), at(7, 23)].map((now) => L.deloadEnd('2027-03-01', now))).toEqual([end, end])
    expect([at(8, 0), new Date(2027, 1, 28, 23).getTime()].map((now) => L.deloadEnd('2027-03-01', now))).toEqual([undefined, undefined])
    expect(L.deloadEnd(undefined, at(1))).toBeUndefined()
  })
  test('w deloadzie to samo co ostatnio, a po nim cele z ostatniego zwykłego treningu', () => {
    const log = [...sets(1, 'suwnica', 100, 10, 10, 10), ...sets(8, 'suwnica', 90, 8, 8)] // t8 to deload, lżejszy niż zwykle
    const workouts = [{ id: 't1' }, { id: 't8', deload: true as const }, { id: 't15' }]
    const during = L.withoutDeload(log, workouts, 't8')
    expect(during).toHaveLength(5)
    expect(L.nextTarget(log.slice(0, 3), 't8', L.deloadPlan(A).items[0], 'suwnica', 1, true)).toEqual({ kg: 100, reps: 10, rir: '2' })
    const after = L.withoutDeload(log, workouts, 't15')
    expect(L.nextTarget(after, 't15', item('A1'), 'suwnica', 1)).toEqual({ kg: 105, reps: 6, rir: '2' })
  })
  test('deload sprzed startu fazy nie przyspiesza przypomnienia', () => {
    expect(L.phaseStatus('2027-03-01', at(1), '2026-12-01')?.deload).toBe('jeszcze nie')
  })
})

describe('tydzień na starcie', () => {
  const at = (day: string, hour = 18) => new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).getTime()
  const set = (workout: string, item: string, time: number, extra = {}) => ({ workout, item, exercise: 'suwnica', kg: 100, reps: 10, time, ...extra })

  test('liczy od poniedziałku, bez rozgrzewek, z objętością poprzedniego tygodnia', () => {
    // 1.03.2027 to poniedziałek
    const sets = [set('w0', 'A1', at('2027-02-28', 23)), set('w1', 'A1', at('2027-03-01', 0)), set('w1', 'A1', at('2027-03-01', 1), { warmup: true }), set('w2', 'B1', at('2027-03-07', 23)), set('w2', 'B1', at('2027-03-07', 23) + 1)]
    expect(L.weekTotals(sets, at('2027-03-07'))).toEqual({ workouts: ['w1', 'w2'], sets: 3, volume: 3000, previousVolume: 1000 })
    expect(L.weekTotals([], at('2027-03-07'))).toEqual({ workouts: [], sets: 0, volume: 0, previousVolume: 0 })
  })

  test('talerze: zrobione serie każdego ćwiczenia, najwyżej tyle, ile jest w planie', () => {
    const plan = A
    const sets = [1, 2, 3, 4].map((n) => set('w1', 'A1', n)).concat(set('w1', 'A2', 5), set('w1', 'A2', 6, { warmup: true }), set('inny', 'A3', 7))
    expect(L.platesOf(plan, sets, 'w1').map((p) => p.done)).toEqual([3, 1, 0, 0, 0, 0, 0])
    expect(L.platesOf(plan, []).every((p) => p.done === 0 && p.of === 3)).toBe(true)
  })
})

describe('36. bieg i boks: zasady tygodnia z PDF', () => {
  const d = (n: number) => `2027-03-${String(n).padStart(2, '0')}`
  const run = (n: number, km: number, hard?: true): L.Activity => ({ date: d(n), kind: 'bieg', km, ...(hard && { hard }) })
  const box = (n: number): L.Activity => ({ date: d(n), kind: 'boks' })
  const train = (n: number, plan: 'A' | 'B') => ({ plan, start: at(n), end: at(n, 19) })

  test('tydzień od poniedziałku, także w niedzielę i przy zmianie czasu', () => {
    expect(L.weekDates(at(7, 23))).toEqual([1, 2, 3, 4, 5, 6, 7].map(d))
    expect(L.weekDates(at(28, 23))).toEqual([22, 23, 24, 25, 26, 27, 28].map(d)) // 28.03.2027: zmiana czasu
  })
  test('kalendarz: puste miejsca przed pierwszym dniem, długość miesiąca, przełom roku', () => {
    expect(L.monthDates(at(1))).toMatchObject({ empty: 0, dates: { length: 31, 0: '2027-03-01', 30: '2027-03-31' } }) // poniedziałek
    expect(L.monthDates(at(31), -1)).toMatchObject({ empty: 0, dates: { length: 28, 27: '2027-02-28' } }) // 31 marca minus miesiąc to luty
    expect(L.monthDates(at(31), 1)).toMatchObject({ empty: 3, dates: { length: 30 } }) // 1 kwietnia: czwartek
    expect(L.monthDates(at(1), -3)).toMatchObject({ empty: 1, dates: { length: 31, 0: '2026-12-01' } })
  })
  test('ciężki bieg: ostrzeżenie w dniu treningu i dzień po, dwa dni po już nie; spokojny wolno', () => {
    const rules = (a: L.Activity) => L.weekRules([a], [train(2, 'B')], at(2)).length
    expect([run(2, 14, true), run(3, 14, true), run(4, 14, true), run(3, 8)].map(rules)).toEqual([1, 1, 0, 0])
  })
  test('siłownia dzień po ciężkim biegu, także przez granicę tygodnia; po zrobionym treningu już nie przypomina', () => {
    expect(L.hardRunYesterday([run(7, 14, true)], [], at(8))).toBe(true)
    expect(L.hardRunYesterday([run(7, 14, true)], [train(8, 'A')], at(8))).toBe(false)
    expect(L.hardRunYesterday([run(7, 14, true)], [], at(9))).toBe(false)
    expect(L.hardRunYesterday([run(7, 8), box(7)], [], at(8))).toBe(false)
  })
  test('dwa wpisy z tym samym ostrzeżeniem dają je raz', () => {
    const a = [{ plan: 'A' as const, start: at(1, 17), end: at(1, 18) }]
    expect(L.weekRules([box(1), box(2)], a, at(1, 19))).toHaveLength(1)
  })
  test('boks 24 h po Treningu A z dokładną godziną; po B wolno od razu', () => {
    expect(L.weekRules([box(3)], [train(2, 'A')], at(3, 9))).toEqual(['Boks najwcześniej 3 marca o 19:00, czyli 24 h po Treningu A.'])
    expect(L.weekRules([box(3)], [train(2, 'A')], at(3, 20))).toEqual([])
    expect(L.weekRules([box(4)], [train(2, 'A')], at(3))).toEqual([])
    expect(L.weekRules([box(3)], [train(2, 'B')], at(3, 9))).toEqual([])
  })
  test('kilometry: 30 to jeszcze nie za dużo; inne tygodnie się nie liczą', () => {
    expect(L.weekRules([run(2, 8), run(5, 8), run(6, 14)], [], at(7))).toEqual([])
    expect(L.weekRules([run(2, 8), run(5, 8), run(6, 14.5)], [], at(7))).toEqual(['W tym tygodniu 30,5 km biegu. Plan: najwyżej 30 km.'])
    expect(L.weekRules([run(2, 20), run(9, 20)], [], at(7))).toEqual([])
  })
})

describe('39. podsumowanie miesiąca', () => {
  const time = (date: string) => new Date(`${date}T18:00`).getTime()
  const train = (id: string, date: string, kg: number) => ({
    workout: { id, plan: 'A' as const, start: time(date), end: time(date) + 1 },
    sets: [8, 8].map((reps, i) => ({ workout: id, exercise: 'suwnica', kg, reps, time: time(date) + i })),
  })
  const all = [train('a', '2026-12-30', 50), train('b', '2026-12-31', 60), train('c', '2027-01-01', 55), train('d', '2027-01-31', 65)]
  const weighings = [['2026-12-31', 90], ['2027-01-04', 80], ['2027-01-05', 81], ['2027-01-06', 82], ['2027-01-11', 70], ['2027-01-18', 79], ['2027-01-19', 80], ['2027-01-20', 79.5]].map(([date, kg]) => ({ date, kg }) as L.Weighing)
  const activities: L.Activity[] = [{ date: '2026-12-31', kind: 'bieg', km: 9 }, { date: '2027-01-01', kind: 'bieg', km: 5.1 }, { date: '2027-01-31', kind: 'bieg', km: 4.2 }, { date: '2027-01-15', kind: 'boks' }]
  const data = { workouts: all.map((x) => x.workout), sets: all.flatMap((x) => x.sets), activities, weighings }
  const january = new Date(2027, 0, 15).getTime()
  test('przełom roku: pierwszy i ostatni dzień miesiąca należą do niego, rekord liczy się wobec całej historii', () => {
    // 55 kg po 60 kg to nie rekord, 65 kg już tak; waga: średnie tygodni 81 i 79,5, tydzień z jednym ważeniem odpada
    expect(L.monthSummary(data, L.monthDates(january).dates)).toEqual({ workouts: 2, volume: 16 * 55 + 16 * 65, records: 1, km: 9.3, boks: 1, weight: -1.5 })
    expect(L.monthSummary(data, L.monthDates(january, -1).dates)).toEqual({ workouts: 2, volume: 16 * 50 + 16 * 60, records: 1, km: 9, boks: 0, weight: undefined })
  })
  test('pusty miesiąc i dni, które dopiero będą', () => {
    expect(L.monthSummary(data, L.monthDates(january, -2).dates)).toEqual({ workouts: 0, volume: 0, records: 0, km: 0, boks: 0, weight: undefined })
    expect(L.monthSummary(data, L.monthDates(january).dates.filter((d) => d <= '2027-01-15'))).toMatchObject({ workouts: 1, km: 5.1, boks: 1, weight: undefined })
  })
})
