import Calendar from './Calendar'
import type { Data } from './db'
import { kgText } from './format'
import { deloadPlan, KM_MAX, planVolume, platesOf, weekDates, weeklyVolume, weekTotals, workoutSteps } from './logic'
import { MUSCLES, plans, type Plan } from './plan'
import { Barbell, Figures, type Side } from './ui'

const tons = (kg: number) => kgText(Math.round(kg / 100) / 10)

/** ahead: treningi, które są przed nami, od najbliższego (z deloadem, jeśli trwa). */
export default function Week({ data, run, now, ahead }: { data: Data; run: (write: () => Promise<void>) => void; now: number; ahead: Plan[] }) {
  const dates = weekDates(now)
  const week = weekTotals(data.sets, now)
  // sztanga: ostatnie dwa treningi tygodnia, a za brakujące te, które są przed nami
  const loaded = week.workouts.slice(-2).map((id): Side => {
    const w = data.workouts.find((x) => x.id === id)!
    const plan = plans.find((p) => p.id === w.plan)!
    return { plan: w.plan, plates: platesOf(w.deload ? deloadPlan(plan) : plan, data.sets, id) }
  })
  const [left, right] = [...loaded, ...ahead.map((plan): Side => ({ plan: plan.id, plates: platesOf(plan, []) }))]
  const active = data.activities.filter((a) => dates.includes(a.date))
  const km = Math.round(active.reduce((sum, a) => sum + (a.km ?? 0), 0) * 10) / 10
  const volume = weeklyVolume(data.sets, now)
  const goal = planVolume(ahead)

  return (
    <>
      <section className="tile" aria-label="Ten tydzień">
        <h2>Ten tydzień</h2>
        <Barbell left={left} right={right} />
        <Figures items={[['treningi', week.workouts.length, 'z 2'], ['serie', week.sets, `z ${ahead.flatMap(workoutSteps).length}`], ['objętość', tons(week.volume), 't']]} />
        {week.previousVolume > 0 && <p className="muted fine">W zeszłym tygodniu {tons(week.previousVolume)} t.</p>}
        {active.length > 0 && <Figures items={[['bieg', kgText(km), `z maks. ${KM_MAX} km`], ['boks', active.filter((a) => a.kind === 'boks').length]]} />}
      </section>
      <Calendar data={data} run={run} now={now} />
      <details className="tile">
        <summary>Serie na mięśnie w tym tygodniu</summary>
        <ul className="bars">
          {MUSCLES.filter((m) => goal[m] || volume[m]).map((m) => (
            <li key={m}>
              <span>{m}</span> <span><b>{kgText(volume[m] ?? 0)}</b> z {kgText(goal[m] ?? 0)}</span>
              <i aria-hidden="true"><i style={{ width: `${Math.min(100, (100 * (volume[m] ?? 0)) / (goal[m] || 1))}%` }} /></i>
            </li>
          ))}
        </ul>
        <p className="muted fine">Cel to Twój plan A + B. Praca pomocnicza liczy się jako pół serii.</p>
      </details>
    </>
  )
}
