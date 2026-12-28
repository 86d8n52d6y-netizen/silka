import Calendar from './Calendar'
import Chart from './Chart'
import type { Data } from './db'
import { dayText, kgText, tons } from './format'
import { KM_MAX, planVolume, sessionSummary, weekDates, weeklyVolume, workoutSteps, type weekTotals } from './logic'
import Muscles from './Muscles'
import type { Plan } from './plan'
import { Digits } from './ui'

type Props = { data: Data; run: (write: () => Promise<void>) => void; now: number; ahead: Plan[]; week: ReturnType<typeof weekTotals> }

/** Liczby tygodnia, mięśnie, kalendarz i ostatnie treningi. ahead: oba treningi tygodnia (z deloadem, jeśli trwa). */
export default function Week({ data, run, now, ahead, week }: Props) {
  const dates = weekDates(now)
  const active = data.activities.filter((a) => dates.includes(a.date))
  const km = Math.round(active.reduce((sum, a) => sum + (a.km ?? 0), 0) * 10) / 10
  const recent = data.workouts.slice(-8).map((w) => ({ time: w.start, volume: sessionSummary(data.sets, w.id).volume })).filter((w) => w.volume > 0)

  return (
    <>
      <section className="two" aria-label="Ten tydzień">
        <div className="tile tint lime"><h2>Serie</h2><p className="big"><Digits>{week.sets}</Digits> <small>z {ahead.flatMap(workoutSteps).length}</small></p></div>
        <div className="tile tint cyan"><h2>Objętość</h2><p className="big"><Digits>{tons(week.volume)}</Digits> <small>t</small></p>{week.previousVolume > 0 && <p className="fine">W zeszłym tygodniu {tons(week.previousVolume)} t.</p>}</div>
        {active.length > 0 && (
          <>
            <div className="tile tint bieg"><h2>Bieg</h2><p className="big"><Digits>{kgText(km)}</Digits> <small>z maks. {KM_MAX} km</small></p></div>
            <div className="tile tint boks"><h2>Boks</h2><p className="big"><Digits>{active.filter((a) => a.kind === 'boks').length}</Digits></p></div>
          </>
        )}
      </section>
      <Muscles volume={weeklyVolume(data.sets, now)} goal={planVolume(ahead)} />
      <Calendar data={data} run={run} now={now} />
      {recent.length > 0 && (
        <section className="tile tint cyan" aria-label="Objętość treningów">
          <h2>Objętość treningów</h2>
          <Chart points={recent.map((w) => ({ time: w.time, value: w.volume / 1000, label: `${tons(w.volume)} t, ${dayText(w.time)}` }))} caption="Ciężar × powtórzenia w treningu (t)" tick={1} />
        </section>
      )}
    </>
  )
}
