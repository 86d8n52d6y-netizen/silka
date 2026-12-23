// Plan treningowy z Plan_FBW_2x_REDUKCJA.pdf, przycięty do 7 ćwiczeń × 3 serie (tabele w PLAN.md).
// Zmiana liczb tylko za zgodą użytkownika.

export type Exercise = {
  id: string
  name: string
  step: string // skok obciążenia jak w PDF; dokładny krok ustalimy przy wpisywaniu ciężarów (E6)
  tip?: string
  alternatives?: string[] // id zamienników, w kolejności preferencji z PDF
  stepKg?: number // najmniejszy skok z PDF; brak = progresja zakresem ruchu
  direct: Muscle[]
  indirect?: Muscle[] // liczone po 0,5 serii
  own?: Pick<PlanItem, 'reps' | 'rir' | 'rest'> // tylko ćwiczenia dodane przez użytkownika
}

export const MUSCLES = [
  'klatka', 'najszerszy', 'górne plecy', 'bark boczny', 'bark przedni', 'bark tylny',
  'biceps', 'triceps', 'czworogłowe', 'dwugłowe', 'pośladki', 'core',
] as const
export type Muscle = (typeof MUSCLES)[number]

/** Rozgrzewka w minutach, z PDF („Rozgrzewka 10 min”); w Ustawieniach można zmienić. */
export const WARMUP = 10
export const WARMUP_MAX = 30

export type PlanItem = {
  code: string
  exercise: string
  reps: [number, number]
  rir: string[] // cel RIR dla każdej serii; liczba serii = rir.length
  rest: [number, number] // sekundy
  superset?: string // kod drugiego ćwiczenia superserii
}

export type Plan = { id: 'A' | 'B' | 'awaryjny'; name: string; items: PlanItem[] }

export const LIMIT = { exercises: 7, sets: 3 }

