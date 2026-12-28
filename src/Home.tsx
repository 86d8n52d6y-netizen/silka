import { useEffect, useState } from 'react'
import { backupDue } from './backup'
import { createWorkout, type Data } from './db'
import { dayText } from './format'
import { deloadEnd, deloadPlan, hardRunYesterday, tooSoonAfterA, weekTotals, workoutSteps } from './logic'
import { Pic } from './Pic'
import { exercises, formatRest, plans, WARMUP, type Plan } from './plan'
import { requestPersist, type PersistState } from './storage'
import { Orbit } from './ui'
import { useNow } from './useNow'
import { warnings } from './warnings'
import Week from './Week'

const day = (t: number) => new Date(t).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })

type Props = { data: Data; run: (write: () => Promise<void>) => void }

export default function Home({ data, run }: Props) {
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
  const planOf = (id: Plan['id']) => { const plan = plans.find((p) => p.id === id)!; return deload ? deloadPlan(plan) : plan }
  const setsIn = (id: Plan['id']) => workoutSteps(planOf(id)).length
  const items = planOf(next).items
  const week = weekTotals(data.sets, now)
  const alerts = [
    ...(tooSoon ? ['Trening A był mniej niż 48 h temu. Plan zakłada min. 48 h przerwy przed B.'] : []),
    ...(hardRunYesterday(data.activities, data.workouts, now) ? ['Wczoraj był długi lub szybki bieg. Plan: siłownia najwcześniej jutro.'] : []),
    ...warnings(data, now),
    ...(backupDue(data, now) ? ['Od tygodnia nie było kopii danych. Zrób ją w Ustawieniach.'] : []),
  ]

  const start = (plan: Plan['id']) => {
    if (Date.now() - (previous?.end ?? 0) < 600) return // drugie tapnięcie „Zakończ trening” trafia już tutaj
    const time = Date.now()
    const warmup = (data.settings.warmupMinutes ?? WARMUP) * 60
    // trening zaczyna się rozgrzewką: to przerwa przed pierwszą serią
    run(() => createWorkout({ id: crypto.randomUUID(), plan, start: time, swaps: {}, restUntil: time + warmup * 1000, restTotal: warmup, ...(deloadEnd(data.settings.deloadStart, time) && { deload: true }) }))
  }

  return (
    <>
      <p className="muted">{day(now)}</p>
      <h1>Trening</h1>
      <section className={`go plan-${next}`} aria-label="Następny trening">
        <h2>Trening {next}</h2>
        <p>Ćwiczenia: {items.length}, serie: {setsIn(next)}</p>
        {previous && <p>Ostatnio: {plans.find((p) => p.id === previous.plan)!.name}, {day(previous.start)}</p>}
        {deload && <p>Tydzień deloadu do {dayText(deload)}: ten sam ciężar, o serię mniej.</p>}
        <Orbit exercises={items.map((i) => i.exercise)} fraction={Math.min(1, week.workouts.length / 2)}><b>{week.workouts.length} z 2</b> w tygodniu</Orbit>
        <button className="cta" aria-label={`Zacznij Trening ${next}`} onClick={() => start(next)}>Zacznij</button>
      </section>
      {alerts.length > 0 && <section className="tile" aria-label="Uwagi">{alerts.map((text) => <p className="warn" key={text}>{text}</p>)}</section>}
      <Week data={data} run={run} now={now} ahead={[planOf(next), planOf(other)]} week={week} />
      <div className="two">
        <button className={`start plan-${other}`} onClick={() => start(other)}>Zacznij Trening {other}<Pic exercise={planOf(other).items[0].exercise} /></button>
        <button className="start plan-awaryjny" onClick={() => start('awaryjny')}>W tym tygodniu tylko jeden trening<Pic exercise="uginanie-skos" /></button>
      </div>
      <details className="tile plan">
        <summary>Zobacz plan</summary>
        {plans.map((p) => (
          <section key={p.id} aria-labelledby={`plan-${p.id}`}>
            <h2 id={`plan-${p.id}`}>{p.name}</h2>
            <ul className="rows">
              {p.items.map((i) => {
                const e = exercises[i.exercise]
                return (
                  <li key={i.code}>
                    <Pic exercise={i.exercise} />
                    <span>
                      {i.code} {e.name}
                      <small>{i.superset && `superseria z ${i.superset} · `}{i.rir.length} × {i.reps.join('–')} · RIR {i.rir.join('/')} · przerwa {formatRest(i.rest)} · skok {e.step}</small>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </details>
      <p className="muted fine">Przechowywanie danych: <strong>{persist ?? 'sprawdzam…'}</strong></p>
    </>
  )
}
