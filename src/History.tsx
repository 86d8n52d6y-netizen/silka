import { useState } from 'react'
import Chart, { type Point } from './Chart'
import { deleteSet, deleteWorkout, updateSet, type Data, type Logged, type Workout } from './db'
import { bodyweight, daysAgo, exerciseStats, monthChange, record, sessionSummary, weeklyVolume } from './logic'
import { exercises, plans } from './plan'
import { dayText, kgText, parseKg } from './format'
import { Pic } from './Pic'
import Summary from './Summary'
import { ConfirmButton, Screen, Trend, type Tone } from './ui'
import { useNow } from './useNow'

type Props = { data: Data; run: (write: () => Promise<void>) => void }

type Stats = ReturnType<typeof exerciseStats>[number]
type Metric = { name: string; tone: Tone; caption: string; unit: string; tick: number; value: (s: Stats) => number | undefined; label?: (s: Stats) => string }
const ONE_RM: Metric = { name: 'Szacowane 1RM', tone: 'orange', caption: 'Szacowany ciężar na 1 powtórzenie', unit: 'kg', tick: 5, value: (s) => s.oneRm }
const TOP: Metric = { name: 'Największy ciężar', tone: 'lime', caption: 'Najcięższa seria w treningu', unit: 'kg', tick: 5, value: (s) => s.top.kg, label: (s) => `${kgText(s.top.kg)} kg × ${s.top.reps}` }
const VOLUME: Metric = { name: 'Najlepsza objętość', tone: 'cyan', caption: 'Ciężar × powtórzenia w treningu', unit: 'kg', tick: 50, value: (s) => s.volume }
const REPS: Metric = { name: 'Najlepsza seria', tone: 'lime', caption: 'Najwięcej powtórzeń w jednej serii', unit: 'powt.', tick: 5, value: (s) => s.top.reps }
const ALL_REPS: Metric = { name: 'Suma powtórzeń', tone: 'cyan', caption: 'Powtórzenia w całym treningu', unit: 'powt.', tick: 5, value: (s) => s.reps }
const PERIODS = [['30 dni', 30], ['90 dni', 90], ['Wszystko', Infinity]] as const

/** Kafle z najlepszymi wynikami; tapnięty kafel pokazuje się na wykresie. */
function Progress({ sets, exercise, now }: { sets: Logged[]; exercise: string; now: number }) {
  const [picked, setPicked] = useState<Metric>()
  const [days, setDays] = useState<number>(90)
  const stats = exerciseStats(sets, exercise)
  const pointsOf = (m: Metric): Point[] => stats.flatMap((s) => {
    const value = m.value(s)
    return value === undefined ? [] : [{ time: s.time, value, label: `${m.label?.(s) ?? `${kgText(value)} ${m.unit}`}, ${dayText(s.time)}` }]
  })
  const fitting = stats.every((s) => s.top.kg === 0) ? [REPS, ALL_REPS] : bodyweight(exercise) ? [TOP, ALL_REPS] : [ONE_RM, TOP, VOLUME]
  const metrics = fitting.map((metric) => ({ metric, points: pointsOf(metric) })).filter((m) => m.points.length)
  const { metric, points } = metrics.find((m) => m.metric === picked) ?? metrics[0]
  const shown = points.filter((p) => daysAgo(p.time, now) < days)
  const changes = metrics.map((m) => monthChange(m.points, now))

  return (
    <>
      <div className="metrics" role="group" aria-label="Co pokazać na wykresie">
        {metrics.map((m, i) => {
          const change = changes[i]
          return (
            <button key={m.metric.name} className={m.metric.tone} aria-pressed={m.metric === metric} onClick={() => setPicked(m.metric)}>
              <span>{m.metric.name}</span>
              <b>{kgText(Math.max(...m.points.map((p) => p.value)))} {m.metric.unit}</b>
              {change === 0 && <Trend kind="utrzymane" />}
              {!!change && <Trend kind={change > 0 ? 'lepiej' : 'mniej powtórzeń'}>{change > 0 ? '+' : '−'}{Math.abs(change)}%</Trend>}
            </button>
          )
        })}
      </div>
      {shown.length > 0
        ? <div className={metric.tone}><Chart key={`${metric.name}.${days}`} points={shown} caption={metric.caption} tick={metric.tick} /></div>
        : <p className="muted empty">Brak treningów z tym ćwiczeniem w tym okresie.</p>}
      <div className="segments" role="group" aria-label="Okres">
        {PERIODS.map(([name, n]) => <button key={name} aria-pressed={days === n} onClick={() => setDays(n)}>{name}</button>)}
      </div>
      <p className="muted fine">
        {changes.some((c) => c !== undefined) ? 'Zmiana: ostatnie 30 dni wobec poprzednich 30.' : 'Zmiana w procentach pojawi się, gdy będą wyniki z ostatnich 30 dni i z 30 dni przed nimi.'}
        {metrics.some((m) => m.metric === ONE_RM) && ' Szacowane 1RM liczy się z ciężaru i powtórzeń, to nie jest wynik z siłowni.'}
      </p>
    </>
  )
}

