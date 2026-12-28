// Obliczenia z zasad PDF. Nic tu nie jest zapisywane: wszystko liczy się z serii i ważeń przy każdym użyciu.
import { dayText, isoDate, kgText } from './format'
import { exercises, LIMIT, type Muscle, type Plan, type PlanItem } from './plan'

export type SetLog = { workout: string; exercise: string; kg: number; reps: number; time: number; warmup?: boolean }
export type Weighing = { date: string; kg: number } // date: 'rrrr-mm-dd'
export type Activity = { id?: number; date: string; kind: 'bieg' | 'boks'; km?: number; hard?: true } // hard: długi lub szybki bieg

// ---- daty: numer dnia kalendarzowego, żeby zmiana czasu nie przesuwała tygodni ----
const DAY = 86_400_000
const dayOf = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY }
const dayOfDate = (date: string) => Date.parse(date) / DAY
export const weekOf = (day: number) => Math.floor((day + 3) / 7) // tydzień od poniedziałku (1.01.1970 to czwartek)
const round = (x: number) => Math.round(x * 100) / 100
const average = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

// ---- historia ----
const working = (sets: SetLog[]) => sets.filter((s) => !s.warmup).sort((a, b) => a.time - b.time)

/** Treningi z danym ćwiczeniem, od najstarszego. Zamiennik ma inne id, więc własną historię. */
export function history(sets: SetLog[], exercise: string): SetLog[][] {
  const byWorkout = new Map<string, SetLog[]>()
  for (const s of working(sets)) if (s.exercise === exercise) byWorkout.set(s.workout, [...(byWorkout.get(s.workout) ?? []), s])
  return [...byWorkout.values()]
}

/** Najcięższa seria; przy remisie ta z większą liczbą powtórzeń. */
export function record(sets: SetLog[], exercise: string): SetLog | undefined {
  return working(sets.filter((s) => s.exercise === exercise)).sort((a, b) => b.kg - a.kg || b.reps - a.reps)[0]
}

const volumeOf = (sets: SetLog[]) => Math.round(sets.reduce((sum, s) => sum + s.kg * s.reps, 0))
const repsOf = (sets: SetLog[]) => sets.reduce((sum, s) => sum + s.reps, 0)

/** Liczba serii, objętość (kg × powtórzenia) i godzina ostatniej serii w treningu. */
export function sessionSummary(sets: SetLog[], workout: string) {
  const done = working(sets.filter((s) => s.workout === workout))
  return { sets: done.length, volume: volumeOf(done), last: done.at(-1)?.time }
}

/** Rekordy pobite w treningu. Pierwszy wynik w ćwiczeniu i wyrównany rekord się nie liczą. */
export function newRecords(sets: SetLog[], workout: string) {
  const mine = working(sets.filter((s) => s.workout === workout))
  const before = mine.length ? sets.filter((s) => s.workout !== workout && s.time < mine[0].time) : []
  return [...new Set(mine.map((s) => s.exercise))].flatMap((exercise) => {
    const now = record(mine, exercise)!
    const was = record(before, exercise)
    return was && (now.kg > was.kg || (now.kg === was.kg && now.reps > was.reps)) ? [{ exercise, now, was }] : []
  })
}

/** Ćwiczenia z treningu na tle wcześniejszego: największy ciężar, a przy równym suma powtórzeń. */
export function compareSessions(sets: SetLog[], workout: string, previous?: string) {
  const byExercise = (id?: string) => Map.groupBy(working(sets.filter((s) => s.workout === id)), (s) => s.exercise)
  const total = (done: SetLog[]) => ({ kg: Math.max(...done.map((s) => s.kg)), reps: repsOf(done) })
  const before = byExercise(previous)
  return [...byExercise(workout)].map(([exercise, done]) => {
    const was = before.get(exercise)
    return { exercise, sets: done, verdict: was && compare(total(was), total(done)) }
  })
}

