import { useState } from 'react'
import Chart from './Chart'
import { deleteSet, deleteWorkout, updateSet, type Data, type Logged, type Workout } from './db'
import { history, record, weeklyVolume } from './logic'
import { exercises, plans } from './plan'
import { dayText, kgText, parseKg } from './format'
import { ConfirmButton, Screen } from './ui'
import { useNow } from './useNow'

type Props = { data: Data; run: (write: () => Promise<void>) => void }

export default function History({ data, run }: Props) {
  // ćwiczenia z historią, ostatnio robione na początku
  const done = [...new Set(data.sets.filter((s) => !s.warmup).sort((a, b) => b.time - a.time).map((s) => s.exercise))]
  const [chosen, setChosen] = useState<string>()
  const exercise = chosen && done.includes(chosen) ? chosen : done[0]
  const tops = exercise ? history(data.sets, exercise).map((sets) => ({ ...[...sets].sort((a, b) => b.kg - a.kg || b.reps - a.reps)[0], time: sets[0].time })) : []
  // ćwiczenia bez obciążenia pokazują powtórzenia zamiast kg
  const byReps = tops.every((s) => s.kg === 0)
  const points = tops.map((s) => ({ time: s.time, value: byReps ? s.reps : s.kg, label: `${byReps ? `${s.reps} powt.` : `${kgText(s.kg)} kg × ${s.reps}`}, ${dayText(s.time)}` }))
  const now = useNow()
  const byWorkout = Map.groupBy(data.sets, (s) => s.workout)
  const volume = Object.entries(weeklyVolume(data.sets, now))
  const best = exercise ? record(data.sets, exercise) : undefined

  return (
    <Screen title="Historia">
      {!data.workouts.some((w) => w.end) && <p className="muted">Tu pojawią się Twoje treningi i wykresy po pierwszej zapisanej serii.</p>}
      {exercise && (
        <section className="tile" aria-label="Postęp w ćwiczeniu">
          <label className="swap">
            Ćwiczenie
            <select value={exercise} onChange={(e) => setChosen(e.target.value)}>
              {done.map((id) => <option key={id} value={id}>{exercises[id].name}</option>)}
            </select>
          </label>
          <Chart key={exercise} points={points} caption={`Najcięższa seria w treningu (${byReps ? 'powt.' : 'kg'})`} />
          {best && <p>Rekord: <b>{kgText(best.kg)} kg × {best.reps}</b>, {dayText(best.time)}</p>}
        </section>
      )}
      {volume.length > 0 && (
        <details className="workout">
          <summary>Serie w tym tygodniu na mięśnie</summary>
          <ul>{volume.map(([muscle, n]) => <li key={muscle}>{muscle}: <b>{kgText(n)}</b></li>)}</ul>
        </details>
      )}
      {data.workouts.filter((w) => w.end).reverse().map((w) => <WorkoutRow key={w.id} workout={w} sets={byWorkout.get(w.id) ?? []} run={run} />)}
    </Screen>
  )
}

/** Wnętrze powstaje dopiero po rozwinięciu: lata treningów to tysiące pól, które spowalniałyby zapis serii. */
function WorkoutRow({ workout: w, sets: all, run }: { workout: Workout; sets: Logged[]; run: Props['run'] }) {
  const [open, setOpen] = useState(false)
  const sets = [...all].sort((a, b) => a.time - b.time)
  return (
    <details className="workout" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{dayText(w.start)} · {w.plan === 'awaryjny' ? 'Awaryjny' : plans.find((p) => p.id === w.plan)!.name} · serie: {sets.filter((s) => !s.warmup).length}</summary>
      {open && (
        <>
          {[...new Set(sets.map((s) => s.exercise))].map((id) => (
            <section key={id} aria-label={exercises[id].name}>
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
