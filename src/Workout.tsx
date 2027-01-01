import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { backupDue } from './backup'
import { addSet, endWorkout, removeSet, updateSet, updateSettings, updateWorkout, type Data, type Draft, type Logged, type Workout as WorkoutData } from './db'
import { advice, compare, deloadPlan, history, nextTarget, sessionSummary, together, upcoming, withoutDeload, workoutSteps } from './logic'
import { Pic } from './Pic'
import { exercises, plans, type PlanItem } from './plan'
import { clock, dayText, kgText, parseKg } from './format'
import { saveBackup } from './saveFile'
import Summary from './Summary'
import { ConfirmButton, Figures, Ring, SetRing, Trend } from './ui'
import { useFlash } from './useFlash'
import { useWakeLock } from './useWakeLock'

// shortcut: do szacunku „za ile minut” seria trwa 45 s; liczyć z zapisanych czasów, gdy szacunek zacznie przeszkadzać.
const SET_SECONDS = 45

// wspólne dla wszystkich serii: dwa szybkie tapnięcia nie mogą przeskoczyć dwóch stanów
let lastTap = 0

type Props = { workout: WorkoutData; data: Data; run: (write: () => Promise<void>) => void; visible: boolean }

export default function Workout({ workout, data, run, visible }: Props) {
  const plan = plans.find((p) => p.id === workout.plan)!
  const steps = workoutSteps(workout.deload ? deloadPlan(plan) : plan)
  const mine = data.sets.filter((s) => s.workout === workout.id).sort((a, b) => a.time - b.time)
  const doneKeys = new Set(mine.filter((s) => !s.warmup).map((s) => `${s.item}.${s.number}`))
  const left = upcoming(steps, doneKeys, workout.first)
  const prior = data.sets.filter((s) => s.workout !== workout.id)
  const exerciseOf = (item: PlanItem) => workout.swaps[item.code] ?? item.exercise

  const [now, setNow] = useState(() => Date.now())
  const [flash, setFlash] = useFlash(mine.length ? 'Przerwa skończona' : 'Rozgrzewka skończona')

  // zegar serii i przerwy; koniec przerwy to błysk (bez dźwięku, decyzja użytkownika)
  useEffect(() => {
    const timing = workout.restUntil !== undefined || workout.workStart !== undefined
    const id = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (workout.restUntil !== undefined && t >= workout.restUntil) {
        clearInterval(id)
        setFlash(true)
        run(() => updateWorkout(workout.id, { restUntil: undefined }))
      }
    }, timing ? 250 : 10_000) // między seriami zmieniają się tylko minuty treningu
    return () => clearInterval(id)
  }, [workout, run, setFlash])
  useWakeLock()

  const undo = () => {
    const last = mine.at(-1)!
    run(() => removeSet(last.id!, workout.id, { restUntil: undefined, workStart: undefined }))
  }
  const end = () => {
    const over = { end: Date.now(), restUntil: undefined, workStart: undefined }
    run(() => endWorkout(workout.id, over))
    if (!mine.length || data.settings.autoBackup === false || !backupDue(data, over.end)) return
    // bez czekania na zapis: okno Plików otwiera się tylko prosto z tapnięcia, a anulowane wróci po następnym treningu
    saveBackup({ ...data, workouts: data.workouts.map((w) => (w.id === workout.id ? { ...w, ...over } : w)) })
      .then((saved) => { if (saved) run(() => updateSettings({ lastExport: Date.now() })) })
  }
  const done = steps.length - left.length

  const name = `${plan.id === 'awaryjny' ? 'Awaryjny' : plan.name}${workout.deload ? ' · deload' : ''}`

  const note = (
    <label className="tile note">
      Notatka
      <textarea
        defaultValue={workout.note}
        // zapis przy pisaniu, nie przy wyjściu z pola: iOS może zamknąć aplikację bez tego zdarzenia
        onChange={(e) => {
          const text = e.target.value // odczyt od razu: zapis rusza później
          run(() => updateWorkout(workout.id, { note: text }))
        }}
      />
    </label>
  )

  if (!left.length) {
    return (
      <>
        <div>
          <h1>Trening skończony</h1>
          <p className="muted">{name}, {dayText(workout.start)}</p>
          <Summary workout={workout} data={data} />
          {note}
          <div className="choices"><button onClick={undo}>Cofnij ostatnią serię</button></div>
        </div>
        {visible && <div className="dock"><button className="main" onClick={() => { if (Date.now() - lastTap >= 600) { lastTap = Date.now(); end() } }}>Zakończ trening</button></div>}
      </>
    )
  }

  const step = left[0]
  const exercise = exerciseOf(step.item)

  return (
    <>
      <Step
        key={`${step.item.code}.${step.set}.${exercise}`}
        {...{ workout, data, run, now, step, exercise, visible, name }}
        isLast={left.length === 1}
        header={
          <header className="status">
            <Figures items={[['czas', Math.max(0, Math.floor((now - workout.start) / 60_000)), 'min'], ['objętość', sessionSummary(data.sets, workout.id).volume, 'kg'], ['serie', done, `z ${steps.length}`]]} />
          </header>
        }
      >
        <Schedule steps={left} onPick={(code) => run(() => updateWorkout(workout.id, { first: code, workStart: undefined }))} restLeft={Math.max(0, Math.ceil(((workout.restUntil ?? now) - now) / 1000))} exerciseOf={exerciseOf} />
        {note}
        <div className="choices">
          {mine.length > 0 && <button onClick={undo}>Cofnij ostatnią serię</button>}
          <ConfirmButton confirm="Tapnij jeszcze raz, aby zakończyć" onConfirm={end}>Zakończ trening</ConfirmButton>
        </div>
        {prior.length === 0 && <p className="muted">Pierwszy raz? Wpisz ciężar, aplikacja zapamięta go na następny trening.</p>}
      </Step>
      {flash}
    </>
  )
}