// ---- statystyki ćwiczenia ----
/** Masa ciała też pracuje, a jej nie znamy: przy tych ćwiczeniach 1RM i objętość w kg byłyby zmyślone. */
export const bodyweight = (exercise: string) => exercise === 'podciaganie' || !exercises[exercise].stepKg

/** Wyniki z każdego treningu. 1RM ze wzoru Epleya, tylko z serii 1–12 powtórzeń (dłuższe zawyżają), do 0,5 kg. */
export function exerciseStats(sets: SetLog[], exercise: string) {
  return history(sets, exercise).map((done) => {
    const max = done.filter((s) => s.kg > 0 && s.reps >= 1 && s.reps <= 12).map((s) => (s.reps === 1 ? s.kg : s.kg * (1 + s.reps / 30)))
    return {
      time: done[0].time,
      top: record(done, exercise)!,
      oneRm: max.length ? Math.round(Math.max(...max) * 2) / 2 : undefined,
      volume: volumeOf(done),
      reps: repsOf(done),
    }
  })
}

export const daysAgo = (time: number, now: number) => dayOf(now) - dayOf(time)

/** Najlepszy wynik z ostatnich 30 dni wobec poprzednich 30, w procentach. Pusty okres = brak porównania. */
export function monthChange(points: { time: number; value: number }[], now: number): number | undefined {
  const best = (from: number) => Math.max(0, ...points.filter((p) => { const d = daysAgo(p.time, now); return d >= from && d < from + 30 }).map((p) => p.value))
  const [cur, prev] = [best(0), best(30)]
  return cur && prev ? Math.round((cur / prev - 1) * 100) : undefined
}

/** Serie efektywne na grupę mięśni: bezpośrednie + 0,5 × pośrednie; każda seria to jedno ćwiczenie na liście. */
function effective(done: string[]): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {}
  for (const id of done) {
    const e = exercises[id]
    for (const m of e.direct) out[m] = (out[m] ?? 0) + 1
    for (const m of e.indirect ?? []) out[m] = (out[m] ?? 0) + 0.5
  }
  return out
}
export const weeklyVolume = (sets: SetLog[], now: number) =>
  effective(sets.filter((s) => !s.warmup && weekOf(dayOf(s.time)) === weekOf(dayOf(now))).map((s) => s.exercise))
/** Tyle samo liczone z planu: cel tygodnia. */
export const planVolume = (plans: Plan[]) => effective(plans.flatMap((p) => p.items.flatMap((i) => i.rir.map(() => i.exercise))))

/** Ten tydzień od poniedziałku; objętość poprzedniego tygodnia jest dla niej tłem. */
export function weekTotals(sets: SetLog[], now: number) {
  const inWeek = (week: number) => sets.filter((s) => !s.warmup && weekOf(dayOf(s.time)) === week)
  const week = weekOf(dayOf(now))
  const done = working(inWeek(week))
  return { workouts: [...new Set(done.map((s) => s.workout))], sets: done.length, volume: volumeOf(done), previousVolume: volumeOf(inWeek(week - 1)) }
}

/** Ile serii z każdej pozycji planu jest zrobionych w treningu (talerze na sztandze). */
export const platesOf = (plan: Plan, sets: (SetLog & { item: string })[], workout?: string) =>
  plan.items.map((i) => ({ done: Math.min(i.rir.length, sets.filter((s) => s.workout === workout && s.item === i.code && !s.warmup).length), of: i.rir.length }))

// ---- bieg i boks (zasady tygodnia z PDF, str. 8) ----
export const KM_MAX = 30 // „30 km to sufit, nie punkt wyjścia”

/** Daty bieżącego tygodnia od poniedziałku do niedzieli. */
export function weekDates(now: number): string[] {
  const monday = weekOf(dayOf(now)) * 7 - 3
  return Array.from({ length: 7 }, (_, i) => new Date((monday + i) * DAY).toISOString().slice(0, 10))
}

