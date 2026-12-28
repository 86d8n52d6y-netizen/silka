import { useState, type CSSProperties, type ReactNode } from 'react'
import { Pic } from './Pic'
import type { Plan } from './plan'

/** Działanie nieodwracalne: pierwsze tapnięcie pyta, drugie wykonuje; po 4 s pytanie znika. */
export function ConfirmButton({ children, confirm, onConfirm }: { children: ReactNode; confirm: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <button
      type="button"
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

/** Każda miara ma w całej aplikacji jeden kolor (klasy w index.css). */
export type Tone = 'lime' | 'cyan' | 'yellow' | 'orange' | 'blue' | 'bieg' | 'boks'
const TONES: Record<string, Tone> = { czas: 'yellow', objętość: 'cyan', serie: 'lime', bieg: 'bieg', boks: 'boks' }

/** Liczba, której cyfry przewijają się przy wejściu na ekran. W tekście od razu jest gotowy wynik, czytany w całości. */
export function Digits({ children }: { children: number | string }) {
  return <span className="roll" role="text">{[...String(children)].map((c, i) => (/\d/.test(c) ? <i key={i} data-before={[...'0123456789'.slice(0, +c)].join('\n')} style={{ '--d': c, '--n': i } as CSSProperties}>{c}</i> : c))}</span>
}

/** Kilka liczb: wartość w kolorze swojej miary i opis. */
export function Figures({ items }: { items: [label: string, value: number | string, unit?: string][] }) {
  return (
    <dl className="figures">
      {items.map(([label, value, unit]) => <div key={label} className={TONES[label]}><dt>{label}</dt><dd><Digits>{value}</Digits>{unit && <> <small>{unit}</small></>}</dd></div>)}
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

type Arc = { tone?: Tone; from: number; length: number }

function Disc({ arcs, faint, children }: { arcs: Arc[]; faint?: Tone; children: ReactNode }) {
  const shape = { cx: 50, cy: 50, r: 45.75, strokeWidth: 8.5 }
  return (
    <div className="disc">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {faint && <circle className={`faint ${faint}`} {...shape} />}
        {/* zaokrąglony koniec kreski widać też przy zerowej długości, więc pustej nie rysujemy */}
        {arcs.filter((a) => a.length > 0).map((a) => <circle key={a.from} className={a.tone} {...shape} pathLength="100" strokeDasharray={`${a.length} 100`} strokeDashoffset={-a.from} />)}
      </svg>
      <div className="in">{children}</div>
    </div>
  )
}

/** Odliczanie: pierścień ubywa razem z czasem (1 → 0). */
export function Ring({ tone, fraction, children }: { tone: Tone; fraction: number; children: ReactNode }) {
  return <Disc faint={tone} arcs={[{ tone, from: 0, length: fraction * 100 }]}>{children}</Disc>
}

/** Pierścień z tylu części, ile serii ma ćwiczenie: zrobione, bieżąca, przyszłe. */
export function SetRing({ count, done, children }: { count: number; done: number; children: ReactNode }) {
  const gap = count > 1 ? 8.8 : 0
  return <Disc arcs={Array.from({ length: count }, (_, i) => ({ tone: i < done ? 'lime' : i === done ? 'orange' : undefined, from: (i * 100) / count + gap / 2, length: 100 / count - gap }))}>{children}</Disc>
}

/** Ćwiczenia następnego treningu dookoła pierścienia, który pokazuje treningi zrobione w tym tygodniu. */
export function Orbit({ exercises, fraction, children }: { exercises: string[]; fraction: number; children: ReactNode }) {
  const at = (i: number) => (i / exercises.length) * 2 * Math.PI
  return (
    <div className="orbit">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="31" />
        {fraction > 0 && <circle className="on" cx="50" cy="50" r="31" pathLength="100" strokeDasharray={`${fraction * 100} 100`} />}
      </svg>
      {exercises.map((id, i) => <i key={id} style={{ left: `${50 + 41 * Math.sin(at(i))}%`, top: `${50 - 41 * Math.cos(at(i))}%` }}><Pic exercise={id} /></i>)}
      <p>{children}</p>
    </div>
  )
}

export type Side = { plan: Plan['id']; plates: { done: number; of: number }[] }

/** Sztanga: talerz to ćwiczenie, każda jego część to seria. Pierwsze ćwiczenie jest najbliżej środka. */
export function Barbell({ left, right }: { left: Side; right: Side }) {
  const side = ({ plan, plates }: Side, mirror?: boolean) => (
    <g className={`plan-${plan}`} transform={mirror ? 'matrix(-1 0 0 1 320 0)' : undefined}>
      <rect className="bar" x="182" y="37" width="7" height="22" rx="3" />
      {plates.map(({ done, of }, i) => {
        const x = 192 + i * 15.5, height = 92 - i * 8, bottom = 48 + height / 2, filled = (height * done) / of
        return (
          <g key={i}>
            <rect x={x} width="14" y={bottom - height} height={height} rx="4.5" />
            {done > 0 && <rect className="on" x={x} width="14" y={bottom - filled} height={filled} rx="4.5" />}
            {Array.from({ length: of - 1 }, (_, n) => <path key={n} d={`M${x} ${bottom - (height * (n + 1)) / of}h14`} />)}
          </g>
        )
      })}
    </g>
  )
  return (
    <svg className="barbell" viewBox="0 0 320 96" aria-hidden="true">
      <rect className="bar" x="2" y="45" width="316" height="6" rx="3" />
      {side(left, true)}
      {side(right)}
    </svg>
  )
}
