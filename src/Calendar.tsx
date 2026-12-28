import { useEffect, useRef, useState } from 'react'
import { addActivity, deleteActivity, type Data, type Workout } from './db'
import { dayText, isoDate, kgText, parseKg, tons } from './format'
import { monthDates, monthSummary, sessionSummary, weekRules, type Activity } from './logic'
import { Icon } from './Pic'
import { plans } from './plan'
import { ConfirmButton, type Tone } from './ui'

const WEEKDAYS = ['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd']
const time = (date: string) => new Date(`${date}T12:00`).getTime()
const nameOf = (w: Workout) => plans.find((p) => p.id === w.plan)!.name
const text = (a: Activity) => (a.kind === 'boks' ? 'Boks' : `Bieg ${a.hard ? 'długi lub szybki' : 'spokojny'}, ${kgText(a.km!)}\u00a0km`)
const letter = (w: Workout) => (w.plan === 'awaryjny' ? '1×' : w.plan)

type Run = (write: () => Promise<void>) => void

/** Miesiąc z siłownią, biegiem i boksem; tapnięty dzień otwiera się pod spodem. */
export default function Calendar({ data, run, now }: { data: Data; run: Run; now: number }) {
  const [shift, setShift] = useState(0) // o ile miesięcy od bieżącego
  const [picked, setPicked] = useState<string>()
  const today = isoDate(now)
  const { dates, empty } = monthDates(now, shift)
  const workouts = Map.groupBy(data.workouts, (w) => isoDate(w.start))
  const activities = Map.groupBy(data.activities, (a) => a.date)
  const turn = (by: number) => { setShift(shift + by); setPicked(undefined) }

  return (
    <section className="tile" aria-label="Kalendarz">
      <header className="turn">
        <button className="round" aria-label="Poprzedni miesiąc" onClick={() => turn(-1)}><Icon name="wstecz" /></button>
        <h2 aria-live="polite">{new Date(time(dates[0])).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' })}</h2>
        <button className="round" aria-label="Następny miesiąc" onClick={() => turn(1)}><Icon name="dalej" /></button>
      </header>
      <div className="month" role="group" aria-label="Dni miesiąca">
        {WEEKDAYS.map((name) => <span key={name} aria-hidden="true">{name}</span>)}
        {dates.map((date, i) => {
          const mine = workouts.get(date) ?? [], others = activities.get(date) ?? []
          const color = mine.length ? `plan-${mine[0].plan}` : others[0]?.kind
          return (
            <button key={date} className={color && date <= today ? `done ${color}` : undefined} style={i === 0 ? { gridColumnStart: empty + 1 } : undefined} aria-current={date === today ? 'date' : undefined} aria-expanded={date === picked} onClick={() => setPicked(date === picked ? undefined : date)}>
              {i + 1}<span className="heard">{[dayText(time(date)).replace(/^\d+/, ''), ...mine.map(nameOf), ...others.map(text)].join(', ')}</span>
              <span className="marks" aria-hidden="true">
                {mine.map((w) => <i key={w.id} className={`letter plan-${w.plan}`}>{letter(w)}</i>)}
                {others.map((a) => <i key={a.id} className={`letter ${a.kind} ${date > today ? 'later' : ''}`}><Icon name={a.kind} /></i>)}
              </span>
            </button>
          )
        })}
      </div>
      {weekRules(data.activities, data.workouts, now).map((rule) => <p className="warn" key={rule}>{rule}</p>)}
      {picked
        ? <Day key={picked} date={picked} data={data} workouts={workouts.get(picked) ?? []} activities={activities.get(picked) ?? []} run={run} onClose={() => setPicked(undefined)} />
        : <div className="choices"><button onClick={() => { setShift(0); setPicked(today) }}>Dodaj bieg lub boks</button></div>}
      <Month data={data} now={now} shift={shift} />
    </section>
  )
}

const signed = (kg?: number) => (kg === undefined ? '–' : `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${kgText(Math.abs(Math.round(kg * 10) / 10))}`)
const FIGURES: [name: string, tone: Tone, unit: string, value: (m: ReturnType<typeof monthSummary>) => string | number][] = [
  ['Treningi', 'lime', '', (m) => m.workouts], ['Objętość', 'cyan', 't', (m) => tons(m.volume)], ['Rekordy', 'yellow', '', (m) => m.records],
  ['Bieg', 'bieg', 'km', (m) => kgText(m.km)], ['Boks', 'boks', '', (m) => m.boks], ['Waga', 'blue', 'kg', (m) => signed(m.weight)],
]

/** Miesiąc w liczbach obok poprzedniego; to, co dopiero zaplanowane, się nie liczy. Liczy się dopiero po rozwinięciu. */
function Month({ data, now, shift }: { data: Data; now: number; shift: number }) {
  const [open, setOpen] = useState(false)
  const month = (by: number) => monthSummary(data, monthDates(now, shift + by).dates.filter((d) => d <= isoDate(now)))
  const [current, previous] = open ? [month(0), month(-1)] : []
  const before = new Date(time(monthDates(now, shift - 1).dates[0])).toLocaleDateString('pl-PL', { month: 'long' })
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Podsumowanie miesiąca</summary>
      {current && previous && (
        <dl className="sums">
          {FIGURES.map(([name, tone, unit, value]) => (
            <div key={name} className={tone}><dt>{name}</dt><dd className="big">{value(current)}{unit && <> <small>{unit}</small></>}</dd><dd>{before}: {value(previous)}</dd></div>
          ))}
        </dl>
      )}
    </details>
  )
}

