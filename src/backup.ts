// Kopia danych: JSON do przywracania, CSV do czytania. Plik z zewnątrz sprawdzamy w całości przed zapisem.
import type { Data, Logged, Settings, Workout } from './db'
import { isoDate, kgText } from './format'
import type { Weighing } from './logic'
import { exercises, LIMIT, type OwnPlans, type PlanItem } from './plan'

export const toBackup = (data: Data) => JSON.stringify({ app: 'silka', version: 1, ...data }, null, 1)

const bad = () => { throw new Error('To nie jest poprawna kopia Siłki.') }
const object = (v: unknown) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : bad())
const list = (v: unknown) => (Array.isArray(v) ? v.map(object) : bad())
const text = (v: unknown) => (typeof v === 'string' ? v : bad())
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : bad())
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : bad())
const exercise = (v: unknown) => (typeof v === 'string' && Object.hasOwn(exercises, v) ? v : bad())
const opt = <T>(v: unknown, check: (v: unknown) => T) => (v === undefined || v === null ? undefined : check(v))

const pair = (v: unknown): [number, number] => (Array.isArray(v) && v.length === 2 ? [num(v[0]), num(v[1])] : bad())
const planItem = (i: Record<string, unknown>): PlanItem => ({
  code: text(i.code),
  exercise: exercise(i.exercise),
  reps: pair(i.reps),
  rir: Array.isArray(i.rir) && i.rir.length >= 1 && i.rir.length <= LIMIT.sets ? i.rir.map(text) : bad(),
  rest: pair(i.rest),
  superset: opt(i.superset, text),
})
const ownPlans = (v: unknown): OwnPlans =>
  Object.fromEntries(Object.entries(object(v)).map(([id, items]) => {
    const checked = list(items).map(planItem)
    return (id === 'A' || id === 'B' || id === 'awaryjny') && checked.length >= 1 && checked.length <= LIMIT.exercises ? [id, checked] : bad()
  }))

export function parseBackup(file: string): Data {
  let parsed: unknown
  try {
    parsed = JSON.parse(file)
  } catch {
    return bad()
  }
  const root = object(parsed)
  if (root.app !== 'silka' || root.version !== 1) bad()
  const workouts = list(root.workouts).map((w): Workout => ({
    id: text(w.id),
    plan: w.plan === 'A' || w.plan === 'B' || w.plan === 'awaryjny' ? w.plan : bad(),
    start: num(w.start),
    end: opt(w.end, num),
    note: opt(w.note, text),
    swaps: Object.fromEntries(Object.entries(object(w.swaps)).map(([code, id]) => [code, exercise(id)])),
  }))
  const sets = list(root.sets).map((s): Logged => ({
    id: opt(s.id, num),
    workout: text(s.workout),
    item: text(s.item),
    number: num(s.number),
    exercise: exercise(s.exercise),
    kg: num(s.kg),
    reps: num(s.reps),
    rir: opt(s.rir, num),
    time: num(s.time),
    ...(s.warmup === true && { warmup: true }),
  }))
  // brak klucza id musi zostać brakiem, inaczej baza go nie nada
  for (const s of sets) if (s.id === undefined) delete s.id
  const weighings = list(root.weighings).map((w): Weighing => ({ date: date(w.date), kg: num(w.kg) }))
  const raw = object(root.settings)
  const settings: Settings = {
    phase: raw.phase === 'redukcja' || raw.phase === 'masa' ? raw.phase : undefined,
    phaseStart: opt(raw.phaseStart, date),
    lastDeload: opt(raw.lastDeload, date),
    lastExport: opt(raw.lastExport, num),
    plans: opt(raw.plans, ownPlans),
    steps: opt(raw.steps, (v) => Object.fromEntries(Object.entries(object(v)).map(([id, kg]) => [exercise(id), num(kg)]))),
  }
  return { workouts, sets, weighings, settings }
}

const row = (cells: (string | number)[]) => cells.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(';')

/** Serie i ważenia w jednym arkuszu; średniki i przecinki dziesiętne, jak w polskim Numbers i Excelu. */
export function toCsv({ workouts, sets, weighings }: Data): string {
  const planOf = new Map(workouts.map((w) => [w.id, w.plan]))
  return '﻿' + [
    row(['data', 'trening', 'ćwiczenie', 'seria', 'kg', 'powtórzenia', 'RIR', 'rozgrzewka']),
    ...[...sets].sort((a, b) => a.time - b.time).map((s) => row([isoDate(s.time), planOf.get(s.workout) ?? '', exercises[s.exercise].name, s.number, kgText(s.kg), s.reps, s.rir ?? '', s.warmup ? 'tak' : ''])),
    '',
    row(['data ważenia', 'masa kg']),
    ...[...weighings].sort((a, b) => a.date.localeCompare(b.date)).map((w) => row([w.date, kgText(w.kg)])),
  ].join('\r\n')
}

/** Czy przypomnieć o kopii: dane starsze niż tydzień i brak kopii od tygodnia. */
export function backupDue({ workouts, weighings, settings }: Data, now: number): boolean {
  const week = 7 * 86_400_000
  const oldest = Math.min(...workouts.map((w) => w.start), ...weighings.map((w) => Date.parse(w.date)))
  return now - (settings.lastExport ?? oldest) >= week
}
