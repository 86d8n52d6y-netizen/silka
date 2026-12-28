import { useState } from 'react'
import { dayText, kgText } from './format'

export type Point = { time: number; value: number; label: string }

const W = 340, H = 180, LEFT = 40, RIGHT = 4, TOP = 12, BOTTOM = 22

/** Słupek na każdy trening albo tydzień; oś w okrągłych liczbach co `tick`. Tapnięcie gdziekolwiek wybiera najbliższy. */
export default function Chart({ points, caption, tick = 5 }: { points: Point[]; caption: string; tick?: number }) {
  const [picked, setPicked] = useState<number>()
  const values = points.map((p) => p.value)
  const pad = Math.max(tick / 5, (Math.max(...values) - Math.min(...values)) * 0.15)
  const low = Math.max(0, Math.floor((Math.min(...values) - pad) / tick) * tick)
  const high = Math.ceil((Math.max(...values) + pad) / tick) * tick
  const slot = (W - LEFT - RIGHT) / points.length
  const bar = Math.min(26, slot * 0.74)
  const y = (v: number) => TOP + (1 - (v - low) / (high - low)) * (H - TOP - BOTTOM)
  const index = Math.min(picked ?? points.length - 1, points.length - 1)
  const pick = (i: number) => setPicked(Math.min(points.length - 1, Math.max(0, i)))
  const current = points[index]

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
          pick(Math.floor((((e.clientX - box.left) / box.width) * W - LEFT) / slot))
        }}
        onKeyDown={(e) => {
          const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
          if (by) pick(index + by)
        }}
      >
        {[low, (low + high) / 2, high].map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} />
            <text x={LEFT - 6} y={y(v) + 4} textAnchor="end">{kgText(Math.round(v * 10) / 10)}</text>
          </g>
        ))}
        <text x={LEFT} y={H - 4}>{dayText(points[0].time)}</text>
        {points.length > 1 && <text x={W - RIGHT} y={H - 4} textAnchor="end">{dayText(points.at(-1)!.time)}</text>}
        {points.map((p, i) => <rect key={p.time} className={i === index ? 'on' : undefined} x={LEFT + slot * (i + 0.5) - bar / 2} width={bar} y={y(p.value)} height={H - BOTTOM - y(p.value)} rx={Math.min(9, bar / 2.5)} />)}
      </svg>
    </figure>
  )
}
