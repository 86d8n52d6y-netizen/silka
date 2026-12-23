import { useCallback, useEffect, useRef, useState } from 'react'
import { load, type Data } from './db'
import Guard from './Guard'
import History from './History'
import Home from './Home'
import { applyCustom, applyNames, applyPlans, applySteps } from './plan'
import PlanEditor from './PlanEditor'
import Settings from './Settings'
import Weight from './Weight'
import Workout from './Workout'

export type Theme = 'granat' | 'zolty'
const TABS = ['Trening', 'Historia', 'Waga', 'Redukcja', 'Plan', 'Ustawienia']
const SCREENS = [undefined, History, Weight, Guard, PlanEditor]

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
  const [tab, setTab] = useState(0)
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('silka-motyw') === 'zolty' ? 'zolty' : 'granat'))
  const saving = useRef<Promise<unknown>>(Promise.resolve())
  const pager = useRef<HTMLElement>(null)
  const current = useRef(0) // zakładka, na której mamy być
  const swiping = useRef(false) // czy ostatni dotyk przesuwał palcem

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('silka-motyw', theme)
  }, [theme])

  useEffect(() => {
    load().then(setData, () => setError('Nie udało się odczytać danych. Zamknij aplikację i otwórz ponownie.'))
  }, [])

  // przy dużym tekście pasek zakładek się przewija: wybrana ma być widoczna także po przesunięciu palcem
  // przesuwamy tylko sam pasek: scrollIntoView potrafi ruszyć też przesuwane ekrany
  useEffect(() => {
    const button = document.getElementById(`tab-${tab}`)
    const strip = button?.parentElement
    if (!button || !strip) return
    const right = button.offsetLeft + button.offsetWidth
    if (button.offsetLeft < strip.scrollLeft) strip.scrollLeft = button.offsetLeft
    else if (right > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = right - strip.clientWidth
  }, [tab])

  // po obrocie telefonu przesuwany pasek musi zostać na wybranej zakładce
  useEffect(() => {
    const align = () => pager.current?.scrollTo({ left: tab * pager.current.clientWidth })
    addEventListener('resize', align)
    return () => removeEventListener('resize', align)
  }, [tab])

  // Zapisy idą po kolei; ekran zmienia się dopiero, gdy dane są już w telefonie. Wynik mówi, czy zapis się udał.
  // shortcut: po każdym zapisie czyta całą bazę, zmienić, gdy lata treningów spowolnią ekran.
  const run = useCallback((write: () => Promise<void>) => {
    const saved = saving.current.then(async () => {
      try {
        await write()
        setData(await load())
        setError('')
        return true
      } catch {
        setError('Nie udało się zapisać. Spróbuj jeszcze raz.')
        return false
      }
    })
    saving.current = saved
    return saved
  }, [])

  if (data) {
    applyCustom(data.settings.custom) // najpierw: plan i historia mogą się do nich odwoływać
    applyNames(data.settings.names)
    applySteps(data.settings.steps)
    applyPlans(data.settings.plans)
  }
  const active = data?.workouts.find((w) => !w.end)
  const show = (index: number) => {
    current.current = index
    pager.current?.scrollTo({ left: index * pager.current.clientWidth })
    setTab(index)
  }

  const content = (index: number) => {
    if (!data) return null
    if (index === 0) {
      return active
        ? <Workout key={active.id} workout={active} data={data} run={run} visible={tab === 0} />
        : <Home data={data} run={run} visible={tab === 0} />
    }
    if (index === 5) return <Settings data={data} run={run} themeSwitch={<ThemeSwitch theme={theme} onPick={setTheme} />} />
    // zmiana planu w środku treningu pomieszałaby serie
    if (index === 4 && active) return <><h1>Edytuj plan</h1><p>Plan zmienisz po zakończeniu treningu.</p></>
    const Other = SCREENS[index]!
    return <Other data={data} run={run} />
  }

  return (
    <>
      <nav
        className="tabs glass"
        role="tablist"
        aria-label="Zakładki"
        onKeyDown={(e) => {
          const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
          const next = tab + by
          if (!by || next < 0 || next >= TABS.length) return
          show(next)
          document.getElementById(`tab-${next}`)?.focus()
        }}
      >
        {TABS.map((name, i) => (
          <button key={name} id={`tab-${i}`} role="tab" aria-selected={tab === i} aria-controls={`panel-${i}`} tabIndex={tab === i ? 0 : -1} onClick={() => show(i)}>{name}</button>
        ))}
      </nav>
      {error && <p className="error" role="alert">{error}</p>}
      <main
        className="pager"
        ref={pager}
        onTouchStart={() => (swiping.current = false)}
        onTouchMove={() => (swiping.current = true)}
        onWheel={() => (swiping.current = true)}
        onScroll={(e) => {
          const el = e.currentTarget
          const index = Math.round(el.scrollLeft / el.clientWidth)
          if (index === current.current) return
          // zmienia tylko palec: przeglądarka potrafi sama przesunąć pasek, gdy pokazuje przycisk w trakcie zmian na ekranie
          if (!swiping.current) return el.scrollTo({ left: current.current * el.clientWidth })
          current.current = index
          setTab(index)
        }}
      >
        {TABS.map((name, i) => (
          // trening zostaje zawsze (timer, błysk, ekran nie gaśnie); reszta tylko obok widocznej
          <div key={name} className="page" id={`panel-${i}`} role="tabpanel" aria-labelledby={`tab-${i}`} inert={tab !== i}>
            {(i === 0 || Math.abs(i - tab) <= 1) && content(i)}
          </div>
        ))}
      </main>
    </>
  )
}
