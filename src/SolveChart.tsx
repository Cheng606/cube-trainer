import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { formatTime } from './display'
import type { Solve } from './progress'
import { rollingAverage, ticks } from './stats'

const W = 1100
const H = 380
const BOX = { left: 56, right: 118, top: 16, bottom: 44 }
const clock = (secs: number) => (secs < 60 ? String(secs) : formatTime(secs * 1000, 0))

/** Each solve as a dot, the average of 5 as a line, and the goal as a labelled line. */
export function SolveChart({ solves, goalSecs }: { solves: Solve[]; goalSecs: number }) {
  const [active, setActive] = useState<number | null>(null)
  const secs = solves.map((s) => s.ms / 1000)
  const averages = rollingAverage(secs, 5)
  const marks = ticks(Math.max(goalSecs * 1.2, ...secs))
  const top = marks[marks.length - 1]
  const x = (i: number) =>
    BOX.left + (solves.length === 1 ? 0.5 : i / (solves.length - 1)) * (W - BOX.left - BOX.right - 20) + 10
  const y = (s: number) => H - BOX.bottom - (s / top) * (H - BOX.top - BOX.bottom)
  const line = averages.flatMap((a, i) => (a === null ? [] : [`${x(i)},${y(a)}`]))
  const lastAverage = averages[averages.length - 1]
  const radius = solves.length > 150 ? 3 : 4.5
  // Keep the two end labels apart when the average is close to the goal.
  const goalY = y(goalSecs)
  const averageY = lastAverage === null || lastAverage === undefined ? 0 : y(lastAverage)
  const averageLabelY = Math.abs(averageY - goalY) < 24 ? goalY + (averageY <= goalY ? -24 : 24) : averageY

  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    let nearest = 0
    for (let i = 1; i < solves.length; i++) if (Math.abs(x(i) - px) < Math.abs(x(nearest) - px)) nearest = i
    setActive(nearest)
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    setActive((a) => Math.min(solves.length - 1, Math.max(0, (a ?? solves.length - 1) + step)))
  }

  const solve = active === null ? null : solves[active]
  const average = active === null ? null : averages[active]
  return (
    <figure className="chart">
      <div className="legend">
        <span>
          <i className="dot" /> Each solve
        </span>
        <span>
          <i className="line" /> Average of 5
        </span>
      </div>
      <div className="plot">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Chart of ${solves.length} solve times against a goal of ${goalSecs} seconds. The table below has every value.`}
          tabIndex={0}
          onPointerMove={onPointer}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((a) => a ?? solves.length - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={onKey}
        >
          {marks.map((m) => (
            <g key={m}>
              <line x1={BOX.left} x2={W - BOX.right} y1={y(m)} y2={y(m)} stroke="#e2e6e9" />
              <text x={BOX.left - 10} y={y(m) + 6} textAnchor="end">
                {clock(m)}
              </text>
            </g>
          ))}
          <text x={(BOX.left + W - BOX.right) / 2} y={H - 8} textAnchor="middle">
            {solves.length === 1 ? 'Your first solve' : `Solves in order, 1 to ${solves.length} (seconds)`}
          </text>
          <line x1={BOX.left} x2={W - BOX.right} y1={goalY} y2={goalY} stroke="#17191c" strokeWidth="1.5" strokeDasharray="7 6" />
          <text className="strong" x={W - BOX.right + 10} y={goalY + 6}>
            Goal {clock(goalSecs)}
          </text>
          {active !== null && <line x1={x(active)} x2={x(active)} y1={BOX.top} y2={H - BOX.bottom} stroke="#7d858d" />}
          {secs.map((s, i) => (
            <circle key={i} cx={x(i)} cy={y(s)} r={i === active ? radius + 2 : radius} fill="#858d95" stroke="#fff" strokeWidth="1.5" />
          ))}
          {line.length > 1 && <polyline points={line.join(' ')} fill="none" stroke="#17191c" strokeWidth="2.5" strokeLinejoin="round" />}
          {lastAverage !== null && lastAverage !== undefined && (
            <>
              <circle cx={x(solves.length - 1)} cy={averageY} r="5" fill="#17191c" stroke="#fff" strokeWidth="2" />
              <text className="strong" x={W - BOX.right + 10} y={averageLabelY + 6}>
                Avg {formatTime(lastAverage * 1000, 1)}
              </text>
            </>
          )}
        </svg>
        {solve && active !== null && (
          <div className="tip" style={{ left: `${(x(active) / W) * 100}%` }} data-side={x(active) > W * 0.6 ? 'left' : 'right'}>
            <b>{formatTime(solve.ms)}</b> solve {active + 1}
            {average !== null && (
              <div>
                <b>{formatTime(average * 1000)}</b> average of 5
              </div>
            )}
            <div>{new Date(solve.at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</div>
          </div>
        )}
      </div>
      <details>
        <summary>Show as a table</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Solve</th>
                <th>Time</th>
                <th>Average of 5</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {solves.map((s, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>{formatTime(s.ms)}</td>
                  <td>{averages[i] === null ? '–' : formatTime(averages[i] * 1000)}</td>
                  <td>{new Date(s.at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
