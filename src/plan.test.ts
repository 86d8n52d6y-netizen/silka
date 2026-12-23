import { expect, test } from 'vitest'
import { applyCustom, applyNames, applyPlans, exercises, firstName, formatRest, LIMIT, link, move, nameTaken, newItem, pdfPlans, plans, renumber, resize, unlink, without } from './plan'

// Wiersze przepisane ręcznie z tabel w PLAN.md (A, B) i z PDF str. 11 (awaryjny):
// kod | ćwiczenie | serie | powt. | RIR | przerwa | skok
const expected = {
  A: [
    'A1 | Wypychanie nóg na suwnicy | 3 | 6–10 | 2/2/1 | 3 min | +5 kg',
    'A2 | Wyciskanie hantli, ławka skos 30° | 3 | 6–10 | 2/1/1 | 2,5–3 min | +1,25–2,5 kg na hantel',
    'A3 | Podciąganie chwytem neutralnym | 3 | 6–10 | 2/1/1 | 2,5 min | +2,5 kg w pasie',
    'A4 | Uginanie nóg siedząc | 3 | 8–12 | 1/1/1 | 2 min | +2,5–5 kg',
    'A5 | Wznosy bokiem | 3 | 10–15 | 1/0/0 | 60–75 s | +1–2,5 kg',
    'A6 | Ab wheel rollout | 3 | 6–12 | 2/1/1 | 90–120 s | dłuższy wyjazd',
    'A7 | Uginanie ramion na ławce skośnej | 3 | 8–12 | 1/1/0 | 90 s | +1–2,5 kg',
  ],
  B: [
    'B1 | Rumuński martwy ciąg (RDL) | 3 | 6–10 | 2/2/2 | 3 min | +5 kg',
    'B2 | Wyciskanie sztangi leżąc | 3 | 5–8 | 2/1/1 | 3 min | +2,5 kg',
    'B3 | Wiosłowanie w podparciu klatką | 3 | 8–12 | 1/1/1 | 2,5 min | +2,5–5 kg',
    'B4 | Prostowanie nóg na maszynie | 3 | 10–15 | 1/1/0 | 2 min | +2,5–5 kg',
    'B5 | Wznosy bokiem na wyciągu | 3 | 12–20 | 1/0/0 | 60–75 s | +1–2,5 kg',
    'B6 | Unoszenie nóg w zwisie | 3 | 8–15 | 1/1/1 | 90–120 s | większy zakres',
    'B7 | Wyprost ramion nad głową na wyciągu | 3 | 8–12 | 1/1/0 | 90 s | +1–2,5 kg',
  ],
  awaryjny: [
    'X1 | Wypychanie nóg na suwnicy | 2 | 6–10 | 1/1',
    'X2 | Wyciskanie hantli, ławka skos 30° | 2 | 6–10 | 1/1',
    'X3 | Podciąganie chwytem neutralnym | 2 | 6–10 | 1/1',
    'X4 | Rumuński martwy ciąg (RDL) | 2 | 6–10 | 2/2',
    'X5 | Wznosy bokiem | 2 | 10–15 | 0–1/0–1',
    'X6 | Ab wheel rollout | 2 | 6–12 | 1/1',
  ],
}

const row = (p: (typeof plans)[number], full: boolean) =>
  p.items.map((i) => {
    const e = exercises[i.exercise]
    const base = [i.code, e.name, i.rir.length, i.reps.join('–'), i.rir.join('/')]
    return (full ? [...base, formatRest(i.rest), e.step] : base).join(' | ')
  })

test('plany A i B zgodne z tabelami 7 × 3', () => {
  expect(row(plans[0], true)).toEqual(expected.A)
  expect(row(plans[1], true)).toEqual(expected.B)
})

test('wersja awaryjna zgodna z PDF', () => {
  expect(row(plans[2], false)).toEqual(expected.awaryjny)
})

test('limit 7 ćwiczeń × 3 serie i poprawne odwołania', () => {
  for (const p of plans) {
    expect(p.items.length).toBeLessThanOrEqual(LIMIT.exercises)
    for (const i of p.items) {
      expect(i.rir.length).toBeLessThanOrEqual(LIMIT.sets)
      expect(exercises[i.exercise]).toBeDefined()
      if (i.superset) expect(p.items.find((j) => j.code === i.superset)?.superset).toBe(i.code)
    }
  }
  for (const e of Object.values(exercises)) for (const a of e.alternatives ?? []) expect(exercises[a]).toBeDefined()
})

test('superserie: A5 + A6 i B5 + B6', () => {
  const pairs = plans.flatMap((p) => p.items.filter((i) => i.superset).map((i) => `${i.code}+${i.superset}`))
  expect(pairs).toEqual(['A5+A6', 'A6+A5', 'B5+B6', 'B6+B5'])
})

