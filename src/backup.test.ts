// 13. eksport i import. Dane i ciężary zmyślone.
import { describe, expect, test } from 'vitest'
import { backupDue, parseBackup, toBackup, toCsv } from './backup'
import type { Data } from './db'
import { applyCustom, applySteps, exercises } from './plan'

const day = (n: number) => new Date(2027, 2, n, 18).getTime()
const data: Data = {
  workouts: [{ id: 'w1', plan: 'A', start: day(1), end: day(1) + 5, note: 'ok', deload: true, swaps: { A1: 'hack-squat' } }],
  sets: [{ id: 1, workout: 'w1', item: 'A1', number: 1, exercise: 'hack-squat', kg: 62.5, reps: 8, rir: 2, time: day(1) }],
  weighings: [{ date: '2027-03-01', kg: 80.4 }],
  activities: [{ id: 1, date: '2027-03-02', kind: 'bieg', km: 14.5, hard: true }, { id: 2, date: '2027-03-03', kind: 'boks' }],
  settings: { phase: 'redukcja', phaseStart: '2027-03-01', deloadStart: '2027-03-01', steps: { suwnica: 2.5 }, names: { suwnica: 'Moja suwnica' }, warmupMinutes: 8, autoBackup: false, plans: { A: [{ code: 'A1', exercise: 'suwnica', reps: [6, 10], rir: ['2', '1'], rest: [120, 120] }] } },
}

describe('kopia', () => {
  test('zapis i odczyt dają to samo', () => {
    expect(parseBackup(toBackup(data))).toEqual(data)
  })
  test('kopia sprzed biegu i boksu nadal się wczytuje', () => {
    const { activities: _, ...old } = JSON.parse(toBackup(data))
    expect(parseBackup(JSON.stringify(old))).toEqual({ ...data, activities: [] })
  })
  test('zły plik jest odrzucany w całości', () => {
    const broken = (change: (d: any) => void) => { const d = JSON.parse(toBackup(data)); change(d); return JSON.stringify(d) }
    for (const file of [
      'nie json',
      '[]',
      broken((d) => (d.app = 'inna')),
      broken((d) => (d.sets[0].exercise = 'nieznane')),
      broken((d) => (d.sets[0].exercise = 'toString')),
      broken((d) => (d.sets[0].kg = -5)),
      broken((d) => (d.sets[0].reps = '8')),
      broken((d) => (d.workouts[0].plan = 'C')),
      broken((d) => (d.weighings[0].date = '1 marca')),
      broken((d) => delete d.sets),
      broken((d) => (d.activities[0].kind = 'rower')),
      broken((d) => delete d.activities[0].km),
      broken((d) => (d.settings.deloadStart = 'wczoraj')),
      broken((d) => (d.settings.plans = { C: [] })),
      broken((d) => (d.settings.names = { nieznane: 'Test' })),
      broken((d) => (d.settings.warmupMinutes = 0)),
      broken((d) => (d.settings.warmupMinutes = 31)),
      broken((d) => (d.settings.names = { suwnica: ' ' })),
      broken((d) => (d.settings.plans = { A: Array(8).fill({ code: 'A1', exercise: 'suwnica', reps: [6, 10], rir: ['1'], rest: [60, 60] }) })),
      broken((d) => (d.settings.plans = { A: [{ code: 'A1', exercise: 'suwnica', reps: [6, 10], rir: ['1', '1', '1', '1'], rest: [60, 60] }] })),
    ]) expect(() => parseBackup(file)).toThrow('To nie jest poprawna kopia Siłki.')
  })
  test('CSV: średniki i przecinki dziesiętne', () => {
    expect(toCsv(data).split('\r\n')[1]).toBe('"2027-03-01";"A";"Hack squat";"1";"62,5";"8";"2";""')
    expect(toCsv(data)).toContain('"2027-03-01";"80,4"')
    expect(toCsv(data)).toContain('"2027-03-02";"bieg długi lub szybki";"14,5"\r\n"2027-03-03";"boks";""')
  })
  test('przypomnienie po tygodniu od danych lub ostatniej kopii', () => {
    expect(backupDue(data, day(7))).toBe(false)
    expect(backupDue(data, day(8))).toBe(true)
    expect(backupDue({ ...data, settings: { lastExport: day(8) } }, day(14))).toBe(false)
    expect(backupDue({ ...data, workouts: [], weighings: [], activities: [] }, day(30))).toBe(false)
  })
})

test('kopia z własnym ćwiczeniem: przechodzi; bez jego definicji jest odrzucana', () => {
  const own = { id: 'wlasne-1', name: '=Test', step: '+1 kg', stepKg: 1, direct: ['biceps' as const], own: { reps: [7, 9] as [number, number], rir: ['1'], rest: [60, 60] as [number, number] } }
  const withOwn: Data = { ...data, sets: [{ ...data.sets[0], exercise: 'wlasne-1' }], settings: { custom: [own] } }
  expect(parseBackup(toBackup(withOwn))).toEqual(withOwn)
  expect(() => parseBackup(toBackup({ ...withOwn, settings: {} }))).toThrow()
  expect(() => parseBackup(toBackup({ ...withOwn, settings: { custom: [{ ...own, id: 'suwnica' }] } }))).toThrow()
  applyCustom([own])
  expect(toCsv(withOwn)).toContain(`"'=Test"`)
  applyCustom()
})

test('własny skok zastępuje ten z planu, a puste przywraca plan', () => {
  applySteps({ suwnica: 2.5 })
  expect(exercises.suwnica.stepKg).toBe(2.5)
  applySteps({ 'ab-wheel': 5 })
  expect(exercises.suwnica.stepKg).toBe(5)
  expect(exercises['ab-wheel'].stepKg).toBeUndefined()
})