type StepProps = {
  workout: WorkoutData
  data: Data
  run: Props['run']
  now: number
  step: ReturnType<typeof workoutSteps>[number]
  exercise: string
  name: string
  isLast: boolean
  header: ReactNode
  children: ReactNode
  visible: boolean
}

/** Jedna seria: gotowość → seria → przerwa przed następną. Wpisane odstępstwa żyją do końca tej serii. */
function Step({ workout, data, run, now, step, exercise, name, isLast, header, children, visible }: StepProps) {
  const { item, set: number } = step
  const e = exercises[exercise]
  const sets = withoutDeload(data.sets, data.workouts, workout.id)
  const prior = sets.filter((s) => s.workout !== workout.id)
  const own = sets.filter((s) => s.exercise === exercise) // zegar tyka 4 razy na sekundę, więc nie z całej historii
  const targetOf = (n: number) => nextTarget(own, workout.id, item, exercise, n, workout.deload)
  const keyOf = (n: number) => `${item.code}.${n}.${exercise}`
  // liczby trzymamy też tutaj, bo zapis w telefonie trwa dłużej niż wpisanie następnej cyfry
  const [typed, setTyped] = useState<Record<string, Draft>>({})
  const valuesOf = (n: number): Draft => {
    const { kg, reps, rir } = targetOf(n)
    return typed[keyOf(n)] ?? workout.drafts?.[keyOf(n)] ?? { kg: kg === undefined ? '' : kgText(kg), reps, rir: parseInt(rir), warmup: false }
  }
  // każda wpisana liczba od razu trafia do telefonu, więc przetrwa zamknięcie aplikacji
  const change = (part: Partial<Draft>, n = number) => {
    const next = { ...valuesOf(n), ...part }
    setTyped((all) => ({ ...all, [keyOf(n)]: next }))
    run(() => updateWorkout(workout.id, (w) => ({ drafts: { ...w.drafts, [keyOf(n)]: next } })))
  }
  const target = targetOf(number)
  const { kg, reps, rir, warmup } = valuesOf(number)
  // otwarta poprawka: numer niezrobionej serii tego ćwiczenia albo zapisana seria
  const [editing, setEditing] = useState<number | Logged>()
  const [problem, setProblem] = useState('')
  const [wide, setWide] = useState(false) // „Pokaż wszystko” w trakcie serii
  const kgInput = useRef<HTMLInputElement>(null)

  const resting = workout.restUntil !== undefined && workout.restUntil > now
  const working = workout.workStart !== undefined
  const kgValue = parseKg(kg)
  const kgOk = Number.isFinite(kgValue) && kgValue >= 0
  const left = resting ? Math.min(workout.restTotal!, Math.ceil((workout.restUntil! - now) / 1000)) : 0
  const elapsed = working ? Math.max(0, Math.floor((now - workout.workStart!) / 1000)) : 0
  const open = (what: number | Logged) => setEditing(editing === what || (typeof editing === 'object' && typeof what === 'object' && editing.id === what.id) ? undefined : what)
  const lastTime = history(prior, exercise).at(-1)
  const mine = data.sets.filter((s) => s.workout === workout.id)
  const today = mine.filter((s) => s.item === item.code && !s.warmup)
  const saved = mine.filter((s) => !s.warmup).sort((a, b) => a.time - b.time).at(-1)
  const warming = resting && !mine.length // przerwa przed pierwszą serią
  const savedBefore = saved && history(prior, saved.exercise).at(-1)?.[saved.number - 1]
  const hint = today.length === 0 && !workout.deload ? advice(prior, item, exercise) : undefined
  const options = [...new Set([item.exercise, ...(exercises[item.exercise].alternatives ?? [])])]
  const goalSize = { '--chars': (kgOk ? kgText(kgValue) : '?').length } as CSSProperties
  const goal = <p className="target" style={goalSize}><b>{kgOk ? kgText(kgValue) : '?'}</b><small>kg</small><span>× {reps}</span></p>

  const tap = () => {
    if (Date.now() - Math.max(lastTap, workout.start) < 600) return
    lastTap = Date.now()
    if (resting) {
      setEditing(undefined)
      return run(() => updateWorkout(workout.id, { restUntil: undefined }))
    }
    if (!kgOk) {
      setProblem('Wpisz ciężar (0, jeśli bez obciążenia).')
      if (target.kg !== undefined || working) setEditing(number)
      return kgInput.current?.focus()
    }
    setProblem('')
    setEditing(undefined)
    if (!working) return run(() => updateWorkout(workout.id, { workStart: Date.now() }))
    const rest = warmup || isLast ? 0 : step.rest
    const time = Date.now()
    run(() => addSet(
      { workout: workout.id, item: item.code, number, exercise, kg: kgValue, reps, rir, time, ...(warmup && { warmup }) },
      // po rozgrzewce ta sama seria czeka dalej, więc ciężar zostaje
      (w) => {
        const { [keyOf(number)]: draft, ...drafts } = w.drafts ?? {}
        return { workStart: undefined, restUntil: rest ? time + rest * 1000 : undefined, restTotal: rest, drafts: warmup ? { ...drafts, [keyOf(number)]: { ...draft, warmup: false } } : drafts }
      },
    ))
    if (warmup) setTyped((all) => ({ ...all, [keyOf(number)]: { kg, reps, rir, warmup: false } }))
  }

  const short = (v: { kg: number | undefined; reps: number }) => (v.kg ? `${kgText(v.kg)}×${v.reps}` : `${v.reps} powt.`)

  return (
    <>
      {working && !wide ? (
        <section className="solo" aria-label="Aktualna seria">
          <header>
            <div><h1>{e.name}</h1><p>Seria <b>{number}</b> z {item.rir.length} · RIR <b>{target.rir}</b></p></div>
            <button onClick={() => setWide(true)}>Pokaż wszystko</button>
          </header>
          {goal}
          <p>Czas serii <b role="timer">{clock(elapsed)}</b></p>
        </section>
      ) : <div>
        {header}
        <div className="ex">
          <span className="round"><Pic exercise={exercise} /></span>
          <div><p className="muted">{name} · {item.code}</p><h1>{e.name}</h1></div>
        </div>
        {item.superset && <p className="muted">Superseria z {item.superset}: bez przerwy między ćwiczeniami.</p>}
        <section aria-label="Aktualna seria">
          {resting ? (
            <Ring tone={warming ? 'yellow' : 'cyan'} fraction={left / workout.restTotal!}>
              <p>{warming ? 'Rozgrzewka' : 'Przerwa'}</p>
              <p className="target time" role="timer">{clock(left)}</p>
              <p className="muted">{warming ? 'Potem' : 'Następna'}: seria {number},<br />{kgOk ? `${kgText(kgValue)} kg × ${reps}` : `${reps} powt.`}</p>
            </Ring>
          ) : (
            <SetRing count={item.rir.length} done={number - 1}>
              <p>Seria <b>{number}</b> z {item.rir.length} · RIR <b>{target.rir}</b></p>
              {goal}
              {working && <p className="muted">Czas serii <b role="timer">{clock(elapsed)}</b></p>}
            </SetRing>
          )}
          {resting && saved && (
            <div className="verdict">
              <p role="status">Zapisane: {kgText(saved.kg)} kg × {saved.reps}{savedBefore && ` · ${compare(savedBefore, saved)}`}</p>
              <button className="text" onClick={() => open(saved)}>Popraw</button>
            </div>
          )}
          {!resting && <button className="text" aria-expanded={editing === number} onClick={() => open(number)}>Inny wynik</button>}
          <ol className="sets">
            {item.rir.map((_, i) => {
              const n = i + 1
              const [was, done] = [lastTime?.[i], today.find((s) => s.number === n)]
              const plan = valuesOf(n)
              const plannedKg = parseKg(plan.kg)
              return (
                <li key={n}>
                  <button
                    className={done ? 'done' : undefined}
                    aria-current={n === number ? 'step' : undefined}
                    aria-expanded={typeof editing === 'object' ? editing.id === done?.id : editing === n}
                    onClick={() => open(done ?? n)}
                  >
                    <span>Seria {n}</span> <b>{short(done ?? { kg: Number.isFinite(plannedKg) ? plannedKg : undefined, reps: plan.reps })}</b>
                    {was && <small>{` było ${short(was)}`}</small>}
                    {done && was && done.exercise === exercise && <> <Trend kind={compare(was, done)} /></>}
                  </button>
                </li>
              )
            })}
          </ol>
          {!resting && !working && (target.kg === undefined || !lastTime || workout.deload || hint) && (
            <div className="tile hint">
              {target.kg === undefined && editing !== number && <KgField inputRef={kgInput} value={kg} onChange={(text) => change({ kg: text })} />}
              {target.kg === undefined && <p>Cel: <b>{reps}</b> powtórzeń</p>}
              {!lastTime && <p className="muted">Pierwszy raz w tym ćwiczeniu</p>}
              {workout.deload && lastTime && <p className="muted">Deload: tyle samo co ostatnio, bez dokładania.</p>}
              {hint && (
                <p>
                  {hint.progressed
                    ? `Wszystkie serie po ${hint.hi}: ${hint.up ? 'pora dołożyć ciężar' : `zrób trudniej (${e.step})`}.`
                    : `Zostań przy ciężarze i dołóż powtórzenie. Ciężar w górę po ${hint.hi} w każdej serii.`}
                </p>
              )}
              {hint?.up && (
                <div className="segments" role="group" aria-label="Ciężar na dziś">
                  <button aria-pressed={kgValue === hint.keep.kg} onClick={() => change({ kg: kgText(hint.keep.kg), reps: hint.keep.reps })}>Zostaw {kgText(hint.keep.kg)} kg</button>
                  <button aria-pressed={kgValue === hint.up.kg} onClick={() => change({ kg: kgText(hint.up!.kg), reps: hint.up!.reps })}>Dołóż: {kgText(hint.up.kg)} kg</button>
                </div>
              )}
            </div>
          )}
        </section>
        {((options.length > 1 && !resting) || e.tip) && (
          <section className="tile" aria-label="Ćwiczenie">
            {options.length > 1 && !resting && (
              <label className="swap">
                Zamień ćwiczenie
                <select
                  value={exercise}
                  onChange={(ev) => {
                    const chosen = ev.target.value // odczyt od razu: React zaraz przywróci starą wartość
                    run(() => updateWorkout(workout.id, { swaps: { ...workout.swaps, [item.code]: chosen }, workStart: undefined }))
                  }}
                >
                  {options.map((id) => <option key={id} value={id}>{exercises[id].name}</option>)}
                </select>
              </label>
            )}
            {e.tip && <details><summary>Wskazówka</summary>{e.tip}</details>}
          </section>
        )}
        {children}
      </div>}
      {visible && <div className={`dock ${resting ? 'rest' : working ? 'work' : ''}`}>
        {problem && <p className="warn glass" role="alert">{problem}</p>}
        {typeof editing === 'object' && <SavedEditor key={editing.id} set={editing} run={run} onClose={() => setEditing(undefined)} />}
        {typeof editing === 'number' && (
          <Editor title={`Seria ${editing}`} exercise={exercise} values={valuesOf(editing)} onChange={(part) => change(part, editing)} onClose={() => setEditing(undefined)} inputRef={kgInput}>
            {editing === number && <label className="check"><input type="checkbox" checked={warmup} onChange={(ev) => change({ warmup: ev.target.checked })} /> Seria rozgrzewkowa (nie liczy się)</label>}
          </Editor>
        )}
        <button className="main" onClick={tap} style={resting ? ({ '--left': left / workout.restTotal! } as CSSProperties) : undefined}>
          <span>{warming ? 'Przejdź do ćwiczeń' : resting ? 'Pomiń przerwę' : working ? (warmup ? 'Rozgrzewka zrobiona' : 'Seria zrobiona') : 'Zaczynam serię'}</span>
        </button>
      </div>}
    </>
  )
}

