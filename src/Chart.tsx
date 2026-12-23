import { useState } from 'react'
import { dayText, kgText } from './format'

export type Point = { time: number; value: number; label: string }

const W = 340, H = 180, LEFT = 40, RIGHT = 12, TOP = 12, BOTTOM = 22

/** Jedna seria danych w czasie; oś w okrągłych liczbach co `tick`. Tapnięcie gdziekolwiek wybiera najbliższy punkt. */
export default function Chart({ points, caption, tick = 5 }: { points: Point[]; caption: string; tick?: number }) {
  const [picked, setPicked] = useState<number>()
  const values = points.map((p) => p.value)
  const pad = Math.max(tick / 5, (Math.max(...values) - Math.min(...values)) * 0.15)
  const low = Math.max(0, Math.floor((Math.min(...values) - pad) / tick) * tick)
  const high = Math.ceil((Math.max(...values) + pad) / tick) * tick
  const [first, last] = [points[0].time, points[points.length - 1].time]
  const x = (t: number) => (first === last ? (LEFT + W - RIGHT) / 2 : LEFT + ((t - first) / (last - first)) * (W - LEFT - RIGHT))
  const y = (v: number) => TOP + (1 - (v - low) / (high - low)) * (H - TOP - BOTTOM)
  const index = Math.min(picked ?? points.length - 1, points.length - 1)
  const current = points[index]
  const line = points.map((p) => `${x(p.time)},${y(p.value)}`).join(' ')

  return (
    <figure className="chart">
      <figcaption>
        <b>{current.label}</b>
        <span className="muted">{caption}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="slider"
        tabIndex={0}
        aria-label="Wykres postępu"
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={index}
        aria-valuetext={current.label}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          const at = ((e.clientX - box.left) / box.width) * W
          setPicked(points.reduce((best, p, i) => (Math.abs(x(p.time) - at) < Math.abs(x(points[best].time) - at) ? i : best), 0))
        }}
        onKeyDown={(e) => {
          const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
          if (by) setPicked(Math.min(points.length - 1, Math.max(0, index + by)))
        }}
      >
        <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--hi)" stopOpacity=".38" /><stop offset="1" stopColor="var(--hi)" stopOpacity="0" /></linearGradient></defs>
        {[low, (low + high) / 2, high].map((v) => (
          <g key={v}>
            <line className="grid" x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} />
            <text x={LEFT - 6} y={y(v) + 4} textAnchor="end">{kgText(Math.round(v * 10) / 10)}</text>
          </g>
        ))}
        <text x={LEFT} y={H - 4}>{dayText(first)}</text>
        {first !== last && <text x={W - RIGHT} y={H - 4} textAnchor="end">{dayText(last)}</text>}
        <polygon className="area" points={`${x(first)},${H - BOTTOM} ${line} ${x(last)},${H - BOTTOM}`} />
        <polyline className="line" points={line} />
        <line className="grid" x1={x(current.time)} x2={x(current.time)} y1={y(current.value)} y2={H - BOTTOM} />
        <circle className="dot" cx={x(current.time)} cy={y(current.value)} r="6" />
      </svg>
    </figure>
  )
}
