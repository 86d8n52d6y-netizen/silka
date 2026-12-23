import { useState, type ReactNode } from 'react'

/** Działanie nieodwracalne: pierwsze tapnięcie pyta, drugie wykonuje; po 4 s pytanie znika. */
export function ConfirmButton({ children, confirm, onConfirm }: { children: ReactNode; confirm: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <button
      onClick={() => {
        if (asking) {
          setAsking(false)
          return onConfirm()
        }
        setAsking(true)
        setTimeout(() => setAsking(false), 4000)
      }}
    >
      {asking ? confirm : children}
    </button>
  )
}

export function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h1>{title}</h1>
      {children}
    </>
  )
}

/** Kilka liczb w rzędzie: wartość nad opisem. */
export function Figures({ items }: { items: [label: string, value: number, unit?: string][] }) {
  return (
    <dl className="figures">
      {items.map(([label, value, unit]) => <div key={label}><dt>{label}</dt><dd>{value}{unit && <> <small>{unit}</small></>}</dd></div>)}
    </dl>
  )
}

const UP = 'M12 19V5M6 11l6-6 6 6', SAME = 'M5 9h14M5 15h14', DOWN = 'M12 5v14M6 13l6 6 6-6'
// utrzymanie wyniku na redukcji to sukces, dlatego jest zielone; ostrzega dopiero spadek ciężaru
const TRENDS = { lepiej: ['ok', UP], utrzymane: ['ok', SAME], 'mniej powtórzeń': ['muted', DOWN], spadek: ['warn', DOWN] } as const

/** Ocena wobec poprzedniego wyniku: ikona i słowo, nie sam kolor. */
export function Trend({ kind, children = kind }: { kind: keyof typeof TRENDS; children?: ReactNode }) {
  const [color, path] = TRENDS[kind]
  return <span className={`trend ${color}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>{children}</span>
}

export function Ring({ fraction, children }: { fraction: number; children: ReactNode }) {
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="46" />
        <circle className="arc" cx="50" cy="50" r="46" pathLength="100" style={{ strokeDashoffset: 100 - fraction * 100 }} />
      </svg>
      <span className="disc glass" />
      <div>{children}</div>
    </div>
  )
}