function KgField({ value, onChange, inputRef }: { value: string; onChange: (text: string) => void; inputRef?: Ref<HTMLInputElement> }) {
  return (
    <label className="kgfield">
      Ciężar w kg
      <input ref={inputRef} inputMode="decimal" autoComplete="off" placeholder="wpisz" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

type EditorProps = {
  title: string
  exercise: string
  values: { kg: string; reps: number; rir?: number }
  onChange: (part: { kg?: string; reps?: number; rir?: number }) => void
  onClose: () => void
  inputRef?: Ref<HTMLInputElement>
  children?: ReactNode
}

/** Kg, powtórzenia i RIR jednej serii, nad głównym przyciskiem. */
function Editor({ title, exercise, values, onChange, onClose, inputRef, children }: EditorProps) {
  const size = exercises[exercise].stepKg ?? 2.5
  const move = (by: number) => onChange({ kg: kgText(Math.max(0, (parseKg(values.kg) || 0) + by)) })
  const stepper = (label: string, value: number, set: (n: number) => void) => (
    <div className="stepper" role="group" aria-label={label}>
      <button aria-label={`${label} −1`} onClick={() => set(Math.max(0, value - 1))}>−1</button>
      <span>{label} <b>{value}</b></span>
      <button aria-label={`${label} +1`} onClick={() => set(value + 1)}>+1</button>
    </div>
  )
  return (
    <section className="edit glass" aria-label={`Popraw: ${title}`}>
      <header><h2>{title}</h2><button className="text" onClick={onClose}>Gotowe</button></header>
      <div className="stepper">
        <button aria-label={`Ciężar −${kgText(size)}`} onClick={() => move(-size)}>−{kgText(size)}</button>
        <KgField inputRef={inputRef} value={values.kg} onChange={(kg) => onChange({ kg })} />
        <button aria-label={`Ciężar +${kgText(size)}`} onClick={() => move(size)}>+{kgText(size)}</button>
      </div>
      {stepper('Powtórzenia', values.reps, (reps) => onChange({ reps }))}
      {values.rir !== undefined && stepper('RIR', values.rir, (rir) => onChange({ rir }))}
      {children}
    </section>
  )
}

/** Poprawka zapisanej serii: każda poprawna liczba od razu ją zmienia, a cele i rekordy liczą się od nowa. */
function SavedEditor({ set, run, onClose }: { set: Logged; run: Props['run']; onClose: () => void }) {
  const [values, setValues] = useState({ kg: kgText(set.kg), reps: set.reps, rir: set.rir })
  return (
    <Editor
      title={`Seria ${set.number}, ${exercises[set.exercise].name}`}
      exercise={set.exercise}
      values={values}
      onClose={onClose}
      onChange={(part) => {
        const next = { ...values, ...part }
        setValues(next)
        const kg = parseKg(next.kg)
        if (Number.isFinite(kg) && kg >= 0) run(() => updateSet({ ...set, ...next, kg }))
      }}
    />
  )
}

/** Ćwiczenia po bieżącym; `steps` zaczyna się od bieżącej serii. */
function Schedule({ steps, onPick, restLeft, exerciseOf }: { steps: ReturnType<typeof workoutSteps>; onPick: (code: string) => void; restLeft: number; exerciseOf: (item: PlanItem) => string }) {
  const rows: { item: PlanItem; set: number; minutes: number }[] = []
  let seconds = restLeft
  for (const { item, set, rest } of steps) {
    if (item.code !== steps[0].item.code && !rows.some((r) => r.item.code === item.code)) rows.push({ item, set, minutes: Math.max(1, Math.round(seconds / 60)) })
    seconds += SET_SECONDS + rest
  }
  if (!rows.length) return null
  return (
    <section className="tile" aria-label="Następne ćwiczenia">
      <h2>Potem</h2>
      <ul className="rows">
        {rows.map((r) => (
          <li key={r.item.code}>
            <Pic exercise={exerciseOf(r.item)} />
            <span>
              {exercises[exerciseOf(r.item)].name}
              <small>{r.item.code} · {r.item.reps.join('–')} powt. · {`za\u00a0ok.\u00a0${r.minutes}\u00a0min`}{r.set > 1 && ` · od serii ${r.set}`}</small>
            </span>
            {!together(r.item, steps[0].item.code) && (
              <button
                aria-label={`Zrób teraz: ${exercises[exerciseOf(r.item)].name}`}
                onClick={(e) => {
                  e.currentTarget.closest('.page')?.scrollTo({ top: 0 }) // wybrane ćwiczenie jest na górze ekranu
                  onPick(r.item.code)
                }}
              >
                Zrób teraz
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