/** Miesiąc przesunięty o `shift`: jego daty i liczba pustych miejsc przed pierwszym dniem (tydzień od poniedziałku). */
export function monthDates(now: number, shift = 0) {
  const d = new Date(now), first = new Date(d.getFullYear(), d.getMonth() + shift, 1)
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return { empty: (first.getDay() + 6) % 7, dates: Array.from({ length: days }, (_, i) => isoDate(new Date(first.getFullYear(), first.getMonth(), i + 1).getTime())) }
}

type Session = { plan: Plan['id']; start: number; end?: number }

/** Miesiąc w liczbach, dla podanych dni. Zmiana wagi: od pierwszej do ostatniej średniej tygodniowej (min. 3 ważenia w tygodniu). */
export function monthSummary({ workouts, sets, activities, weighings }: { workouts: (Session & { id: string })[]; sets: SetLog[]; activities: Activity[]; weighings: Weighing[] }, dates: string[]) {
  const days = new Set(dates)
  const mine = workouts.filter((w) => days.has(isoDate(w.start)))
  const others = activities.filter((a) => days.has(a.date))
  const weeks = [...weeklyAverages(weighings.filter((w) => days.has(w.date)))].sort(([a], [b]) => a - b).map(([, kg]) => kg)
  return {
    workouts: mine.length,
    volume: mine.reduce((sum, w) => sum + sessionSummary(sets, w.id).volume, 0),
    records: mine.reduce((sum, w) => sum + newRecords(sets, w.id).length, 0),
    km: round(others.reduce((sum, a) => sum + (a.km ?? 0), 0)),
    boks: others.filter((a) => a.kind === 'boks').length,
    weight: weeks.length > 1 ? round(weeks.at(-1)! - weeks[0]) : undefined,
  }
}

/** Ostrzeżenia do biegu i boksu dziś i w następnych dniach; na to, co minęło, nie ma już wpływu. */
export function weekRules(activities: Activity[], workouts: Session[], now: number): string[] {
  const out: string[] = []
  const week = weekDates(now)
  for (const a of [...activities].sort((x, y) => x.date.localeCompare(y.date))) {
    const day = dayOfDate(a.date)
    if (day < dayOf(now)) continue
    const near = workouts.filter((w) => dayOf(w.start) === day || dayOf(w.start) === day - 1)
    if (a.hard && near.length) out.push(`Bieg ${dayText(day * DAY)} jest za blisko siłowni. Długi lub szybki: nigdy do 24 h po treningu ani dzień przed nim.`)
    const lastA = near.filter((w) => w.plan === 'A').at(-1)
    const from = lastA && (lastA.end ?? lastA.start) + DAY
    if (a.kind === 'boks' && from && from > now) out.push(`Boks najwcześniej ${dayText(from)} o ${new Date(from).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}, czyli 24 h po Treningu A.`)
  }
  const km = round(activities.filter((a) => week.includes(a.date)).reduce((sum, a) => sum + (a.km ?? 0), 0))
  if (km > KM_MAX) out.push(`W tym tygodniu ${kgText(km)} km biegu. Plan: najwyżej ${KM_MAX} km.`)
  return [...new Set(out)] // boks dziś i jutro po tym samym treningu A to jedno ostrzeżenie
}

/** Dzień po długim lub szybkim biegu nie jest dniem na siłownię. */
export const hardRunYesterday = (activities: Activity[], workouts: Session[], now: number) =>
  activities.some((a) => a.hard && dayOfDate(a.date) === dayOf(now) - 1) && !workouts.some((w) => dayOf(w.start) === dayOf(now))

// ---- cele i podwójna progresja ----
/**
 * Cele na następny trening. Wszystkie serie w górnej granicy → +skok i dolna granica.
 * W przeciwnym razie ten sam ciężar i o 1 powtórzenie więcej niż ostatnio (decyzja użytkownika).
 * W deloadzie dokładnie to, co ostatnio.
 */
