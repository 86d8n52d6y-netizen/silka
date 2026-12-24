// Dane tylko na telefonie (IndexedDB). Seria i stan treningu zapisują się w jednej transakcji.
import { openDB, type IDBPDatabase } from 'idb'
import type { Activity, SetLog, Weighing } from './logic'
import type { Exercise, OwnPlans, Plan } from './plan'

export type Workout = {
  id: string
  plan: Plan['id']
  start: number
  end?: number
  note?: string
  swaps: Record<string, string> // kod pozycji planu → id zamiennika
  deload?: true // trening w tygodniu deloadu: mniej serii, nie liczy się do celów
  first?: string // kod ćwiczenia wziętego poza kolejką
  workStart?: number // seria trwa od…
  restUntil?: number // przerwa trwa do…; przed pierwszą serią to rozgrzewka
  restTotal?: number // sekundy
  drafts?: Record<string, Draft> // wpisane, jeszcze niezaliczone liczby serii: kod.numer.ćwiczenie
}
export type Draft = { kg: string; reps: number; rir: number; warmup: boolean }
export type Logged = SetLog & { id?: number; item: string; number: number; rir?: number }
export type Settings = {
  phase?: 'redukcja' | 'masa'
  phaseStart?: string // 'rrrr-mm-dd'
  lastDeload?: string
  deloadStart?: string // tydzień deloadu włączony tego dnia, trwa 7 dni
  lastExport?: number
  autoBackup?: boolean // okno zapisu kopii raz w tygodniu po treningu; brak = włączone
  steps?: Record<string, number> // własny skok kg dla ćwiczenia
  plans?: OwnPlans // zmiany z edytora planu
  custom?: Exercise[] // ćwiczenia dodane przez użytkownika
  names?: Record<string, string> // zmienione nazwy ćwiczeń
  warmupMinutes?: number // domyślny czas rozgrzewki; brak = z PDF
}
export type Data = { workouts: Workout[]; sets: Logged[]; weighings: Weighing[]; activities: Activity[]; settings: Settings }

let connection: Promise<IDBPDatabase> | undefined
const db = () =>
  (connection ??= openDB('silka', 3, {
    // tylko dokładamy brakujące magazyny: istniejące dane na telefonie muszą zostać
    upgrade(d, oldVersion) {
      if (oldVersion < 1) {
        d.createObjectStore('workouts', { keyPath: 'id' })
        d.createObjectStore('sets', { keyPath: 'id', autoIncrement: true })
      }
      if (oldVersion < 2) {
        d.createObjectStore('weighings', { keyPath: 'date' }) // jedno ważenie dziennie
        d.createObjectStore('settings')
      }
      if (oldVersion < 3) d.createObjectStore('activities', { keyPath: 'id', autoIncrement: true }) // bieg i boks
    },
    // iPhone potrafi zerwać połączenie, gdy aplikacja długo śpi w tle: następny zapis otwiera nowe
    terminated() { connection = undefined },
  }))

export async function load(): Promise<Data> {
  const d = await db()
  const [workouts, sets, weighings, activities, settings] = await Promise.all([d.getAll('workouts'), d.getAll('sets'), d.getAll('weighings'), d.getAll('activities'), d.get('settings', 'app')])
  return { workouts: workouts.sort((a, b) => a.start - b.start), sets, weighings, activities, settings: settings ?? {} }
}

export async function saveWeighing(weighing: Weighing) {
  await (await db()).put('weighings', weighing)
}
export async function deleteWeighing(date: string) {
  await (await db()).delete('weighings', date)
}
export async function addActivity(activity: Activity) {
  await (await db()).add('activities', activity)
}
export async function deleteActivity(id: number) {
  await (await db()).delete('activities', id)
}
// Zmiana zależna od poprzedniej wartości musi być funkcją: dwie szybkie zmiany nie mogą się nadpisać.
export async function updateSettings(change: Partial<Settings> | ((current: Settings) => Partial<Settings>)) {
  const tx = (await db()).transaction('settings', 'readwrite')
  const current: Settings = (await tx.store.get('app')) ?? {}
  await tx.store.put({ ...current, ...(typeof change === 'function' ? change(current) : change) }, 'app')
  await tx.done
}

