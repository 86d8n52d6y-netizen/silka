// Kopia danych: JSON do przywracania, CSV do czytania. Plik z zewnątrz sprawdzamy w całości przed zapisem.
import type { Data, Logged, Settings, Workout } from './db'
import { isoDate, kgText } from './format'
import type { Activity, Weighing } from './logic'
import { exercises, isBuiltIn, LIMIT, MUSCLES, WARMUP_MAX, type Exercise, type Muscle, type OwnPlans, type PlanItem } from './plan'

export const toBackup = (data: Data) => JSON.stringify({ app: 'silka', version: 1, ...data }, null, 1)

const bad = () => { throw new Error('To nie jest poprawna kopia Siłki.') }
const object = (v: unknown) => (v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : bad())
const list = (v: unknown) => (Array.isArray(v) ? v.map(object) : bad())
const text = (v: unknown) => (typeof v === 'string' ? v : bad())
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : bad())
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : bad())
let ownIds = new Set<string>() // ćwiczenia użytkownika z czytanego właśnie pliku
const exercise = (v: unknown) => (typeof v === 'string' && (isBuiltIn(v) || ownIds.has(v)) ? v : bad())
const opt = <T>(v: unknown, check: (v: unknown) => T) => (v === undefined || v === null ? undefined : check(v))

const name = (v: unknown) => (text(v).trim() && text(v).length <= 60 ? text(v) : bad())
const pair = (v: unknown): [number, number] => (Array.isArray(v) && v.length === 2 ? [num(v[0]), num(v[1])] : bad())
const sets = (v: unknown) => (Array.isArray(v) && v.length >= 1 && v.length <= LIMIT.sets ? v.map(text) : bad())
const custom = (e: Record<string, unknown>): Exercise => {
  const own = object(e.own)
  return {
    id: text(e.id).startsWith('wlasne-') ? text(e.id) : bad(),
    name: name(e.name),
    step: text(e.step),
    stepKg: opt(e.stepKg, num),
    direct: Array.isArray(e.direct) ? e.direct.map((m) => ((MUSCLES as readonly unknown[]).includes(m) ? (m as Muscle) : bad())) : bad(),
    own: { reps: pair(own.reps), rir: sets(own.rir), rest: pair(own.rest) },
  }
}
const planItem = (i: Record<string, unknown>): PlanItem => ({
  code: text(i.code),
  exercise: exercise(i.exercise),
  reps: pair(i.reps),
  rir: sets(i.rir),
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
  const raw = object(root.settings)
  const own = opt(raw.custom, (v) => list(v).map(custom))
  ownIds = new Set(own?.map((e) => e.id))
  const workouts = list(root.workouts).map((w): Workout => ({
    id: text(w.id),
    plan: w.plan === 'A' || w.plan === 'B' || w.plan === 'awaryjny' ? w.plan : bad(),
    start: num(w.start),
    end: opt(w.end, num),
    note: opt(w.note, text),
    ...(w.deload === true && { deload: true }),
    swaps: Object.fromEntries(Object.entries(object(w.swaps)).map(([code, id]) => [code, exercise(id)])),
  }))
  const logged = list(root.sets).map((s): Logged => ({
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
  // kopie sprzed 2026-12-24 nie mają biegu i boksu
  const activities = (opt(root.activities, list) ?? []).map((a): Activity => ({
    id: opt(a.id, num),
    date: date(a.date),
    kind: a.kind === 'bieg' || a.kind === 'boks' ? a.kind : bad(),
    ...(a.kind === 'bieg' && { km: num(a.km) }),
    ...(a.kind === 'bieg' && a.hard === true && { hard: true }),
  }))
  // brak klucza id musi zostać brakiem, inaczej baza go nie nada
  for (const s of [...logged, ...activities]) if (s.id === undefined) delete s.id
  const weighings = list(root.weighings).map((w): Weighing => ({ date: date(w.date), kg: num(w.kg) }))
  const settings: Settings = {
    custom: own,
    phase: raw.phase === 'redukcja' || raw.phase === 'masa' ? raw.phase : undefined,
    phaseStart: opt(raw.phaseStart, date),
    lastDeload: opt(raw.lastDeload, date),
    deloadStart: opt(raw.deloadStart, date),
    lastExport: opt(raw.lastExport, num),
    autoBackup: raw.autoBackup === false ? false : undefined,
    plans: opt(raw.plans, ownPlans),
    warmupMinutes: opt(raw.warmupMinutes, (v) => (num(v) >= 1 && num(v) <= WARMUP_MAX ? num(v) : bad())),
    names: opt(raw.names, (v) => Object.fromEntries(Object.entries(object(v)).map(([id, own]) => [exercise(id), name(own)]))),
    steps: opt(raw.steps, (v) => Object.fromEntries(Object.entries(object(v)).map(([id, kg]) => [exercise(id), num(kg)]))),
  }
  return { workouts, sets: logged, weighings, activities, settings }
}

// apostrof przed = + - @, żeby arkusz nie wziął nazwy za formułę
const row = (cells: (string | number)[]) => cells.map((c) => `"${String(c).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`).join(';')

/** Serie, ważenia, bieg i boks w jednym arkuszu; średniki i przecinki dziesiętne, jak w polskim Numbers i Excelu. */
export function toCsv({ workouts, sets, weighings, activities }: Data): string {
  const planOf = new Map(workouts.map((w) => [w.id, w.plan]))
  return '﻿' + [
    row(['data', 'trening', 'ćwiczenie', 'seria', 'kg', 'powtórzenia', 'RIR', 'rozgrzewka']),
    ...[...sets].sort((a, b) => a.time - b.time).map((s) => row([isoDate(s.time), planOf.get(s.workout) ?? '', exercises[s.exercise]?.name ?? s.exercise, s.number, kgText(s.kg), s.reps, s.rir ?? '', s.warmup ? 'tak' : ''])),
    '',
    row(['data ważenia', 'masa kg']),
    ...[...weighings].sort((a, b) => a.date.localeCompare(b.date)).map((w) => row([w.date, kgText(w.kg)])),
    '',
    row(['data', 'bieg lub boks', 'km']),
    ...[...activities].sort((a, b) => a.date.localeCompare(b.date)).map((a) => row([a.date, a.hard ? 'bieg długi lub szybki' : a.kind === 'bieg' ? 'bieg spokojny' : 'boks', a.km === undefined ? '' : kgText(a.km)])),
  ].join('\r\n')
}

/** Czy przypomnieć o kopii: dane starsze niż tydzień i brak kopii od tygodnia. */
export function backupDue({ workouts, weighings, activities, settings }: Data, now: number): boolean {
  const week = 7 * 86_400_000
  const oldest = Math.min(...workouts.map((w) => w.start), ...[...weighings, ...activities].map((w) => Date.parse(w.date)))
  return now - (settings.lastExport ?? oldest) >= week
}