export const exercises: Record<string, Exercise> = {
  suwnica: {
    id: 'suwnica', stepKg: 5, direct: ['czworogłowe'], indirect: ['pośladki'], name: 'Wypychanie nóg na suwnicy', step: '+5 kg',
    tip: 'Schodź do pełnego zgięcia kolana, tak głęboko, jak pozwala miednica bez odrywania od oparcia. Głęboki zakres to główny powód, dla którego to ćwiczenie buduje też pośladki. Nie prostuj kolan do blokady.',
    alternatives: ['hack-squat', 'suwnica', 'smith', 'przysiad'],
  },
  'hack-squat': { id: 'hack-squat', stepKg: 5, direct: ['czworogłowe'], indirect: ['pośladki'], name: 'Hack squat', step: '+5 kg' },
  smith: { id: 'smith', stepKg: 5, direct: ['czworogłowe'], indirect: ['pośladki'], name: 'Przysiad w maszynie Smitha, stopy wysunięte', step: '+5 kg' },
  przysiad: { id: 'przysiad', stepKg: 5, direct: ['czworogłowe'], indirect: ['pośladki'], name: 'Przysiad ze sztangą', step: '+5 kg' },
  'hantle-skos': {
    id: 'hantle-skos', stepKg: 1.25, direct: ['klatka'], indirect: ['bark przedni', 'triceps'], name: 'Wyciskanie hantli, ławka skos 30°', step: '+1,25–2,5 kg na hantel',
    tip: 'Kąt ławki 30°, nie więcej. Hantle prowadź nisko, do pełnego rozciągnięcia klatki, łokcie 45–60° od tułowia.',
  },
  podciaganie: {
    id: 'podciaganie', stepKg: 2.5, direct: ['najszerszy'], indirect: ['górne plecy', 'bark tylny', 'biceps', 'core'], name: 'Podciąganie chwytem neutralnym', step: '+2,5 kg w pasie',
    tip: 'Zaczynaj z pełnego zwisu z rozluźnionymi łopatkami. Poniżej 6 powtórzeń — guma lub grawitron; powyżej 10 — obciążenie w pasie.',
    alternatives: ['sciaganie'],
  },
  sciaganie: { id: 'sciaganie', stepKg: 2.5, direct: ['najszerszy'], indirect: ['górne plecy', 'bark tylny', 'biceps'], name: 'Ściąganie drążka wyciągu górnego', step: '+2,5–5 kg' },
  'uginanie-nog': {
    id: 'uginanie-nog', stepKg: 2.5, direct: ['dwugłowe'], name: 'Uginanie nóg siedząc', step: '+2,5–5 kg',
    tip: 'Wersja siedząca, nie leżąca — zgięte biodro wydłuża dwugłowe i tam powstaje największy bodziec. Biodra dociśnięte do oparcia.',
  },
  wznosy: {
    id: 'wznosy', stepKg: 1, direct: ['bark boczny'], name: 'Wznosy bokiem', step: '+1–2,5 kg',
    tip: 'Lekki wychył tułowia w przód, ruch do wysokości barku, opuszczanie 2–3 s.',
  },
  'ab-wheel': {
    id: 'ab-wheel', direct: ['core'], name: 'Ab wheel rollout', step: 'dłuższy wyjazd',
    tip: 'Miednica w tyłopochyleniu, żebra ściągnięte w dół. Wyjeżdżaj tylko tak daleko, jak utrzymasz brak przeprostu lędźwi. Progresja: z kolan → dalej → podkładka pod stopy → z pozycji stojącej.',
  },
  'uginanie-skos': {
    id: 'uginanie-skos', stepKg: 1, direct: ['biceps'], name: 'Uginanie ramion na ławce skośnej', step: '+1–2,5 kg',
    tip: 'Ramię za linią tułowia — to wydłuża głowę długą bicepsa.',
  },
  rdl: {
    id: 'rdl', stepKg: 5, direct: ['dwugłowe'], indirect: ['pośladki', 'core'], name: 'Rumuński martwy ciąg (RDL)', step: '+5 kg',
    tip: 'Kolana ugięte 15–20° i zablokowane w tym kącie. Ruch prowadzisz biodrem w tył. Schodź do maksymalnego napięcia dwugłowych, nie niżej. Nigdy do upadku — na deficycie technika sypie się szybciej.',
  },
  'sztanga-lezac': {
    id: 'sztanga-lezac', stepKg: 2.5, direct: ['klatka'], indirect: ['bark przedni', 'triceps'], name: 'Wyciskanie sztangi leżąc', step: '+2,5 kg',
    tip: 'Zakres 5–8 powtórzeń jest tu celowo — to główny nośnik progresji siłowej w fazie deficytu. Zawsze z asekuracją lub w klatce z ogranicznikami.',
    alternatives: ['chest-press'],
  },
  'chest-press': { id: 'chest-press', stepKg: 2.5, direct: ['klatka'], indirect: ['bark przedni', 'triceps'], name: 'Maszyna chest press', step: '+2,5–5 kg' },
  wioslowanie: {
    id: 'wioslowanie', stepKg: 2.5, direct: ['górne plecy'], indirect: ['najszerszy', 'bark tylny', 'biceps'], name: 'Wiosłowanie w podparciu klatką', step: '+2,5–5 kg',
    tip: 'Podparcie klatką eliminuje zmęczenie prostowników grzbietu (obciążonych już przez RDL). Łokcie prowadź szeroko, żeby dołożyć pracy tylnemu barkowi.',
  },
  'prostowanie-nog': {
    id: 'prostowanie-nog', stepKg: 2.5, direct: ['czworogłowe'], name: 'Prostowanie nóg na maszynie', step: '+2,5–5 kg',
    tip: 'Jedyne ćwiczenie obciążające prosty uda przy wyprostowanym biodrze — dlatego zostaje mimo obecności suwnicy.',
  },
  'wznosy-wyciag': {
    id: 'wznosy-wyciag', stepKg: 1, direct: ['bark boczny'], name: 'Wznosy bokiem na wyciągu', step: '+1–2,5 kg',
    tip: 'Wyższy zakres niż w treningu A — świadomie, bo tańszy regeneracyjnie i mniej obciąża staw po boksie.',
  },
  'unoszenie-nog': {
    id: 'unoszenie-nog', direct: ['core'], name: 'Unoszenie nóg w zwisie', step: 'większy zakres',
    tip: 'Zaczynaj od tyłopochylenia miednicy, dopiero potem unoś nogi.',
  },
  'wyprost-nad-glowa': {
    id: 'wyprost-nad-glowa', stepKg: 1, direct: ['triceps'], name: 'Wyprost ramion nad głową na wyciągu', step: '+1–2,5 kg',
    tip: 'Łokcie wysoko, pełne rozciągnięcie w górze. Jedyne ustawienie obciążające głowę długą w wydłużeniu.',
  },
}