test('zamienniki A1 w kolejności z PDF', () => {
  expect(exercises.suwnica.alternatives?.map((id) => exercises[id].name)).toEqual([
    'Hack squat', 'Wypychanie nóg na suwnicy', 'Przysiad w maszynie Smitha, stopy wysunięte', 'Przysiad ze sztangą',
  ])
})

test('edytor: własny plan i powrót do PDF', () => {
  const shorter = without(structuredClone(pdfPlans[0].items), 'A7')
  applyPlans({ A: shorter })
  expect(plans[0].items).toHaveLength(6)
  expect(plans[1].items).toHaveLength(7)
  applyPlans()
  expect(plans).toEqual(pdfPlans)
})

test('edytor: liczba serii, usuwanie z superserii i nowe pozycje z liczbami z PDF', () => {
  expect(resize(['2', '2', '1'], 2)).toEqual(['2', '1'])
  expect(resize(['2', '2', '1'], 1)).toEqual(['1'])
  expect(resize(['2', '1'], 3)).toEqual(['2', '1', '1'])
  expect(without(structuredClone(pdfPlans[0].items), 'A6').find((i) => i.code === 'A5')?.superset).toBeUndefined()
  const items = without(structuredClone(pdfPlans[0].items), 'A3')
  expect(newItem('A', 'hack-squat', items)).toEqual({ code: 'A3', exercise: 'hack-squat', reps: [6, 10], rir: ['2', '2', '1'], rest: [180, 180] })
  expect(newItem('awaryjny', 'rdl', [])).toMatchObject({ code: 'X1', reps: [6, 10] })
  for (const id of Object.keys(exercises)) expect(newItem('A', id, [])).toBeDefined()
})

const codes = (items: { code: string; exercise: string; superset?: string }[]) => items.map((i) => `${i.code}:${i.exercise}${i.superset ? `+${i.superset}` : ''}`)

test('edytor: przesuwanie nie rozrywa superserii, kody idą po kolejności', () => {
  const A = () => structuredClone(pdfPlans[0].items)
  expect(codes(renumber('A', move(A(), 'A7', -1))).slice(3)).toEqual(['A4:uginanie-nog', 'A5:uginanie-skos', 'A6:wznosy+A7', 'A7:ab-wheel+A6'])
  expect(codes(renumber('A', move(A(), 'A6', -1))).slice(3, 6)).toEqual(['A4:wznosy+A5', 'A5:ab-wheel+A4', 'A6:uginanie-nog'])
  expect(move(A(), 'A1', -1)).toEqual(A())
})

test('edytor: łączenie i rozłączanie superserii', () => {
  const A = structuredClone(pdfPlans[0].items)
  expect(codes(link(A, 'A1')!).slice(0, 2)).toEqual(['A1:suwnica+A2', 'A2:hantle-skos+A1'])
  expect(link(A, 'A4')).toBeNull() // następne jest już w superserii
  expect(link(A, 'A7')).toBeNull() // nie ma następnego
  expect(unlink(A, 'A6').some((i) => i.superset)).toBe(false)
})

test('własne ćwiczenie: trafia na listę i wraca ze swoimi liczbami; znika po przywróceniu pustych ustawień', () => {
  applyCustom([{ id: 'wlasne-1', name: 'Test', step: '+1 kg', stepKg: 1, direct: ['biceps'], own: { reps: [7, 9], rir: ['1'], rest: [60, 60] } }])
  expect(newItem('B', 'wlasne-1', [])).toEqual({ code: 'B1', exercise: 'wlasne-1', reps: [7, 9], rir: ['1'], rest: [60, 60] })
  applyCustom()
  expect(exercises['wlasne-1']).toBeUndefined()
})

test('zmieniona nazwa: także własnego ćwiczenia, bez powtórek, z powrotem do pierwszej', () => {
  const own = [{ id: 'wlasne-1', name: 'Test', step: '+1 kg', stepKg: 1, direct: ['biceps' as const], own: { reps: [7, 9] as [number, number], rir: ['1'], rest: [60, 60] as [number, number] } }]
  applyCustom(own)
  applyNames({ suwnica: 'Moja suwnica', 'wlasne-1': 'Inny test' })
  expect([exercises.suwnica.name, exercises['wlasne-1'].name]).toEqual(['Moja suwnica', 'Inny test'])
  expect([firstName('suwnica'), firstName('wlasne-1')]).toEqual(['Wypychanie nóg na suwnicy', 'Test'])
  expect(nameTaken('moja SUWNICA')).toBe(true)
  expect(nameTaken('Moja suwnica', 'suwnica')).toBe(false)
  applyCustom(own)
  applyNames()
  expect([exercises.suwnica.name, exercises['wlasne-1'].name]).toEqual(['Wypychanie nóg na suwnicy', 'Test'])
  applyCustom()
})