type DayProps = { date: string; data: Data; workouts: Workout[]; activities: Activity[]; run: Run; onClose: () => void }
function Day({ date, data, workouts, activities, run, onClose }: DayProps) {
  const [running, setRunning] = useState(false)
  const section = useRef<HTMLElement>(null)
  useEffect(() => { section.current?.scrollIntoView({ block: 'nearest' }) }, [running]) // kalendarz jest wysoki, a dzień otwiera się pod nim

  const add = (activity: Omit<Activity, 'date'>) => {
    onClose() // znika od razu, więc drugie szybkie tapnięcie nic nie doda
    run(() => addActivity({ date, ...activity }))
  }
  return (
    <section className="day" ref={section} aria-label="Bieg i boks">
      <h2>{new Date(time(date)).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      {workouts.length + activities.length > 0 && (
        <ul className="rows">
          {workouts.map((w) => {
            const { sets, volume } = sessionSummary(data.sets, w.id)
            return <li key={w.id}><i className={`letter plan-${w.plan}`} aria-hidden="true">{letter(w)}</i><span>{nameOf(w)}<small>serie: {sets} · {volume} kg</small></span></li>
          })}
          {activities.map((a) => (
            <li key={a.id}>
              <i className={`letter ${a.kind}`}><Icon name={a.kind} /></i><span>{text(a)}</span>
              <ConfirmButton confirm="Na pewno?" onConfirm={() => run(() => deleteActivity(a.id!))}>Usuń</ConfirmButton>
            </li>
          ))}
        </ul>
      )}
      {running ? <RunForm onSave={add} /> : (
        <div className="pair">
          <button className="bieg" onClick={() => setRunning(true)}><Icon name="bieg" />Dodaj bieg</button>
          <button className="boks" onClick={() => add({ kind: 'boks' })}><Icon name="boks" />Dodaj boks</button>
        </div>
      )}
      <button className="text" onClick={onClose}>Zamknij</button>
    </section>
  )
}

/** Nowy bieg, w kalendarzu i w panelu „+”. */
export function RunForm({ onSave }: { onSave: (run: Omit<Activity, 'date'>) => void }) {
  const [hard, setHard] = useState(false)
  const [km, setKm] = useState('')
  const [problem, setProblem] = useState('')
  const save = () => {
    const value = parseKg(km)
    if (!(value > 0 && value < 200)) return setProblem('Wpisz liczbę kilometrów.')
    onSave({ kind: 'bieg', km: value, ...(hard && { hard: true }) })
  }
  return (
    <form className="run" aria-label="Nowy bieg" onSubmit={(e) => { e.preventDefault(); save() }}>
      <div className="segments" role="group" aria-label="Rodzaj biegu">
        <button type="button" aria-pressed={!hard} onClick={() => setHard(false)}>Spokojny</button>
        <button type="button" aria-pressed={hard} onClick={() => setHard(true)}>Długi lub szybki</button>
      </div>
      <label className="swap">Kilometry<input inputMode="decimal" autoComplete="off" value={km} onChange={(e) => setKm(e.target.value)} /></label>
      {problem && <p className="warn" role="alert">{problem}</p>}
      <div className="choices"><button>Zapisz bieg</button></div>
    </form>
  )
}
