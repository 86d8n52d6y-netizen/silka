import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { addSet, discardWorkout, removeSet, updateWorkout, type Data, type Draft, type Workout as WorkoutData } from './db'
import { advice, compare, history, nextTarget, sessionSummary, together, upcoming, workoutSteps } from './logic'
import { exercises, plans, type PlanItem } from './plan'
import { dayText, kgText, parseKg, setText } from './format'
import Summary from './Summary'
import { ConfirmButton, Figures, Trend } from './ui'

// shortcut: do szacunku „za ile minut” seria trwa 45 s; liczyć z zapisanych czasów, gdy szacunek zacznie przeszkadzać.
const SET_SECONDS = 45

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
// wspólne dla wszystkich serii: dwa szybkie tapnięcia nie mogą przeskoczyć dwóch stanów
let lastTap = 0

type Props = { workout: WorkoutData; data: Data; run: (write: () => Promise<void>) => void; visible: boolean }

export default function Workout({ workout, data, run, visible }: Props) {
  const plan = plans.find((p) => p.id === workout.plan)!
  const steps = workoutSteps(plan)
  const mine = data.sets.filter((s) => s.workout === workout.id).sort((a, b) => a.time - b.time)
  const doneKeys = new Set(mine.filter((s) => !s.warmup).map((s) => `${s.item}.${s.number}`))
  const left = upcoming(steps, doneKeys, workout.first)
  const prior = data.sets.filter((s) => s.workout !== workout.id)
  const exerciseOf = (item: PlanItem) => workout.swaps[item.code] ?? item.exercise

  const [now, setNow] = useState(() => Date.now())
  const [flash, setFlash] = useState(false)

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
  }, [workout, run])
  useEffect(() => {
    if (!flash) return
    const id = setTimeout(() => setFlash(false), 2000)
    return () => clearTimeout(id)
  }, [flash])

  // ekran nie gaśnie w trakcie treningu; po powrocie do aplikacji blokadę trzeba wziąć od nowa
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let gone = false
    const take = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (gone) l.release(); else lock = l }, () => {})
    }
    take()
    document.addEventListener('visibilitychange', take)
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', take)
      lock?.release()
    }
  }, [])

  const undo = () => {
    const last = mine.at(-1)!
    run(() => removeSet(last.id!, workout.id, { restUntil: undefined, workStart: undefined, draft: undefined }))
  }
  // trening bez żadnej serii się nie odbył: nie może wpływać na propozycję A/B ani ostrzeżenie 48 h
  const end = () => run(() => (mine.length ? updateWorkout(workout.id, { end: Date.now(), restUntil: undefined, workStart: undefined }) : discardWorkout(workout.id)))
  const done = steps.length - left.length

  const name = plan.id === 'awaryjny' ? 'Awaryjny' : plan.name

  const note = (
    <label className="note">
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
        {visible && <div className="dock glass"><button className="main" onClick={() => { if (Date.now() - lastTap >= 600) end() }}>Zakończ trening</button></div>}
      </>
    )
  }

  const step = left[0]
  const exercise = exerciseOf(step.item)

  return (
    <>
      <Step
        key={`${step.item.code}.${step.set}.${exercise}`}
        {...{ workout, data, run, now, step, exercise, visible }}
        isLast={left.length === 1}
        header={
          <header className="status">
            <p className="top">{name} · {step.item.code}</p>
            <Figures items={[['czas', Math.max(0, Math.floor((now - workout.start) / 60_000)), 'min'], ['objętość', sessionSummary(data.sets, workout.id).volume, 'kg'], ['serie', done, `z ${steps.length}`]]} />
            <progress max={steps.length} value={done} aria-label="Postęp treningu" />
          </header>
        }
      >
        <Schedule steps={left} onPick={(code) => run(() => updateWorkout(workout.id, { first: code, workStart: undefined }))} resting={workout.restUntil !== undefined} restLeft={Math.max(0, Math.ceil(((workout.restUntil ?? now) - now) / 1000))} exerciseOf={exerciseOf} />
        {note}
        <div className="choices">
          {mine.length > 0 && <button onClick={undo}>Cofnij ostatnią serię</button>}
          <ConfirmButton confirm="Tapnij jeszcze raz, aby zakończyć" onConfirm={end}>Zakończ trening</ConfirmButton>
        </div>
        {prior.length === 0 && <p className="muted">Pierwszy raz? Wpisz ciężar, aplikacja zapamięta go na następny trening.</p>}
      </Step>
      {flash && <div className="flash" role="status"><span>Przerwa skończona</span></div>}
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
  isLast: boolean
  header: ReactNode
  children: ReactNode
  visible: boolean
}

