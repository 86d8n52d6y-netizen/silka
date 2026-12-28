import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import Add from './Add'
import { load, type Data } from './db'
import History from './History'
import Home from './Home'
import { Icon } from './Pic'
import { applyCustom, applyNames, applyPlans, applySteps } from './plan'
import PlanEditor from './PlanEditor'
import Settings from './Settings'
import Weight from './Weight'
import { useUpdate } from './useUpdate'
import Workout from './Workout'

const TABS = ['Trening', 'Historia', 'Waga', 'Plan'] as const
const SETTINGS = TABS.length // ostatni ekran: bez zakładki, otwiera go ikona w rogu
const SCREENS = [...TABS, 'Ustawienia']

export default function App() {
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')
  const [tab, setTab] = useState(0)
  const [menu, setMenu] = useState(false) // w treningu zakładki chowają się za przyciskiem
  const [trail, setTrail] = useState<number[]>([]) // poprzednie ekrany, dla „Wróć”
  const [entered, setEntered] = useState<number | undefined>(0) // ekran otwarty tapnięciem: tylko jego kafle wchodzą z ruchem
  const [adding, setAdding] = useState(false)
  const [note, setNote] = useState('')
  const saving = useRef<Promise<unknown>>(Promise.resolve())
  const pager = useRef<HTMLElement>(null)
  const current = useRef(0) // ekran, na którym mamy być
  const swiping = useRef(false) // czy ostatni dotyk przesuwał palcem

  useEffect(() => {
    load().then(setData, () => setError('Nie udało się odczytać danych. Zamknij aplikację i otwórz ponownie.'))
  }, [])

  // drugi trening zaczyna się z dołu ekranu startu, a pierwszą serię trzeba widzieć od razu, bez przeskoku
  const activeId = data?.workouts.find((w) => !w.end)?.id
  useLayoutEffect(() => { pager.current?.firstElementChild?.scrollTo({ top: 0 }) }, [activeId])

  // po obrocie telefonu przesuwany pasek musi zostać na wybranym ekranie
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
  const training = tab === 0 && !!active
  // tylko ekran startu: na pozostałych może być coś wpisane i jeszcze niezapisane
  useUpdate(tab === 0 && !active, useCallback(() => saving.current, []))
  const land = (index: number) => {
    current.current = index
    setTab(index)
    setMenu(false)
    setEntered(undefined) // po przesunięciu palcem ekran już widać
  }
  const jump = (index: number) => {
    land(index)
    swiping.current = false // teraz pasek przesuwa aplikacja, nie palec
    setEntered(index)
    pager.current?.scrollTo({ left: index * pager.current.clientWidth })
  }
  const remember = (index: number) => { if (index !== tab) setTrail([...trail, tab]) }
  const show = (index: number) => { remember(index); jump(index) }
  const back = () => { setTrail(trail.slice(0, -1)); jump(trail.at(-1)!) }

  const content = (index: number) => {
    if (!data) return null
    if (index === 0) {
      return active
        ? <Workout key={active.id} workout={active} data={data} run={run} visible={tab === 0} />
        : <Home data={data} run={run} />
    }
    if (index === 1) return <History data={data} run={run} />
    if (index === 2) return <Weight data={data} run={run} />
    if (index === SETTINGS) return <Settings data={data} run={run} />
    // zmiana planu w środku treningu pomieszałaby serie
    return active ? <><h1>Plan</h1><p>Plan zmienisz po zakończeniu treningu.</p></> : <PlanEditor data={data} run={run} />
  }

  return (
    <>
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
          remember(index)
          land(index)
        }}
      >
        {SCREENS.map((name, i) => {
          const live = i === 0 && !!active
          const from = i === tab ? trail.at(-1) : tab // sąsiedni ekran ma przycisk od razu, żeby tytuł nie skakał po przesunięciu
          return (
          // trening zostaje zawsze (timer, błysk, ekran nie gaśnie); reszta tylko obok widocznej
          <div key={name} className={`page ${entered === i && !live ? 'enter' : ''}`} id={`panel-${i}`} inert={tab !== i} {...(i === SETTINGS ? { role: 'region', 'aria-label': name } : { role: 'tabpanel', 'aria-labelledby': `tab-${i}` })}>
            {from !== undefined && !live && <button className="round back" aria-label={`Wróć: ${SCREENS[from]}`} onClick={back}><Icon name="wstecz" /></button>}
            {i !== SETTINGS && !live && <button className="round gear" aria-label="Ustawienia" onClick={() => show(SETTINGS)}><Icon name="Ustawienia" /></button>}
            {(i === 0 || Math.abs(i - tab) <= 1) && content(i)}
          </div>
          )
        })}
      </main>
      {(!training || menu) && <>
        <nav
          className={`tabs glass ${training ? 'above' : ''}`}
          style={{ '--i': tab } as CSSProperties}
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
          <i className="pill" hidden={tab === SETTINGS} />
          {TABS.map((name, i) => (
            <button key={name} id={`tab-${i}`} role="tab" aria-selected={tab === i} aria-controls={`panel-${i}`} tabIndex={tab === i || (tab === SETTINGS && i === 0) ? 0 : -1} onClick={() => show(i)}><Icon name={name} />{name}</button>
          ))}
        </nav>
        <button className={`round plus glass ${training ? 'above' : ''}`} aria-label="Dodaj wagę, bieg lub boks" onClick={() => setAdding(true)}><Icon name="plus" /></button>
      </>}
      {training && <button className="round menu glass" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name={menu ? 'zamknij' : 'menu'} /></button>}
      {adding && data && <Add data={data} onClose={() => setAdding(false)} save={(write, text) => { setAdding(false); run(write).then((saved) => { if (saved) setNote(text) }) }} />}
      <p role="status">{note && <span className="toast" onAnimationEnd={() => setNote('')}>{note}</span>}</p>
    </>
  )
}
