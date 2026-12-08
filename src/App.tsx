import { useCallback, useEffect, useRef, useState } from 'react'
import { load, type Data } from './db'
import History from './History'
import Home from './Home'
import Workout from './Workout'

export type Theme = 'granat' | 'zolty'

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
  const [screen, setScreen] = useState<'start' | 'historia'>('start')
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

  const active = data?.workouts.find((w) => !w.end)
  const themeSwitch = <ThemeSwitch theme={theme} onPick={setTheme} />

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (active
        ? <Workout key={active.id} workout={active} data={data} run={run} themeSwitch={themeSwitch} />
        : screen === 'historia'
          ? <History data={data} run={run} themeSwitch={themeSwitch} onBack={() => setScreen('start')} />
          : <Home data={data} run={run} themeSwitch={themeSwitch} onHistory={() => { scrollTo(0, 0); setScreen('historia') }} />)}
    </>
  )
}
