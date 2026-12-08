import { useCallback, useEffect, useRef, useState } from 'react'
import { load, type Data } from './db'
import Guard from './Guard'
import History from './History'
import Home from './Home'
import { applyCustom, applyPlans, applySteps } from './plan'
import PlanEditor from './PlanEditor'
import Settings from './Settings'
import Weight from './Weight'
import Workout from './Workout'

export type Theme = 'granat' | 'zolty'
export type ScreenName = 'start' | 'historia' | 'waga' | 'faza' | 'kopia' | 'plan'
const screens = { historia: History, waga: Weight, faza: Guard, kopia: Settings, plan: PlanEditor }

export function ThemeSwitch({ theme, onPick }: { theme: Theme; onPick: (t: Theme) => void }) {
  return (
    <div className="themes" role="group" aria-label="Kolory">
      {(['granat', 'zolty'] as const).map((t) => (
        <button key={t} aria-pressed={theme === t} onClick={() => onPick(t)}>{t === 'granat' ? 'Granat' : 'Żółty'}</button>
      ))}
    </div>
  )
}

export default function App() {
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')
  const [screen, setScreen] = useState<ScreenName>('start')
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('silka-motyw') === 'zolty' ? 'zolty' : 'granat'))
  const saving = useRef(Promise.resolve())

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('silka-motyw', theme)
  }, [theme])

  useEffect(() => {
    load().then(setData, () => setError('Nie udało się odczytać danych. Zamknij aplikację i otwórz ponownie.'))
  }, [])

  // Zapisy idą po kolei; ekran zmienia się dopiero, gdy dane są już w telefonie.
  // shortcut: po każdym zapisie czyta całą bazę, zmienić, gdy lata treningów spowolnią ekran.
  const run = useCallback((write: () => Promise<void>) => {
    saving.current = saving.current.then(async () => {
      try {
        await write()
        setData(await load())
        setError('')
      } catch {
        setError('Nie udało się zapisać. Spróbuj jeszcze raz.')
      }
    })
  }, [])

  if (data) {
    applyCustom(data.settings.custom) // najpierw: plan i historia mogą się do nich odwoływać
    applySteps(data.settings.steps)
    applyPlans(data.settings.plans)
  }
  const active = data?.workouts.find((w) => !w.end)
  const go = (name: ScreenName) => { scrollTo(0, 0); setScreen(name) }
  const Other = screen === 'start' ? undefined : screens[screen]
  const themeSwitch = <ThemeSwitch theme={theme} onPick={setTheme} />

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (active
        ? <Workout key={active.id} workout={active} data={data} run={run} themeSwitch={themeSwitch} />
        : Other
          ? <Other data={data} run={run} themeSwitch={themeSwitch} onBack={() => go('start')} />
          : <Home data={data} run={run} themeSwitch={themeSwitch} go={go} />)}
    </>
  )
}
