import { useState } from 'react'
import { dayText, kgText } from './format'

export type Point = { time: number; kg: number; reps: number }

const W = 340, H = 180, LEFT = 40, RIGHT = 12, TOP = 12, BOTTOM = 22

/** Jedna seria danych: najcięższa seria z każdego treningu. Ćwiczenia bez kg pokazują powtórzenia. */
export default function Chart({ points }: { points: Point[] }) {
  const [picked, setPicked] = useState<number>()
  const byReps = points.every((p) => p.kg === 0)
  const value = (p: Point) => (byReps ? p.reps : p.kg)
  const unit = byReps ? 'powt.' : 'kg'
  const values = points.map(value)
  const pad = Math.max(1, (Math.max(...values) - Math.min(...values)) * 0.15)
  // oś w okrągłych liczbach (co 5)
  const low = Math.max(0, Math.floor((Math.min(...values) - pad) / 5) * 5)
  const high = Math.ceil((Math.max(...values) + pad) / 5) * 5
  const [first, last] = [points[0].time, points[points.length - 1].time]
  const x = (t: number) => (first === last ? (LEFT + W - RIGHT) / 2 : LEFT + ((t - first) / (last - first)) * (W - LEFT - RIGHT))
  const y = (v: number) => TOP + (1 - (v - low) / (high - low)) * (H - TOP - BOTTOM)
  const current = points[Math.min(picked ?? points.length - 1, points.length - 1)]
  const label = (p: Point) => `${byReps ? `${p.reps} powt.` : `${kgText(p.kg)} kg × ${p.reps}`}, ${dayText(p.time)}`

  return (
    <figure className="chart">
      <figcaption>
        <b>{label(current)}</b>
        <span className="muted">Najcięższa seria w treningu ({unit})</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Wykres postępu">
        {[low, (low + high) / 2, high].map((v) => (
          <g key={v}>
            <line className="grid" x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} />
            <text x={LEFT - 6} y={y(v) + 4} textAnchor="end">{kgText(Math.round(v * 10) / 10)}</text>
          </g>
        ))}
        <text x={LEFT} y={H - 4}>{dayText(first)}</text>
        {first !== last && <text x={W - RIGHT} y={H - 4} textAnchor="end">{dayText(last)}</text>}
        <polyline className="line" points={points.map((p) => `${x(p.time)},${y(value(p))}`).join(' ')} />
        {points.map((p, i) => (
          <g key={p.time}>
            <circle className="dot" cx={x(p.time)} cy={y(value(p))} r={p === current ? 6 : 4} />
            <circle className="hit" cx={x(p.time)} cy={y(value(p))} r="16" role="button" tabIndex={0} aria-label={label(p)} onClick={() => setPicked(i)} onFocus={() => setPicked(i)} />
          </g>
        ))}
      </svg>
    </figure>
  )
}
