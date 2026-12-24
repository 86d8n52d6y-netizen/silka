import { useState } from 'react'
import { addActivity, deleteActivity, type Data } from './db'
import { dayText, isoDate, kgText, parseKg } from './format'
import { deloadPlan, KM_MAX, planVolume, platesOf, weekDates, weeklyVolume, weekRules, weekTotals, workoutSteps, type Activity } from './logic'
import { Icon } from './Pic'
import { MUSCLES, plans, type Plan } from './plan'
import { Barbell, ConfirmButton, Figures, type Side } from './ui'

const tons = (kg: number) => kgText(Math.round(kg / 100) / 10)
const SHORT = ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd']
const text = (a: Activity) => (a.kind === 'boks' ? 'Boks' : `Bieg ${a.hard ? 'długi lub szybki' : 'spokojny'}, ${kgText(a.km!)}\u00a0km`)

type Run = (write: () => Promise<void>) => void
/** ahead: treningi, które są przed nami, od najbliższego (z deloadem, jeśli trwa). */
export default function Week({ data, run, now, ahead }: { data: Data; run: Run; now: number; ahead: Plan[] }) {
  const [picked, setPicked] = useState<string>() // dzień, do którego coś dopisujemy
  const today = isoDate(now)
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
        <div className="days" role="group" aria-label="Dni tygodnia">
          {dates.map((date, i) => {
            const workouts = data.workouts.filter((w) => isoDate(w.start) === date)
            const others = active.filter((a) => a.date === date)
            const names = [...workouts.map((w) => plans.find((p) => p.id === w.plan)!.name), ...others.map(text)]
            return (
              <button key={date} aria-current={date === today ? 'date' : undefined} aria-expanded={date === picked} onClick={() => setPicked(date === picked ? undefined : date)}>
                {SHORT[i]} <span className="heard">{[dayText(Date.parse(date)), ...names].join(', ')}</span>
                {workouts.map((w) => <i key={w.id} aria-hidden="true" className={`letter plan-${w.plan}`}>{w.plan === 'awaryjny' ? '1×' : w.plan}</i>)}
                {others.map((a) => <i key={a.id} aria-hidden="true" className={`letter ${a.kind} ${date > today ? 'later' : ''}`}><Icon name={a.kind} /></i>)}
              </button>
            )
          })}
        </div>
        {active.length > 0 && <Figures items={[['bieg', kgText(km), `z maks. ${KM_MAX} km`], ['boks', active.filter((a) => a.kind === 'boks').length]]} />}
        {weekRules(data.activities, data.workouts, now).map((rule) => <p className="warn" key={rule}>{rule}</p>)}
        {picked
          ? <Day key={picked} date={picked} activities={data.activities.filter((a) => a.date === picked)} run={run} onPick={setPicked} />
          : <div className="choices"><button onClick={() => setPicked(today)}>Dodaj bieg lub boks</button></div>}
      </section>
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

function Day({ date, activities, run, onPick }: { date: string; activities: Activity[]; run: Run; onPick: (date?: string) => void }) {
  const [running, setRunning] = useState(false)
  const [hard, setHard] = useState(false)
  const [km, setKm] = useState('')
  const [problem, setProblem] = useState('')
  const add = (activity: Omit<Activity, 'date'>) => {
    onPick() // znika od razu, więc drugie szybkie tapnięcie nic nie doda
    run(() => addActivity({ date, ...activity }))
  }
  const save = () => {
    const value = parseKg(km)
    if (!(value > 0 && value < 200)) return setProblem('Wpisz liczbę kilometrów.')
    add({ kind: 'bieg', km: value, ...(hard && { hard: true }) })
  }
  return (
    <form className="day" aria-label="Bieg i boks" onSubmit={(e) => { e.preventDefault(); if (running) save() }}>
      <label className="swap">Dzień<input type="date" value={date} onChange={(e) => e.target.value && onPick(e.target.value)} /></label>
      {activities.length > 0 && (
        <ul className="rows">
          {activities.map((a) => (
            <li key={a.id}>
              <i className={`letter ${a.kind}`}><Icon name={a.kind} /></i><span>{text(a)}</span>
              <ConfirmButton confirm="Na pewno?" onConfirm={() => run(() => deleteActivity(a.id!))}>Usuń</ConfirmButton>
            </li>
          ))}
        </ul>
      )}
      {running ? (
        <>
          <div className="segments" role="group" aria-label="Rodzaj biegu">
            <button type="button" aria-pressed={!hard} onClick={() => setHard(false)}>Spokojny</button>
            <button type="button" aria-pressed={hard} onClick={() => setHard(true)}>Długi lub szybki</button>
          </div>
          <label className="swap">Kilometry<input inputMode="decimal" autoComplete="off" value={km} onChange={(e) => setKm(e.target.value)} /></label>
          {problem && <p className="warn" role="alert">{problem}</p>}
          <div className="choices"><button>Zapisz bieg</button></div>
        </>
      ) : (
        <div className="pair">
          <button type="button" className="bieg" onClick={() => setRunning(true)}><Icon name="bieg" />Bieg</button>
          <button type="button" className="boks" onClick={() => add({ kind: 'boks' })}><Icon name="boks" />Boks</button>
        </div>
      )}
      <button type="button" className="text" onClick={() => onPick()}>Zamknij</button>
    </form>
  )
}
