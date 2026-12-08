import { useEffect, useState } from 'react'
import { exercises, formatRest, plans } from './plan'
import { requestPersist, type PersistState } from './storage'

export default function App() {
  const [persist, setPersist] = useState<PersistState | null>(null)
  useEffect(() => { requestPersist().then(setPersist, () => setPersist('nieobsługiwane')) }, [])

  return (
    <main>
      <h1>Siłka – plan</h1>
      <p>Przechowywanie danych: <strong>{persist ?? 'sprawdzam…'}</strong></p>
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
                  {e.alternatives && <><br />Zamienniki: {e.alternatives.filter((a) => a !== e.id).map((a) => exercises[a].name).join(', ')}</>}
                  {e.tip && <details><summary>Wskazówka</summary>{e.tip}</details>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </main>
  )
}
