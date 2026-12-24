import type { Data, Workout } from './db'
import { dayText, kgText, setText } from './format'
import { compareSessions, deloadPlan, newRecords, platesOf, sessionSummary } from './logic'
import { Pic } from './Pic'
import { exercises, plans } from './plan'
import { Barbell, Figures, Trend } from './ui'

/** Podsumowanie treningu, na jego końcu i w Historii. Tłem jest poprzedni trening tego samego typu. */
export default function Summary({ workout, data }: { workout: Workout; data: Data }) {
  const { sets, volume, last } = sessionSummary(data.sets, workout.id)
  // deload ma mniej serii, więc ani on, ani porównanie z nim nic nie mówi o formie
  const previous = workout.deload ? undefined : data.workouts.filter((w) => w.plan === workout.plan && !w.deload && w.start < workout.start).at(-1)
  const before = previous && sessionSummary(data.sets, previous.id).volume
  const change = before ? Math.round((volume / before - 1) * 100) : undefined
  const plan = plans.find((p) => p.id === workout.plan)!
  const side = { plan: workout.plan, plates: platesOf(workout.deload ? deloadPlan(plan) : plan, data.sets, workout.id) }
  const records = newRecords(data.sets, workout.id)
  const day = dayText(workout.start) // w Historii można rozwinąć kilka treningów, nazwy sekcji muszą się różnić

  return (
    <>
      <section className="tile" aria-label={`Podsumowanie, ${day}`}>
        <Barbell left={side} right={side} />
        {/* do ostatniej serii, nie do „Zakończ trening”: ten przycisk łatwo tapnąć dużo później */}
        <Figures items={[['czas', Math.max(0, Math.round(((last ?? workout.start) - workout.start) / 60_000)), 'min'], ['objętość', volume, 'kg'], ['serie', sets]]} />
        {workout.deload && <p className="muted">Tydzień deloadu: bez porównania z poprzednim treningiem.</p>}
        {previous && change !== undefined && (
          <p>
            {change === 0
              ? <Trend kind="utrzymane">Objętość taka sama jak {dayText(previous.start)}</Trend>
              : <Trend kind={change > 0 ? 'lepiej' : 'mniej powtórzeń'}>Objętość o {Math.abs(change)}% {change > 0 ? 'większa' : 'mniejsza'} niż {dayText(previous.start)}</Trend>}
          </p>
        )}
      </section>
      {records.length > 0 && (
        <section className="tile records" aria-label={`Nowe rekordy, ${day}`}>
          <h2>Nowe rekordy: {records.length}</h2>
          <ul className="rows">
            {records.map(({ exercise, now, was }) => (
              <li key={exercise}><Pic exercise={exercise} /><span>{exercises[exercise].name}</span><p><b>{now.kg ? `${kgText(now.kg)} kg × ${now.reps}` : setText(now)}</b><small>było {setText(was)}</small></p></li>
            ))}
          </ul>
        </section>
      )}
      <section className="tile" aria-label={`Ćwiczenia w treningu, ${day}`}>
        <h2>{previous ? `W porównaniu z ${dayText(previous.start)}` : 'Zapisane serie'}</h2>
        <ul className="compare">
          {compareSessions(data.sets, workout.id, previous?.id).map(({ exercise, sets, verdict }) => (
            <li key={exercise}>
              {exercises[exercise].name}
              {verdict && <Trend kind={verdict} />}
              <small className="muted">{sets.every((s) => s.kg === 0) ? `${sets.map((s) => s.reps).join(', ')} powt.` : sets.map((s) => `${kgText(s.kg)}×${s.reps}`).join(', ')}</small>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
