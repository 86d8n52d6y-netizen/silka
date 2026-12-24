import { useEffect, useState } from 'react'
import { backupDue } from './backup'
import { createWorkout, type Data } from './db'
import { dayText } from './format'
import { deloadEnd, tooSoonAfterA } from './logic'
import { exercises, formatRest, plans, WARMUP, type Plan } from './plan'
import { requestPersist, type PersistState } from './storage'
import { useNow } from './useNow'
import { warnings } from './warnings'

const day = (t: number) => new Date(t).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })

export default function Home({ data, run, visible }: { data: Data; run: (write: () => Promise<void>) => void; visible: boolean }) {
  const [persist, setPersist] = useState<PersistState | null>(null)
  const now = useNow()
  useEffect(() => { requestPersist().then(setPersist, () => setPersist('nieobsługiwane')) }, [])

  const last = data.workouts.filter((w) => w.plan !== 'awaryjny').at(-1)
  const next = last?.plan === 'A' ? 'B' : 'A'
  const other = next === 'A' ? 'B' : 'A'
  const lastA = data.workouts.filter((w) => w.plan === 'A').at(-1)
  const tooSoon = next === 'B' && !!lastA && tooSoonAfterA(lastA.start, now)
  const previous = data.workouts.at(-1)
  const deload = deloadEnd(data.settings.deloadStart, now)
  const start = (plan: Plan['id']) => {
    if (Date.now() - (previous?.end ?? 0) < 600) return // drugie tapnięcie „Zakończ trening” trafia już tutaj
    const time = Date.now()
    const warmup = (data.settings.warmupMinutes ?? WARMUP) * 60
    // trening zaczyna się rozgrzewką: to przerwa przed pierwszą serią
    run(() => createWorkout({ id: crypto.randomUUID(), plan, start: time, swaps: {}, restUntil: time + warmup * 1000, restTotal: warmup, ...(deloadEnd(data.settings.deloadStart, time) && { deload: true }) }))
  }

  return (
    <>
      <h1>Siłka</h1>
      <section className="tile compact" aria-label="Następny trening">
        <p className="next">Dziś pora na <b>Trening {next}</b></p>
        {previous && <p className="muted">Ostatnio: {plans.find((p) => p.id === previous.plan)!.name}, {day(previous.start)}</p>}
        {deload && <p>Tydzień deloadu do {dayText(deload)}: ten sam ciężar, o serię mniej.</p>}
        {tooSoon && <p className="warn">Trening A był mniej niż 48 h temu. Plan zakłada min. 48 h przerwy przed B.</p>}
        {warnings(data, now).map((text) => <p className="warn" key={text}>{text}</p>)}
        {backupDue(data, now) && <p className="warn">Od tygodnia nie było kopii danych. Zrób ją w Ustawieniach.</p>}
      </section>
        <div className="choices">
          <button onClick={() => start(other)}>Zacznij Trening {other}</button>
          <button onClick={() => start('awaryjny')}>W tym tygodniu tylko jeden trening</button>
        </div>
        <details className="plan">
          <summary>Zobacz plan</summary>
          {plans.map((p) => (
            <section key={p.id} aria-labelledby={`plan-${p.id}`}>
              <h2 id={`plan-${p.id}`}>{p.name}</h2>
              <ul>
                {p.items.map((i) => {
                  const e = exercises[i.exercise]
                  return (
                    <li key={i.code}>
                      <strong>{i.code} {e.name}</strong>
                      {i.superset && <> · superseria z {i.superset}</>}
                      <br />
                      {i.rir.length} × {i.reps.join('–')} · RIR {i.rir.join('/')} · przerwa {formatRest(i.rest)} · skok {e.step}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </details>
        <p className="muted">Przechowywanie danych: <strong>{persist ?? 'sprawdzam…'}</strong></p>
      {visible && (
        <div className="dock glass">
          <button className="main" onClick={() => start(next)}>Zacznij Trening {next}</button>
        </div>
      )}
    </>
  )
}
