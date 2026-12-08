import { useState, type ReactNode } from 'react'
import Chart from './Chart'
import { deleteWeighing, saveWeighing, type Data } from './db'
import { dayText, isoDate, kgText, parseKg } from './format'
import { weeklyAverages, weekOf, weightRate } from './logic'
import { ConfirmButton, Screen } from './ui'

type Props = { data: Data; run: (write: () => Promise<void>) => void; themeSwitch: ReactNode; onBack: () => void }

const DAY = 86_400_000
const weekStart = (week: number) => (week * 7 - 3) * DAY // odwrotność weekOf: poniedziałek tygodnia
const one = (kg: number) => kgText(Math.round(kg * 10) / 10)

export default function Weight({ data, run, themeSwitch, onBack }: Props) {
  const [now] = useState(() => Date.now())
  const today = isoDate(now)
  const [date, setDate] = useState(today)
  const [kg, setKg] = useState('')
  const [problem, setProblem] = useState('')
  const averages = [...weeklyAverages(data.weighings)].sort(([a], [b]) => a - b)
  const rate = weightRate(data.weighings)
  const thisWeek = data.weighings.filter((w) => weekOf(Date.parse(w.date) / DAY) === weekOf(Date.parse(today) / DAY)).length

  const save = () => {
    const value = parseKg(kg)
    if (!(value > 0 && value < 400) || !date) return setProblem('Wpisz wagę w kg.')
    setProblem('')
    run(() => saveWeighing({ date, kg: value }))
    setKg('')
  }

  return (
    <Screen title="Waga" themeSwitch={themeSwitch} onBack={onBack}>
      <form className="tile" aria-label="Nowe ważenie" onSubmit={(e) => { e.preventDefault(); save() }}>
        <label className="swap">Waga w kg<input inputMode="decimal" autoComplete="off" value={kg} onChange={(e) => setKg(e.target.value)} /></label>
        <label className="swap">Dzień<input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {problem && <p className="warn" role="alert">{problem}</p>}
        <div className="choices"><button>Zapisz wagę</button></div>
        <p className="muted">Rano, 3–4 razy w tygodniu. W tym tygodniu: {thisWeek}.</p>
      </form>
      <section className="tile" aria-label="Średnie tygodniowe">
        {averages.length === 0 ? (
          <p className="muted">Średnia tygodniowa pojawi się po 3 ważeniach w jednym tygodniu.</p>
        ) : (
          <>
            <Chart
              points={averages.map(([week, avg]) => ({ time: weekStart(week), value: avg, label: `${one(avg)} kg, tydzień od ${dayText(weekStart(week))}` }))}
              caption="Średnia tygodniowa (kg)"
              tick={1}
            />
            {rate !== undefined && <p>Tempo: <b>{rate > 0 ? '−' : '+'}{kgText(Math.abs(rate))} kg</b> na tydzień. Cel z planu: 0,4–0,55 kg w dół.</p>}
          </>
        )}
      </section>
      <ul className="results">
        {[...data.weighings].sort((a, b) => b.date.localeCompare(a.date)).map((w) => (
          <li className="weighing" key={w.date}>
            <span>{dayText(Date.parse(w.date))}</span>
            <b>{kgText(w.kg)} kg</b>
            <ConfirmButton confirm="Na pewno?" onConfirm={() => run(() => deleteWeighing(w.date))}>Usuń</ConfirmButton>
          </li>
        ))}
      </ul>
    </Screen>
  )
}