const min = 60
export const plans: Plan[] = [
  {
    id: 'A', name: 'Trening A', items: [
      { code: 'A1', exercise: 'suwnica', reps: [6, 10], rir: ['2', '2', '1'], rest: [3 * min, 3 * min] },
      { code: 'A2', exercise: 'hantle-skos', reps: [6, 10], rir: ['2', '1', '1'], rest: [2.5 * min, 3 * min] },
      { code: 'A3', exercise: 'podciaganie', reps: [6, 10], rir: ['2', '1', '1'], rest: [2.5 * min, 2.5 * min] },
      { code: 'A4', exercise: 'uginanie-nog', reps: [8, 12], rir: ['1', '1', '1'], rest: [2 * min, 2 * min] },
      { code: 'A5', exercise: 'wznosy', reps: [10, 15], rir: ['1', '0', '0'], rest: [60, 75], superset: 'A6' },
      { code: 'A6', exercise: 'ab-wheel', reps: [6, 12], rir: ['2', '1', '1'], rest: [90, 120], superset: 'A5' },
      { code: 'A7', exercise: 'uginanie-skos', reps: [8, 12], rir: ['1', '1', '0'], rest: [90, 90] },
    ],
  },
  {
    id: 'B', name: 'Trening B', items: [
      { code: 'B1', exercise: 'rdl', reps: [6, 10], rir: ['2', '2', '2'], rest: [3 * min, 3 * min] },
      { code: 'B2', exercise: 'sztanga-lezac', reps: [5, 8], rir: ['2', '1', '1'], rest: [3 * min, 3 * min] },
      { code: 'B3', exercise: 'wioslowanie', reps: [8, 12], rir: ['1', '1', '1'], rest: [2.5 * min, 2.5 * min] },
      { code: 'B4', exercise: 'prostowanie-nog', reps: [10, 15], rir: ['1', '1', '0'], rest: [2 * min, 2 * min] },
      { code: 'B5', exercise: 'wznosy-wyciag', reps: [12, 20], rir: ['1', '0', '0'], rest: [60, 75], superset: 'B6' },
      { code: 'B6', exercise: 'unoszenie-nog', reps: [8, 15], rir: ['1', '1', '1'], rest: [90, 120], superset: 'B5' },
      { code: 'B7', exercise: 'wyprost-nad-glowa', reps: [8, 12], rir: ['1', '1', '0'], rest: [90, 90] },
    ],
  },
  {
    // PDF nie podaje przerw dla wersji awaryjnej: przerwy jak przy tym samym ćwiczeniu w A lub B
    id: 'awaryjny', name: 'Trening awaryjny (1× w tygodniu)', items: [
      { code: 'X1', exercise: 'suwnica', reps: [6, 10], rir: ['1', '1'], rest: [3 * min, 3 * min] },
      { code: 'X2', exercise: 'hantle-skos', reps: [6, 10], rir: ['1', '1'], rest: [2.5 * min, 3 * min] },
      { code: 'X3', exercise: 'podciaganie', reps: [6, 10], rir: ['1', '1'], rest: [2.5 * min, 2.5 * min] },
      { code: 'X4', exercise: 'rdl', reps: [6, 10], rir: ['2', '2'], rest: [3 * min, 3 * min] },
      { code: 'X5', exercise: 'wznosy', reps: [10, 15], rir: ['0–1', '0–1'], rest: [60, 75] },
      { code: 'X6', exercise: 'ab-wheel', reps: [6, 12], rir: ['1', '1'], rest: [90, 120] },
    ],
  },
]

// 150 → "2,5 min", [60, 75] → "60–75 s"; minuty od 2 min wzwyż, jak w tabelach PDF
export function formatRest([lo, hi]: [number, number]): string {
  const range = (a: string, b: string) => (a === b ? a : `${a}–${b}`)
  if (lo < 120) return `${range(String(lo), String(hi))} s`
  const m = (s: number) => String(s / 60).replace('.', ',')
  return `${range(m(lo), m(hi))} min`
}

// własne skoki z ustawień nadpisują te z PDF; ćwiczeń bez skoku w kg to nie dotyczy
const pdfSteps = Object.fromEntries(Object.values(exercises).map((e) => [e.id, e.stepKg]))
export function applySteps(own: Record<string, number> = {}) {
  for (const e of Object.values(exercises)) if (pdfSteps[e.id] !== undefined) e.stepKg = own[e.id] ?? pdfSteps[e.id]
}
export const pdfStep = (id: string) => pdfSteps[id]

// własny plan z edytora nadpisuje ten z PDF; PDF zostaje nietknięty, żeby dało się do niego wrócić
export const pdfPlans: readonly Plan[] = structuredClone(plans)
export type OwnPlans = Partial<Record<Plan['id'], PlanItem[]>>
export function applyPlans(own: OwnPlans = {}) {
  for (const p of plans) p.items = structuredClone(own[p.id] ?? pdfPlans.find((x) => x.id === p.id)!.items)
}