/** Przywrócenie kopii: wszystko albo nic (jedna transakcja). */
export async function replaceAll(data: Data) {
  const tx = (await db()).transaction(['workouts', 'sets', 'weighings', 'activities', 'settings'], 'readwrite')
  const writes: Promise<unknown>[] = []
  for (const name of ['workouts', 'sets', 'weighings', 'activities', 'settings'] as const) writes.push(tx.objectStore(name).clear())
  for (const w of data.workouts) writes.push(tx.objectStore('workouts').add(w))
  for (const s of data.sets) writes.push(tx.objectStore('sets').add(s))
  for (const w of data.weighings) writes.push(tx.objectStore('weighings').add(w))
  for (const a of data.activities) writes.push(tx.objectStore('activities').add(a))
  writes.push(tx.objectStore('settings').put(data.settings, 'app'))
  await Promise.all([...writes, tx.done])
}

/** Trwa najwyżej jeden trening: drugie szybkie tapnięcie startu nic nie dodaje. */
export async function createWorkout(workout: Workout) {
  const tx = (await db()).transaction('workouts', 'readwrite')
  const all: Workout[] = await tx.store.getAll()
  if (all.every((w) => w.end)) await tx.store.add(workout)
  await tx.done
}

// Zmiany scalają się z zapisanym treningiem, więc szybkie zapisy po sobie nie kasują się nawzajem.
type Patch = Partial<Workout> | ((current: Workout) => Partial<Workout>)
async function write(id: string, patch: Patch, setChange?: { add: Logged } | { remove: number }) {
  const tx = (await db()).transaction(['sets', 'workouts'], 'readwrite')
  const workouts = tx.objectStore('workouts')
  const current: Workout = await workouts.get(id)
  if (setChange && 'add' in setChange) {
    if (current.workStart === undefined) return // przy wolnym zapisie drugie tapnięcie trafia w serię już zapisaną
    await tx.objectStore('sets').add(setChange.add)
  }
  if (setChange && 'remove' in setChange) await tx.objectStore('sets').delete(setChange.remove)
  await workouts.put({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) })
  await tx.done
}

/** Trening bez żadnej serii się nie odbył: nie może wpływać na propozycję A/B ani ostrzeżenie 48 h. */
export async function endWorkout(id: string, patch: Partial<Workout>) {
  const tx = (await db()).transaction(['sets', 'workouts'], 'readwrite')
  const workouts = tx.objectStore('workouts')
  // pytamy bazę, nie ekran: ostatnia seria mogła się zapisać przed chwilą
  const sets: Logged[] = await tx.objectStore('sets').getAll()
  if (sets.some((s) => s.workout === id)) await workouts.put({ ...await workouts.get(id), ...patch })
  else await workouts.delete(id)
  await tx.done
}

export async function deleteWorkout(id: string) {
  const tx = (await db()).transaction(['sets', 'workouts'], 'readwrite')
  const sets = tx.objectStore('sets')
  for (const set of await sets.getAll()) if (set.workout === id) await sets.delete(set.id)
  await tx.objectStore('workouts').delete(id)
  await tx.done
}
export async function updateSet(set: Logged) {
  await (await db()).put('sets', set)
}
export async function deleteSet(id: number) {
  await (await db()).delete('sets', id)
}

export const updateWorkout = (id: string, patch: Patch) => write(id, patch)
export const addSet = (set: Logged, patch: Patch) => write(set.workout, patch, { add: set })
export const removeSet = (setId: number, workout: string, patch: Partial<Workout>) => write(workout, patch, { remove: setId })