export function targets(sets: SetLog[], item: PlanItem, exercise = item.exercise, deload = false) {
  const [lo, hi] = item.reps
  const last = history(sets, exercise).at(-1)
  if (!last) return { progressed: false, sets: item.rir.map((rir) => ({ kg: undefined as number | undefined, reps: lo, rir })) }
  const top = Math.max(...last.map((s) => s.kg))
  const progressed = !deload && last.filter((s) => s.kg === top && s.reps >= hi).length >= item.rir.length
  return {
    progressed,
    sets: item.rir.map((rir, i) => {
      const prev = last[i] ?? last[last.length - 1]
      return progressed
        ? { kg: top + (exercises[exercise].stepKg ?? 0) as number | undefined, reps: lo, rir }
        : { kg: prev.kg as number | undefined, reps: deload ? prev.reps : Math.min(prev.reps + 1, hi), rir }
    }),
  }
}

/** Cel kolejnej serii w trwającym treningu. Jeśli dziś ciężar odbiegł od celu, trzyma się dzisiejszego. */
export function nextTarget(sets: SetLog[], workout: string, item: PlanItem, exercise: string, number: number, deload?: boolean) {
  const planned = targets(sets.filter((s) => s.workout !== workout), item, exercise, deload).sets
  const base = planned[number - 1]
  const today = working(sets).filter((s) => s.workout === workout && s.exercise === exercise)
  const last = today.at(-1)
  // bez skoku w kg (ab wheel, unoszenie nóg) startujemy od 0 zamiast pytać o ciężar
  if (!last) return { ...base, kg: base.kg ?? (exercises[exercise].stepKg ? undefined : 0) }
  if (last.kg === planned[today.length - 1]?.kg) return base
  return { ...base, kg: last.kg as number | undefined, reps: last.reps }
}

/** Podpowiedź przed pierwszą serią ćwiczenia: zostać przy ciężarze czy dołożyć (podwójna progresja z PDF). */
export function advice(sets: SetLog[], item: PlanItem, exercise: string) {
  const last = history(sets, exercise).at(-1)
  if (!last) return
  const [lo, hi] = item.reps
  const { progressed, sets: [first] } = targets(sets, item, exercise)
  const keep = progressed ? { kg: Math.max(...last.map((s) => s.kg)), reps: hi } : { kg: first.kg!, reps: first.reps }
  const step = exercises[exercise].stepKg
  // bez skoku w kg (ab wheel, unoszenie nóg) nie ma czego dokładać na ciężarze
  const up = step ? (progressed ? { kg: first.kg!, reps: first.reps } : { kg: keep.kg + step, reps: lo }) : undefined
  return { progressed, keep, up, hi }
}

/** Ocena serii względem tej samej serii ostatnio. Regresja to dopiero spadek ciężaru. */
export function compare(prev: { kg: number; reps: number }, cur: { kg: number; reps: number }): 'lepiej' | 'utrzymane' | 'mniej powtórzeń' | 'spadek' {
  if (cur.kg !== prev.kg) return cur.kg > prev.kg ? 'lepiej' : 'spadek'
  if (cur.reps === prev.reps) return 'utrzymane'
  return cur.reps > prev.reps ? 'lepiej' : 'mniej powtórzeń'
}

// ---- przebieg treningu ----
/** Kolejność serii i przerwa po każdej (sekundy, dolna granica). Superseria: pierwsze, drugie, przerwa po parze. */
export function workoutSteps(plan: Plan): { item: PlanItem; set: number; rest: number }[] {
  return plan.items.flatMap((item) => {
    const partner = plan.items.find((i) => i.code === item.superset)
    if (!partner) return item.rir.map((_, n) => ({ item, set: n + 1, rest: item.rest[0] }))
    if (plan.items.indexOf(partner) < plan.items.indexOf(item)) return [] // dodane razem z pierwszym z pary
    const rounds = Array.from({ length: Math.max(item.rir.length, partner.rir.length) }, (_, n) => n + 1)
    const has = (i: PlanItem, set: number) => set <= i.rir.length // w edytorze para może mieć różną liczbę serii
    return rounds.flatMap((set) => [{ item, set, rest: has(partner, set) ? 0 : partner.rest[0] }, { item: partner, set, rest: partner.rest[0] }].filter((s) => has(s.item, set)))
  })
}