/** Nowa pozycja z liczbami z PDF: z tego ćwiczenia albo z tego, które ono zastępuje. */
export function newItem(planId: Plan['id'], exercise: string, items: PlanItem[]): PlanItem {
  const all = pdfPlans.flatMap((p) => p.items)
  const source = exercises[exercise].own ?? all.find((i) => i.exercise === exercise) ?? all.find((i) => exercises[i.exercise].alternatives?.includes(exercise))!
  const prefix = planId === 'awaryjny' ? 'X' : planId
  let n = 1
  while (items.some((i) => i.code === prefix + n)) n++
  return { code: prefix + n, exercise, reps: [...source.reps], rir: [...source.rir], rest: [...source.rest] }
}

/** Zmiana liczby serii: pierwsza i ostatnia zachowują RIR (tak powstał plan 7 × 3). */
export function resize(rir: string[], sets: number): string[] {
  if (sets >= rir.length) return [...rir, ...Array<string>(sets - rir.length).fill(rir.at(-1)!)]
  return sets === 1 ? [rir.at(-1)!] : [...rir.slice(0, sets - 1), rir.at(-1)!]
}

/** Usunięcie pozycji rozwiązuje też jej superserię. */
export const without = (items: PlanItem[], code: string) =>
  items.filter((i) => i.code !== code).map((i) => (i.superset === code ? { ...i, superset: undefined } : i))

// ćwiczenia użytkownika; definicji nie kasujemy, bo historia się do nich odwołuje
const builtIn = new Set(Object.keys(exercises))
export const isBuiltIn = (id: string) => builtIn.has(id)
export function applyCustom(custom: Exercise[] = []) {
  for (const id of Object.keys(exercises)) if (!builtIn.has(id)) delete exercises[id]
  for (const e of custom) {
    exercises[e.id] = { ...e }
    firstNames[e.id] = e.name
  }
}

// nazwy zmienione w edytorze; id zostaje, więc historia, rekordy i cele też
const firstNames = Object.fromEntries(Object.values(exercises).map((e) => [e.id, e.name]))
export const firstName = (id: string) => firstNames[id]
export function applyNames(own: Record<string, string> = {}) {
  for (const e of Object.values(exercises)) e.name = own[e.id] ?? firstNames[e.id]
}
/** Czy inne ćwiczenie ma już tę nazwę: na listach nie dałoby się ich odróżnić. */
export const nameTaken = (name: string, id?: string) =>
  Object.values(exercises).some((e) => e.id !== id && e.name.toLowerCase() === name.toLowerCase())

/** Pozycje w blokach: pojedyncze ćwiczenie albo para z superserii (druga idzie za pierwszą). */
function blocks(items: PlanItem[]): PlanItem[][] {
  const out: PlanItem[][] = []
  for (const item of items) {
    if (out.some((b) => b.includes(item))) continue
    const partner = items.find((i) => i.code === item.superset)
    out.push(partner ? [item, partner] : [item])
  }
  return out
}

/** Przesunięcie o jedno miejsce w górę (-1) lub w dół (1); superseria rusza się cała. */
export function move(items: PlanItem[], code: string, by: -1 | 1): PlanItem[] {
  const list = blocks(items)
  const from = list.findIndex((b) => b.some((i) => i.code === code))
  const to = from + by
  if (from < 0 || to < 0 || to >= list.length) return items
  ;[list[from], list[to]] = [list[to], list[from]]
  return list.flat()
}

/** Łączy ćwiczenie z następnym w superserię; null, gdy nie ma z kim. */
export function link(items: PlanItem[], code: string): PlanItem[] | null {
  const at = items.findIndex((i) => i.code === code)
  const [a, b] = [items[at], items[at + 1]]
  if (!b || a.superset || b.superset) return null
  return items.map((i) => (i === a ? { ...i, superset: b.code } : i === b ? { ...i, superset: a.code } : i))
}
export const unlink = (items: PlanItem[], code: string) =>
  items.map((i) => (i.code === code || i.superset === code ? { ...i, superset: undefined } : i))

/** Kody A1, A2… według kolejności; superserie wskazują na nowe kody. */
export function renumber(planId: Plan['id'], items: PlanItem[]): PlanItem[] {
  const prefix = planId === 'awaryjny' ? 'X' : planId
  const codes = new Map(items.map((i, n) => [i.code, prefix + (n + 1)]))
  return items.map((i) => ({ ...i, code: codes.get(i.code)!, superset: i.superset && codes.get(i.superset) }))
}
