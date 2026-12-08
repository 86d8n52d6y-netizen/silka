import { useEffect, useState, type ReactNode } from 'react'
import type { ScreenName } from './App'
import { backupDue } from './backup'
import { createWorkout, type Data } from './db'
import { tooSoonAfterA } from './logic'
import { exercises, formatRest, plans, type Plan } from './plan'
import { requestPersist, type PersistState } from './storage'
import { warnings } from './warnings'

const day = (t: number) => new Date(t).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })

export default function Home({ data, run, themeSwitch, go }: { data: Data; run: (write: () => Promise<void>) => void; themeSwitch: ReactNode; go: (name: ScreenName) => void }) {
  const [persist, setPersist] = useState<PersistState | null>(null)
  const [now] = useState(() => Date.now())
  useEffect(() => { requestPersist().then(setPersist, () => setPersist('nieobsługiwane')) }, [])

  const last = data.workouts.filter((w) => w.plan !== 'awaryjny').at(-1)
  const next = last?.plan === 'A' ? 'B' : 'A'
  const other = next === 'A' ? 'B' : 'A'
  const lastA = data.workouts.filter((w) => w.plan === 'A').at(-1)
  const tooSoon = !!lastA && tooSoonAfterA(lastA.start, now)
  const start = (plan: Plan['id']) => run(() => createWorkout({ id: crypto.randomUUID(), plan, start: Date.now(), swaps: {} }))
  const previous = data.workouts.at(-1)

  return (
    <>
      <main>
        <header className="bar glass">
          <div className="barrow">{themeSwitch}</div>
        </header>
        <h1>Siłka</h1>
        <section className="tile" aria-label="Następny trening">
          <p>Dziś pora na</p>
          <p className="big">Trening {next}</p>
          {previous && <p className="muted">Ostatnio: {plans.find((p) => p.id === previous.plan)!.name}, {day(previous.start)}</p>}
          {tooSoon && <p className="warn">Trening A był mniej niż 48 h temu. Plan zakłada min. 48 h przerwy przed B.</p>}
          {warnings(data, now).map((text) => <p className="warn" key={text}>{text}</p>)}
          {backupDue(data, now) && <p className="warn">Od tygodnia nie było kopii danych. Zrób ją w „Kopia i skoki”.</p>}
        </section>
        <nav className="menu" aria-label="Pozostałe ekrany">
          <button onClick={() => go('historia')}>Historia i wykresy</button>
          <button onClick={() => go('waga')}>Waga</button>
          <button onClick={() => go('faza')}>Redukcja i masa</button>
          <button onClick={() => go('kopia')}>Kopia i skoki</button>
          <button className="wide" onClick={() => go('plan')}>Edytuj plan</button>
        </nav>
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
      </main>
      <div className="dock glass">
        <button className="main" onClick={() => start(next)}>Zacznij Trening {next}</button>
      </div>
    </>
  )
}