/** Czy pozycja to to ćwiczenie albo jego para z superserii. */
export const together = (item: PlanItem, code: string) => item.code === code || item.superset === code

/** Niezrobione serie po kolei: najpierw ćwiczenie wzięte poza kolejką (superseria w całości), potem reszta planu. */
export function upcoming(steps: ReturnType<typeof workoutSteps>, done: Set<string>, first?: string) {
  const left = steps.filter((s) => !done.has(`${s.item.code}.${s.set}`))
  if (!first) return left
  return [...left.filter((s) => together(s.item, first)), ...left.filter((s) => !together(s.item, first))]
}

// ---- tydzień deloadu ----
/** O serię mniej w każdym ćwiczeniu, najmniej jedna (decyzja użytkownika: 14 z 21; PDF mówi o połowie). */
export const deloadPlan = (plan: Plan): Plan => ({ ...plan, items: plan.items.map((i) => ({ ...i, rir: i.rir.slice(0, Math.max(1, i.rir.length - 1)) })) })

/** Ostatni dzień deloadu, który trwa 7 dni; undefined, gdy go nie ma. */
export function deloadEnd(start: string | undefined, now: number): number | undefined {
  const day = start ? dayOf(now) - dayOfDate(start) : -1
  return day >= 0 && day < 7 ? (dayOfDate(start!) + 6) * DAY : undefined
}

/** Serie, z których liczą się cele: bez deloadów, bo mniej serii to nie słabszy wynik. Trwający trening zostaje. */
export function withoutDeload<S extends SetLog>(sets: S[], workouts: { id: string; deload?: true }[], current: string): S[] {
  const skip = new Set(workouts.filter((w) => w.deload && w.id !== current).map((w) => w.id))
  return skip.size ? sets.filter((s) => !skip.has(s.workout)) : sets
}

export const overLimit = (items: PlanItem[]) => items.length > LIMIT.exercises || items.some((i) => i.rir.length > LIMIT.sets)

/** Czy trening B zaczyna się wcześniej niż 48 h po A. */
export const tooSoonAfterA = (lastAStart: number, bStart: number) => bStart - lastAStart < 48 * 3_600_000

// ---- Strażnik redukcji ----
/** Wartości z 3 kolejnych tygodni, z których ostatni to bieżący albo poprzedni. */
function lastThreeWeeks(byWeek: Map<number, number>, week: number): number[] | undefined {
  const weeks = [...byWeek.keys()].filter((w) => w <= week).sort((a, b) => a - b).slice(-3)
  if (weeks.length < 3 || weeks[2] - weeks[0] !== 2 || weeks[2] < week - 1) return
  return weeks.map((w) => byWeek.get(w)!)
}

const MAIN = ['suwnica', 'hantle-skos', 'podciaganie', 'rdl', 'sztanga-lezac', 'wioslowanie']
const MAIN_AND_SUBSTITUTES = [...new Set(MAIN.flatMap((id) => [id, ...(exercises[id].alternatives ?? [])]))]

/** Ćwiczenia główne, w których ciężar 2 tygodnie z rzędu jest niższy niż przed spadkiem. */
export function droppedExercises(sets: SetLog[], now: number): string[] {
  return MAIN_AND_SUBSTITUTES.filter((id) => {
    const top = new Map<number, number>()
    for (const s of working(sets)) {
      if (s.exercise !== id) continue
      const w = weekOf(dayOf(s.time))
      top.set(w, Math.max(top.get(w) ?? 0, s.kg))
    }
    const t = lastThreeWeeks(top, weekOf(dayOf(now)))
    return !!t && t[1] < t[0] && t[2] < t[0]
  })
}
/** Sygnał 1 z PDF: spadek w 2 ćwiczeniach głównych → dodaj 200–300 kcal. */
export const strengthSignal = (sets: SetLog[], now: number) => droppedExercises(sets, now).length >= 2