export default function History({ data, run, chosen, onChoose }: Props & { chosen?: string; onChoose: (exercise: string) => void }) {
  // ćwiczenia z historią, ostatnio robione na początku
  const done = [...new Set(data.sets.filter((s) => !s.warmup).sort((a, b) => b.time - a.time).map((s) => s.exercise))]
  const exercise = chosen && done.includes(chosen) ? chosen : done[0]
  const now = useNow()
  const byWorkout = Map.groupBy(data.sets, (s) => s.workout)
  const volume = Object.entries(weeklyVolume(data.sets, now))
  const best = exercise ? record(data.sets, exercise) : undefined

  return (
    <Screen title="Historia">
      {!data.workouts.some((w) => w.end) && <p className="muted">Tu pojawią się Twoje treningi i wykresy po pierwszej zapisanej serii.</p>}
      {exercise && (
        <div className="circles" role="group" aria-label="Ćwiczenie">
          {done.map((id) => <button key={id} aria-pressed={id === exercise} onClick={() => onChoose(id)}><Pic exercise={id} /><span>{exercises[id].name}</span></button>)}
        </div>
      )}
      {exercise && (
        <section className="tile" aria-label="Postęp w ćwiczeniu">
          <h2>{exercises[exercise].name}</h2>
          <Progress key={exercise} sets={data.sets} exercise={exercise} now={now} />
          {best && <p>Rekord: <b>{kgText(best.kg)} kg × {best.reps}</b>, {dayText(best.time)}</p>}
        </section>
      )}
      {volume.length > 0 && (
        <details className="tile">
          <summary>Serie w tym tygodniu na mięśnie</summary>
          <ul>{volume.map(([muscle, n]) => <li key={muscle}>{muscle}: <b>{kgText(n)}</b></li>)}</ul>
        </details>
      )}
      {data.workouts.filter((w) => w.end).reverse().map((w) => <WorkoutRow key={w.id} workout={w} sets={byWorkout.get(w.id) ?? []} data={data} run={run} />)}
    </Screen>
  )
}

/** Wnętrze powstaje dopiero po rozwinięciu: lata treningów to tysiące pól, które spowalniałyby zapis serii. */
function WorkoutRow({ workout: w, sets: all, data, run }: { workout: Workout; sets: Logged[] } & Props) {
  const [open, setOpen] = useState(false)
  const sets = [...all].sort((a, b) => a.time - b.time)
  const { sets: count, volume } = sessionSummary(sets, w.id)
  return (
    <details className="tile workout" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><i className={`letter plan-${w.plan}`} aria-hidden="true">{w.plan === 'awaryjny' ? '1×' : w.plan}</i><span>{dayText(w.start)} · {w.plan === 'awaryjny' ? 'Awaryjny' : plans.find((p) => p.id === w.plan)!.name}{w.deload && ' · deload'}<small className="muted">serie: {count} · {volume} kg</small></span></summary>
      {open && (
        <>
          <Summary workout={w} data={data} />
          {[...new Set(sets.map((s) => s.exercise))].map((id) => (
            <section key={id} aria-label={`${exercises[id].name}, ${dayText(w.start)}`}>
              <h2>{exercises[id].name}</h2>
              {sets.filter((s) => s.exercise === id).map((s) => <SetRow key={s.id} set={s} run={run} />)}
            </section>
          ))}
          {w.note && <p className="muted">Notatka: {w.note}</p>}
          <div className="choices">
            <ConfirmButton confirm="Tapnij jeszcze raz: usuń na stałe" onConfirm={() => run(() => deleteWorkout(w.id))}>Usuń ten trening</ConfirmButton>
          </div>
        </>
      )}
    </details>
  )
}

/** Poprawka zapisanej serii; wszystko (rekordy, cele, wykres) liczy się z niej od nowa. */
function SetRow({ set, run }: { set: Logged; run: Props['run'] }) {
  const [kg, setKg] = useState(kgText(set.kg))
  const [reps, setReps] = useState(String(set.reps))
  const name = `${set.warmup ? 'Rozgrzewka' : 'S' + set.number}`
  const save = (kgValue: number, repsValue: number) => {
    if (Number.isFinite(kgValue) && kgValue >= 0 && Number.isInteger(repsValue) && repsValue >= 0) run(() => updateSet({ ...set, kg: kgValue, reps: repsValue }))
  }
  return (
    <div className="setrow">
      <span>{name}</span>
      <label>kg<input inputMode="decimal" aria-label={`${name} kg`} value={kg} onChange={(e) => { setKg(e.target.value); save(parseKg(e.target.value), parseKg(reps)) }} /></label>
      <label>powt.<input inputMode="numeric" aria-label={`${name} powt.`} value={reps} onChange={(e) => { setReps(e.target.value); save(parseKg(kg), parseKg(e.target.value)) }} /></label>
      <ConfirmButton confirm="Na pewno?" onConfirm={() => run(() => deleteSet(set.id!))}>Usuń</ConfirmButton>
    </div>
  )
}