/** Jedna seria: gotowość → seria → przerwa przed następną. Wpisane odstępstwa żyją do końca tej serii. */
function Step({ workout, data, run, now, step, exercise, isLast, header, children, visible }: StepProps) {
  const { item, set: number } = step
  const e = exercises[exercise]
  const target = nextTarget(data.sets, workout.id, item, exercise, number)
  const key = `${item.code}.${number}.${exercise}`
  const draft = workout.draft?.key === key ? workout.draft : undefined
  const [values, setValues] = useState<Draft>(() => draft ?? { key, kg: target.kg === undefined ? '' : kgText(target.kg), reps: target.reps, rir: parseInt(target.rir), warmup: false })
  const { kg, reps, rir, warmup } = values
  // każda wpisana liczba od razu trafia do telefonu, więc przetrwa zamknięcie aplikacji
  const change = (part: Partial<Draft>) => {
    const next = { ...values, ...part }
    setValues(next)
    run(() => updateWorkout(workout.id, { draft: next }))
  }
  const setKg = (text: string) => change({ kg: text })
  const [editing, setEditing] = useState(false)
  const [problem, setProblem] = useState('')
  const kgInput = useRef<HTMLInputElement>(null)

  const resting = workout.restUntil !== undefined && workout.restUntil > now
  const working = workout.workStart !== undefined
  const kgValue = parseKg(kg)
  const kgOk = Number.isFinite(kgValue) && kgValue >= 0
  const left = resting ? Math.min(workout.restTotal!, Math.ceil((workout.restUntil! - now) / 1000)) : 0
  const elapsed = working ? Math.max(0, Math.floor((now - workout.workStart!) / 1000)) : 0
  const lastTime = history(data.sets.filter((s) => s.workout !== workout.id), exercise).at(-1)
  const today = data.sets.filter((s) => s.workout === workout.id && s.item === item.code && !s.warmup).sort((a, b) => a.number - b.number)
  const saved = data.sets.filter((s) => s.workout === workout.id && !s.warmup).sort((a, b) => a.time - b.time).at(-1)
  const savedBefore = saved && history(data.sets.filter((s) => s.workout !== workout.id), saved.exercise).at(-1)?.[saved.number - 1]
  const hint = today.length === 0 ? advice(data.sets.filter((s) => s.workout !== workout.id), item, exercise) : undefined
  const options = [...new Set([item.exercise, ...(exercises[item.exercise].alternatives ?? [])])]
  const goal = <><b>{kgOk ? kgText(kgValue) : '?'}</b><small>kg</small>× <b>{reps}</b></>
  const goalSize = { '--chars': `${kgOk ? kgText(kgValue) : '?'}${reps}`.length } as CSSProperties
  const seriesLine = <p>Seria <b>{number}</b> z {item.rir.length} · RIR <b>{target.rir}</b></p>

  const tap = () => {
    if (Date.now() - Math.max(lastTap, workout.start) < 600) return
    lastTap = Date.now()
    if (resting) return run(() => updateWorkout(workout.id, { restUntil: undefined }))
    if (!kgOk) {
      setProblem('Wpisz ciężar (0, jeśli bez obciążenia).')
      setEditing(target.kg !== undefined || working)
      return kgInput.current?.focus()
    }
    setProblem('')
    if (!working) return run(() => updateWorkout(workout.id, { workStart: Date.now() }))
    const rest = warmup || isLast ? 0 : step.rest
    const time = Date.now()
    run(() => addSet(
      { workout: workout.id, item: item.code, number, exercise, kg: kgValue, reps, rir, time, ...(warmup && { warmup }) },
      // po rozgrzewce ta sama seria czeka dalej, więc ciężar zostaje
      { workStart: undefined, restUntil: rest ? time + rest * 1000 : undefined, restTotal: rest, draft: warmup ? { ...values, warmup: false } : undefined },
    ))
    setValues({ ...values, warmup: false })
    setEditing(false)
  }

  const kgField = (
    <label className="kgfield">
      Ciężar w kg
      <input ref={kgInput} inputMode="decimal" autoComplete="off" placeholder="wpisz" value={kg} onChange={(ev) => setKg(ev.target.value)} />
    </label>
  )
  const stepper = (label: string, value: number, change: (n: number) => void, size = 1) => (
    <div className="stepper" role="group" aria-label={label}>
      <button aria-label={`${label} −${kgText(size)}`} onClick={() => change(Math.max(0, value - size))}>−{kgText(size)}</button>
      <span>{label} <b>{kgText(value)}</b></span>
      <button aria-label={`${label} +${kgText(size)}`} onClick={() => change(value + size)}>+{kgText(size)}</button>
    </div>
  )

  return (
    <>
      <div>
        {header}
        <h1>{e.name}</h1>
        {item.superset && <p className="muted">Superseria z {item.superset}: bez przerwy między ćwiczeniami.</p>}
        <section className="hero" aria-label="Aktualna seria">
          {resting ? (
            <Ring fraction={left / workout.restTotal!}>
              <p>Przerwa</p>
              <p className="target time" role="timer">{clock(left)}</p>
              <p>Następna: seria {number},<br />{kgOk ? `${kgText(kgValue)} kg × ${reps}` : `${reps} powt.`}</p>
            </Ring>
          ) : working ? (
            <Ring fraction={(elapsed % 60) / 60}>
              {seriesLine}
              <p className="target" style={goalSize}>{goal}</p>
              <p>Czas serii <b role="timer">{clock(elapsed)}</b></p>
            </Ring>
          ) : (
            <>
              {seriesLine}
              {target.kg === undefined ? <>{kgField}<p>Cel: <b>{reps}</b> powtórzeń</p></> : <p className="target" style={goalSize}>{goal}</p>}
              {!lastTime && <p className="muted">Pierwszy raz w tym ćwiczeniu</p>}
              {hint && (
                <div className="advice">
                  <p>
                    {hint.progressed
                      ? `Wszystkie serie po ${hint.hi}: ${hint.up ? 'pora dołożyć ciężar' : `zrób trudniej (${e.step})`}.`
                      : `Zostań przy ciężarze i dołóż powtórzenie. Ciężar w górę po ${hint.hi} w każdej serii.`}
                  </p>
                  {hint.up && (
                    <div role="group" aria-label="Ciężar na dziś">
                      <button aria-pressed={kgValue === hint.keep.kg} onClick={() => change({ kg: kgText(hint.keep.kg), reps: hint.keep.reps })}>Zostaw {kgText(hint.keep.kg)} kg</button>
                      <button aria-pressed={kgValue === hint.up.kg} onClick={() => change({ kg: kgText(hint.up!.kg), reps: hint.up!.reps })}>Dołóż: {kgText(hint.up.kg)} kg</button>
                    </div>
                  )}
                </div>
              )}
              {(lastTime || today.length > 0) && (
                <table className="sets">
                  <thead><tr><th scope="col">Seria</th><th scope="col">Ostatnio</th><th scope="col">Dziś</th></tr></thead>
                  <tbody>
                    {item.rir.map((_, i) => {
                      const [prev, done] = [lastTime?.[i], today.find((s) => s.number === i + 1)]
                      const plan = i + 1 === number ? { kg: kgOk ? kgValue : undefined, reps } : nextTarget(data.sets, workout.id, item, exercise, i + 1)
                      return (
                        <tr key={i} aria-current={i + 1 === number ? 'step' : undefined}>
                          <td>{i + 1}</td>
                          <td>{prev ? setText(prev) : '–'}</td>
                          <td>
                            {done ? setText(done) : plan.kg === undefined ? `${plan.reps} powt.` : setText({ kg: plan.kg, reps: plan.reps })}
                            {done && prev && done.exercise === exercise && <> <Trend kind={compare(prev, done)} /></>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </>
          )}
        </section>
        {resting && saved && (
          <p className="verdict" role="status">
            Zapisane: {kgText(saved.kg)} kg × {saved.reps}{savedBefore && ` · ${compare(savedBefore, saved)}`}
          </p>
        )}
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
        {e.tip && <details className="tip"><summary>Wskazówka</summary>{e.tip}</details>}
        {children}
      </div>
      {visible && <div className={`dock glass ${resting ? 'rest' : ''}`}>
        {problem && <p className="warn" role="alert">{problem}</p>}
        {editing && !resting && (
          <div className="edit" id="edit">
            {(target.kg !== undefined || working) && (
              <div className="kgrow">
                <button aria-label={`Ciężar −${kgText(e.stepKg ?? 2.5)}`} onClick={() => setKg(kgText(Math.max(0, (kgOk ? kgValue : 0) - (e.stepKg ?? 2.5))))}>−{kgText(e.stepKg ?? 2.5)}</button>
                {kgField}
                <button aria-label={`Ciężar +${kgText(e.stepKg ?? 2.5)}`} onClick={() => setKg(kgText((kgOk ? kgValue : 0) + (e.stepKg ?? 2.5)))}>+{kgText(e.stepKg ?? 2.5)}</button>
              </div>
            )}
            {stepper('Powtórzenia', reps, (n) => change({ reps: n }))}
            {stepper('RIR', rir, (n) => change({ rir: n }))}
            <label className="check"><input type="checkbox" checked={warmup} onChange={(ev) => change({ warmup: ev.target.checked })} /> Seria rozgrzewkowa (nie liczy się)</label>
          </div>
        )}
        <button className="main" onClick={tap} style={resting ? ({ '--left': left / workout.restTotal! } as CSSProperties) : undefined}>
          <span>{resting ? 'Pomiń przerwę' : working ? (warmup ? 'Rozgrzewka zrobiona' : 'Seria zrobiona') : 'Zaczynam serię'}</span>
        </button>
        {!resting && <button className="alt" aria-expanded={editing} aria-controls="edit" onClick={() => setEditing(!editing)}>Inny wynik</button>}
      </div>}
    </>
  )
}

function Ring({ fraction, children }: { fraction: number; children: ReactNode }) {
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="46" />
        <circle className="arc" cx="50" cy="50" r="46" pathLength="100" style={{ strokeDashoffset: 100 - fraction * 100 }} />
      </svg>
      <span className="disc glass" />
      <div>{children}</div>
    </div>
  )
}

/** Co po bieżącej serii; `steps` zaczyna się od niej. */
function Schedule({ steps, onPick, resting, restLeft, exerciseOf }: { steps: ReturnType<typeof workoutSteps>; onPick: (code: string) => void; resting: boolean; restLeft: number; exerciseOf: (item: PlanItem) => string }) {
  // w przerwie bieżąca seria jest dopiero przed nami
  const from = resting ? 0 : 1
  const rows: { item: PlanItem; set: number; minutes: number }[] = []
  let seconds = 0
  for (let i = 0; i < steps.length; i++) {
    const { item, set, rest } = steps[i]
    if (i >= from && !rows.some((r) => r.item.code === item.code)) rows.push({ item, set, minutes: Math.max(1, Math.round(seconds / 60)) })
    seconds += SET_SECONDS + rest
  }
  if (!rows.length) return null
  return (
    <table>
      <thead><tr><th scope="col">Kiedy</th><th scope="col">Następne</th><th scope="col">Seria</th></tr></thead>
      <tbody>
        {rows.map((r, n) => (
          <tr key={r.item.code}>
            <td>{n === 0 ? (resting ? clock(restLeft) : 'potem') : `ok. ${r.minutes} min`}</td>
            <td>
              {exercises[exerciseOf(r.item)].name}<span>{r.item.code} · {r.item.reps.join('–')} powt.</span>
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
            </td>
            <td>{r.set}/{r.item.rir.length}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
