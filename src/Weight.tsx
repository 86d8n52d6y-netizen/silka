import { useState, type ReactNode } from 'react'
import Chart from './Chart'
import { deleteWeighing, saveWeighing, type Data } from './db'
import { dayText, isoDate, kgText, parseKg } from './format'
import Guard from './Guard'
import { weeklyAverages, weekOf, weightRate, type Weighing } from './logic'
import { ConfirmButton, Screen } from './ui'
import { useNow } from './useNow'

type Props = { data: Data; run: (write: () => Promise<void>) => void }

const DAY = 86_400_000
const weekStart = (week: number) => (week * 7 - 3) * DAY // odwrotność weekOf: poniedziałek tygodnia
const one = (kg: number) => kgText(Math.round(kg * 10) / 10)

/** Nowe ważenie. Bez `pickDay` zawsze na dziś (panel „+”). */
export function WeightForm({ data, now, pickDay, onSave, children }: { data: Data; now: number; pickDay?: boolean; onSave: (weighing: Weighing) => void; children?: ReactNode }) {
  const today = isoDate(now)
  const [picked, setPicked] = useState<string>()
  const date = picked ?? today // bez wyboru zawsze dziś, także gdy aplikacja jest otwarta od wczoraj
  const replaced = data.weighings.find((w) => w.date === date)
  const [kg, setKg] = useState('')
  const [problem, setProblem] = useState('')

  const save = () => {
    const value = parseKg(kg)
    if (!(value > 0 && value < 400)) return setProblem('Wpisz wagę w kg.')
    setProblem('')
    onSave({ date, kg: value })
    setKg('')
    setPicked(undefined)
  }

  return (
    <form className="tile" aria-label="Nowe ważenie" onSubmit={(e) => { e.preventDefault(); save() }}>
      <label className="swap">Waga w kg<input inputMode="decimal" autoComplete="off" value={kg} onChange={(e) => setKg(e.target.value)} /></label>
      {pickDay && <label className="swap">Dzień<input type="date" max={today} value={date} onChange={(e) => setPicked(e.target.value || undefined)} /></label>}
      {replaced && <p className="muted">Zapis zastąpi wpis z tego dnia: {kgText(replaced.kg)} kg.</p>}
      {problem && <p className="warn" role="alert">{problem}</p>}
      <div className="choices"><button>Zapisz wagę</button></div>
      {children}
    </form>
  )
}

export default function Weight({ data, run }: Props) {
  const now = useNow()
  const averages = [...weeklyAverages(data.weighings)].sort(([a], [b]) => a - b)
  const rate = weightRate(data.weighings)
  const thisWeek = data.weighings.filter((w) => weekOf(Date.parse(w.date) / DAY) === weekOf(Date.parse(isoDate(now)) / DAY)).length

  return (
    <Screen title="Waga">
      <WeightForm data={data} now={now} pickDay onSave={(w) => run(() => saveWeighing(w))}>
        <p className="muted">Rano, 3–4 razy w tygodniu. W tym tygodniu: {thisWeek}.</p>
      </WeightForm>
      <section className="tile tint blue" aria-label="Średnie tygodniowe">
        {averages.length === 0 ? (
          <p className="muted">Średnia tygodniowa pojawi się po 3 ważeniach w jednym tygodniu.</p>
        ) : (
          <>
            <Chart
              points={averages.map(([week, avg]) => ({ time: weekStart(week), value: avg, label: `${one(avg)} kg, tydzień od ${dayText(weekStart(week))}` }))}
              caption="Średnia tygodniowa (kg)"
              tick={1}
            />
            {rate !== undefined && <p>Tempo: {rate === 0 ? <b>bez zmian</b> : <><b>{rate > 0 ? '−' : '+'}{kgText(Math.abs(rate))} kg</b> na tydzień</>}. Cel z planu: 0,4–0,55 kg w dół.</p>}
          </>
        )}
      </section>
      <Guard data={data} run={run} />
      {data.weighings.length > 0 && <h2 className="part">Ważenia</h2>}
      <ul className="tile">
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
