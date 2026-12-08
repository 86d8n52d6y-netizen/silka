import { useState } from 'react'
import { dayText, kgText } from './format'

export type Point = { time: number; value: number; label: string }

const W = 340, H = 180, LEFT = 40, RIGHT = 12, TOP = 12, BOTTOM = 22

/** Jedna seria danych w czasie; oś w okrągłych liczbach co `tick`. */
export default function Chart({ points, caption, tick = 5 }: { points: Point[]; caption: string; tick?: number }) {
  const [picked, setPicked] = useState<number>()
  const values = points.map((p) => p.value)
  const pad = Math.max(tick / 5, (Math.max(...values) - Math.min(...values)) * 0.15)
  const low = Math.max(0, Math.floor((Math.min(...values) - pad) / tick) * tick)
  const high = Math.ceil((Math.max(...values) + pad) / tick) * tick
  const [first, last] = [points[0].time, points[points.length - 1].time]
  const x = (t: number) => (first === last ? (LEFT + W - RIGHT) / 2 : LEFT + ((t - first) / (last - first)) * (W - LEFT - RIGHT))
  const y = (v: number) => TOP + (1 - (v - low) / (high - low)) * (H - TOP - BOTTOM)
  const current = points[Math.min(picked ?? points.length - 1, points.length - 1)]

  return (
    <figure className="chart">
      <figcaption>
        <b>{current.label}</b>
        <span className="muted">{caption}</span>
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
        <polyline className="line" points={points.map((p) => `${x(p.time)},${y(p.value)}`).join(' ')} />
        {points.map((p, i) => (
          <g key={p.time}>
            <circle className="dot" cx={x(p.time)} cy={y(p.value)} r={p === current ? 6 : 4} />
            <circle className="hit" cx={x(p.time)} cy={y(p.value)} r="16" role="button" tabIndex={0} aria-label={p.label} onClick={() => setPicked(i)} onFocus={() => setPicked(i)} />
          </g>
        ))}
      </svg>
    </figure>
  )
}
