import { useState, type CSSProperties } from 'react'
import { kgText } from './format'
import { MUSCLES, type Muscle } from './plan'

// Własny rysunek: prawa połowa ciała, lewa jest jej lustrem.
const BODY = 'M50 27H55C57 33 64 34.5 70 36.5 78 39 81 45 81 53 82 63 85 71 87 81 90 91 92 100 93 109L95 118 89 121 87.5 112C85 101 81 93 78.5 85 75.5 75 73.5 67 71.5 59 71.5 70 68.5 80 66.5 90 67.5 98 71 104 72 112 74 130 71 146 67 158 70 170 68 186 64 199L67 205H56C57 187 56 172 57.5 160 55 146 52 130 50 119Z'
const FRONT: Partial<Record<Muscle, string>> = {
  klatka: 'M51 41C57 38 64 39 67.5 43.5 70 50 67 57 60 59 55 60 51 58 51 55Z',
  'bark przedni': 'M66.5 39.5C71 39.5 73.5 43 73.5 49 73 54 70.5 55 69.5 51 69.5 46 68.5 43 66.5 39.5Z',
  'bark boczny': 'M71.5 38.5C78 41 80 47 80 55 77.5 56 75.5 54 75 49 75 44 73.5 41 71.5 38.5Z',
  biceps: 'M72.5 57C75 57 78 58 79.5 60 81.5 67 83 73 82 79 79 78 75.5 72 74 65Z',
  core: 'M51 62H57C59.5 62 59.5 69.5 57 69.5H51ZM51 71.5H57C59.5 71.5 59.5 79 57 79H51ZM51 81H57C59 81 59 88.5 57 88.5H51ZM51 90.5H56.5C57 99 54 107 51 111ZM61.5 62C65 61.5 68 60 70 61 69.5 72 66.5 80 65 89 64.5 93 63 96 60.5 97 60 86 61.5 74 61.5 62Z',
  czworogłowe: 'M63 107C70 112 72 122 70.5 134 69.5 146 67 152 64.5 156 61.5 150 60 138 60 126 60 118 61 112 63 107ZM52 119C56 120 58 126 58.5 136 59 146 61.5 152 59 157 55.5 150 52.5 134 52 119Z',
}
const BACK: Partial<Record<Muscle, string>> = {
  'górne plecy': 'M51 29C54 33.5 60 36 66 38 63 45 57 54 51 64Z',
  'bark tylny': 'M68.5 38.5C77 40 80 46 80 55 75 54.5 70 50 65.5 44Z',
  najszerszy: 'M64 46.5C68 50 71 54 70.5 60 70 70 67 78 65 85 59 83 54 75 52 67 57 61 61 54 64 46.5Z',
  triceps: 'M73 57C76 56.5 79 58 80 60 82.5 67 85 74 85 80 81.5 80 77.5 74 75 67Z',
  pośladki: 'M51 100C55 94 63 93 69 98 72.5 105 71.5 114 66 118 61 121 54 120 51 116Z',
  dwugłowe: 'M53 123C58 124 65 123 71 119.5 72 132 69.5 146 66.5 156 63 153 61 153 59 157 55.5 146 53 134 53 123Z',
}

type Sets = Partial<Record<Muscle, number>>

/** Serie na mięśnie w tym tygodniu: im jaśniejszy mięsień, tym bliżej celu z planu. Liczby są pod mapą i na liście. */
export default function Muscles({ volume, goal }: { volume: Sets; goal: Sets }) {
  const [picked, setPicked] = useState<Muscle>('klatka')
  const share = (m: Muscle) => Math.min(1, (volume[m] ?? 0) / (goal[m] || 1))
  const text = (m: Muscle) => <><b>{kgText(volume[m] ?? 0)}</b> z {kgText(goal[m] ?? 0)}</>
  const figure = (name: string, muscles: Partial<Record<Muscle, string>>) => {
    const half = (
      <>
        <path className="body" d={BODY} />
        {MUSCLES.filter((m) => muscles[m]).map((m) => <path key={m} className={m === picked ? 'on' : undefined} style={{ '--share': `${share(m) * 100}%` } as CSSProperties} d={muscles[m]} onClick={() => setPicked(m)} />)}
      </>
    )
    return (
      <div>
        <svg viewBox="4 0 92 208"><ellipse className="body" cx="50" cy="13.5" rx="9" ry="11.5" />{half}<g transform="matrix(-1 0 0 1 100 0)">{half}</g></svg>
        {name}
      </div>
    )
  }
  return (
    <section className="tile" aria-label="Mięśnie w tym tygodniu">
      <h2>Mięśnie w tym tygodniu</h2>
      <div className="figure" aria-hidden="true">{figure('przód', FRONT)}{figure('tył', BACK)}</div>
      <p className="said" role="status"><span>{picked}</span><span>{text(picked)} serii</span></p>
      <details>
        <summary>Wszystkie mięśnie</summary>
        <ul className="bars">
          {MUSCLES.filter((m) => goal[m] || volume[m]).map((m) => (
            <li key={m}>
              <span>{m}</span> <span>{text(m)}</span>
              <i aria-hidden="true"><i style={{ width: `${share(m) * 100}%` }} /></i>
            </li>
          ))}
        </ul>
        <p className="muted fine">Cel to Twój plan A + B. Praca pomocnicza liczy się jako pół serii.</p>
      </details>
    </section>
  )
}
