// Dane tylko na telefonie (IndexedDB). Seria i stan treningu zapisują się w jednej transakcji.
import { openDB, type IDBPDatabase } from 'idb'
import type { SetLog } from './logic'
import type { Plan } from './plan'

export type Workout = {
  id: string
  plan: Plan['id']
  start: number
  end?: number
  note?: string
  swaps: Record<string, string> // kod pozycji planu → id zamiennika
  workStart?: number // seria trwa od…
  restUntil?: number // przerwa trwa do…
  restTotal?: number // sekundy
  draft?: Draft // wpisane, jeszcze niezaliczone liczby bieżącej serii
}
export type Draft = { key: string; kg: string; reps: number; rir: number; warmup: boolean }
export type Logged = SetLog & { id?: number; item: string; number: number; rir?: number }
export type Data = { workouts: Workout[]; sets: Logged[] }

let connection: Promise<IDBPDatabase> | undefined
const db = () =>
  (connection ??= openDB('silka', 1, {
    upgrade(d) {
      d.createObjectStore('workouts', { keyPath: 'id' })
      d.createObjectStore('sets', { keyPath: 'id', autoIncrement: true })
    },
  }))

export async function load(): Promise<Data> {
  const d = await db()
  const [workouts, sets] = await Promise.all([d.getAll('workouts'), d.getAll('sets')])
  return { workouts: workouts.sort((a, b) => a.start - b.start), sets }
}

export async function createWorkout(workout: Workout) {
  await (await db()).add('workouts', workout)
}

// Zmiany scalają się z zapisanym treningiem, więc szybkie zapisy po sobie nie kasują się nawzajem.
async function write(id: string, patch: Partial<Workout>, setChange?: { add: Logged } | { remove: number }) {
  const tx = (await db()).transaction(['sets', 'workouts'], 'readwrite')
  const workouts = tx.objectStore('workouts')
  if (setChange && 'add' in setChange) await tx.objectStore('sets').add(setChange.add)
  if (setChange && 'remove' in setChange) await tx.objectStore('sets').delete(setChange.remove)
  await workouts.put({ ...(await workouts.get(id)), ...patch })
  await tx.done
}

export async function discardWorkout(id: string) {
  await (await db()).delete('workouts', id)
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

export const updateWorkout = (id: string, patch: Partial<Workout>) => write(id, patch)
export const addSet = (set: Logged, patch: Partial<Workout>) => write(set.workout, patch, { add: set })
export const removeSet = (setId: number, workout: string, patch: Partial<Workout>) => write(workout, patch, { remove: setId })