/** Średnie tygodniowe; tydzień liczy się od 3 pomiarów. */
export function weeklyAverages(weighings: Weighing[]): Map<number, number> {
  const byWeek = new Map<number, number[]>()
  for (const w of weighings) {
    const week = weekOf(dayOfDate(w.date))
    byWeek.set(week, [...(byWeek.get(week) ?? []), w.kg])
  }
  return new Map([...byWeek].filter(([, kg]) => kg.length >= 3).map(([week, kg]) => [week, average(kg)]))
}

/** Tempo spadku kg/tydz. między dwoma ostatnimi kolejnymi tygodniami ze średnią (dodatnie = spada). */
export function weightRate(weighings: Weighing[]): number | undefined {
  const avg = weeklyAverages(weighings)
  const [prev, cur] = [...avg.keys()].sort((a, b) => a - b).slice(-2)
  if (cur === undefined || cur - prev !== 1) return
  return round(avg.get(prev)! - avg.get(cur)!)
}

/** Sygnał 2 z PDF: spadek > 0,7 kg/tydz. przez 2 tygodnie → dodaj 200 kcal. */
export function weightSignal(weighings: Weighing[], now: number): boolean {
  const t = lastThreeWeeks(weeklyAverages(weighings), weekOf(dayOf(now)))
  return !!t && round(t[0] - t[1]) > 0.7 && round(t[1] - t[2]) > 0.7
}

/** Protokół z PDF po 14 dniach fazy: średnia tygodnia 1 kontra 2. */
export function protocol14(weighings: Weighing[], phaseStart: string, now: number) {
  const start = dayOfDate(phaseStart)
  if (dayOf(now) - start < 14) return
  const inWeek = (n: number) => weighings.filter((w) => { const d = dayOfDate(w.date) - start; return d >= n * 7 && d < (n + 1) * 7 }).map((w) => w.kg)
  const [first, second] = [inWeek(0), inWeek(1)]
  if (first.length < 3 || second.length < 3) return { loss: undefined, meaning: 'Za mało pomiarów', action: 'Potrzebne min. 3 ważenia w każdym z 2 tygodni' }
  const loss = round(average(first) - average(second))
  if (loss > 0.7) return { loss, meaning: 'Deficyt za duży', action: 'Dodaj 250 kcal (węglowodany)' }
  // 0,6–0,7 kg PDF nie opisuje: decyzja użytkownika to „nic nie zmieniaj”
  if (loss >= 0.4) return { loss, meaning: 'Cel trafiony', action: 'Nic nie zmieniaj' }
  if (loss >= 0.2) return { loss, meaning: 'Deficyt lekko za mały', action: 'Odejmij 150 kcal lub nie zmieniaj, jeśli wyniki na siłowni rosną' }
  return { loss, meaning: 'Deficyt zbyt mały lub błąd pomiaru podaży', action: 'Najpierw zweryfikuj dokładność liczenia, dopiero potem odejmij 200 kcal' }
}

/** Kalendarz fazy: tydzień, deload co 6–8 tygodni, koniec po 8–12 tygodniach. */
export function phaseStatus(phaseStart: string, now: number, lastDeload?: string) {
  const today = dayOf(now)
  if (today < dayOfDate(phaseStart)) return
  const weekFrom = (date: string) => Math.floor((today - dayOfDate(date)) / 7) + 1
  const week = weekFrom(phaseStart)
  const since = weekFrom(lastDeload && lastDeload > phaseStart ? lastDeload : phaseStart) // deload sprzed fazy się nie liczy
  return {
    week,
    deload: since > 8 ? 'zaległy' : since >= 6 ? 'czas na deload' : 'jeszcze nie',
    end: week > 12 ? 'koniec fazy' : week >= 8 ? 'można kończyć' : 'trwa',
  }
}
