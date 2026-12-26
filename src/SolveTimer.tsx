import { useMemo, useState } from 'react'
import { applyAlg, SOLVED } from './cube'
import { Cube3D } from './Cube3D'
import { formatTime, fullPainter } from './display'
import { useElapsed } from './Practice'
import type { Solve } from './progress'
import { makeScramble } from './scramble'
import { averageOf, STAGES } from './stats'
import { useStore } from './store'
import { useKeys } from './useKeys'

const INSPECTION_MS = 15000

type Phase =
  | { name: 'ready' }
  | { name: 'inspecting'; from: number }
  | { name: 'solving'; from: number; marks: number[] }

export function SolveTimer() {
  const { settings, update, progress, change } = useStore()
  const [scramble, setScramble] = useState(() => makeScramble())
  const [phase, setPhase] = useState<Phase>({ name: 'ready' })
  const [last, setLast] = useState<{ solve: Solve; endedAt: number } | null>(null)
  const elapsed = useElapsed(phase.name === 'ready' ? null : phase.from)
  const scrambled = useMemo(() => applyAlg(SOLVED, scramble), [scramble])
  const times = progress.solves.map((s) => s.ms)

  const main = () => {
    const now = performance.now()
    if (phase.name === 'ready') {
      // Ignore a bounce of the space bar straight after stopping the clock.
      if (last && now - last.endedAt < 1000) return
      setPhase(settings.inspection ? { name: 'inspecting', from: now } : { name: 'solving', from: now, marks: [] })
    } else if (phase.name === 'inspecting') {
      setPhase({ name: 'solving', from: now, marks: [] })
    } else {
      const marks = [...phase.marks, now - phase.from]
      if (settings.splits && marks.length < STAGES.length) return setPhase({ ...phase, marks })
      const rounded = marks.map(Math.round)
      const solve: Solve = {
        at: Date.now(),
        ms: rounded[rounded.length - 1],
        scramble: scramble.join(' '),
        ...(settings.splits ? { splits: rounded.map((m, i) => m - (rounded[i - 1] ?? 0)) } : {}),
      }
      change((p) => ({ ...p, solves: [...p.solves, solve] }))
      setLast({ solve, endedAt: now })
      setScramble(makeScramble())
      setPhase({ name: 'ready' })
    }
  }
  useKeys((key) => {
    if (key === 'space') main()
    else if (key === 'escape' && phase.name !== 'ready') setPhase({ name: 'ready' })
    else return false
    return true
  })

  const remove = (solve: Solve) => {
    if (!window.confirm(`Delete the ${formatTime(solve.ms)} solve?`)) return
    change((p) => ({ ...p, solves: p.solves.filter((s) => s !== solve) }))
    if (last?.solve === solve) setLast(null)
  }

  if (phase.name !== 'ready') {
    const left = INSPECTION_MS - elapsed
    const marks = phase.name === 'solving' ? phase.marks : []
    const stage = STAGES[marks.length]
    return (
      <main className="solving" onClick={main}>
        <p className="step">
          {phase.name === 'inspecting' ? 'Look the cube over' : settings.splits ? `Now: ${stage}` : 'Solving'}
        </p>
        <p className="huge">{phase.name === 'inspecting' ? Math.max(0, Math.ceil(left / 1000)) : formatTime(elapsed, 1)}</p>
        {settings.splits && phase.name === 'solving' && (
          <ol className="split-row">
            {STAGES.map((s, i) => (
              <li key={s} className={i === marks.length ? 'now' : ''}>
                {s} <b>{marks[i] === undefined ? '–' : formatTime(marks[i] - (marks[i - 1] ?? 0))}</b>
              </li>
            ))}
          </ol>
        )}
        <p className="hint big-hint">
          {phase.name === 'inspecting'
            ? left > 0
              ? 'Press space when you start'
              : 'Time to start. Press space'
            : settings.splits && marks.length < 3
              ? `Press space when ${stage === 'Cross' ? 'the cross' : stage} is done`
              : 'Press space to stop'}
          . Esc cancels.
        </p>
      </main>
    )
  }

  const best = times.length ? Math.min(...times) : null
  const { U, F } = settings.faces
  const figures: [string, number | null, string][] = [
    ['Best', best, 'No solves yet'],
    ['Average of 5', averageOf(times, 5), `${5 - times.length} more to go`],
    ['Average of 12', averageOf(times, 12), `${12 - times.length} more to go`],
  ]
  return (
    <main>
      <div className="scramble">
        <div>
          <p className="step">
            Scramble. Start solved, with {U} on top and {F} facing you.
          </p>
          <p className="scramble-moves">
            {scramble.map((m, i) => (
              <span key={i}>{m} </span>
            ))}
          </p>
          <button className="small" onClick={() => setScramble(makeScramble())}>
            Different scramble
          </button>
        </div>
        <Cube3D state={scrambled} turning={null} colourOf={fullPainter(settings)} hint="Yours should look like this" />
      </div>

      <div className="ready">
        <div>
          <p className="huge">{last ? formatTime(last.solve.ms) : '0.00'}</p>
          {last && <p className="lead">{verdict(last.solve.ms, settings.goalSecs, best, times.length)}</p>}
        </div>
        <div>
          <button className="primary" onClick={main}>
            {settings.inspection ? 'Start inspection' : 'Start'} <kbd>space</kbd>
          </button>
          <label className="check">
            <input
              type="checkbox"
              checked={settings.inspection}
              onChange={(e) => update({ inspection: e.target.checked })}
            />
            15 seconds to look first
          </label>
          <label className="check">
            <input type="checkbox" checked={settings.splits} onChange={(e) => update({ splits: e.target.checked })} />
            Time each stage (space after cross, F2L, OLL and PLL)
          </label>
        </div>
      </div>

      <dl className="figures">
        {figures.map(([name, ms, none]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{ms === null ? <small>{none}</small> : formatTime(ms)}</dd>
          </div>
        ))}
      </dl>

      {progress.solves.length > 0 && (
        <>
          <h2>Latest solves</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  {STAGES.map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                  <th>When</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {progress.solves
                  .slice(-12)
                  .reverse()
                  .map((s) => (
                    <tr key={s.at}>
                      <td>
                        <b>{formatTime(s.ms)}</b>
                      </td>
                      {STAGES.map((name, i) => (
                        <td key={name}>{s.splits ? formatTime(s.splits[i]) : '–'}</td>
                      ))}
                      <td>{new Date(s.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td>
                      <td>
                        <button className="link" onClick={() => remove(s)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <p>
            <a href="#/progress">See the chart</a>
          </p>
        </>
      )}
    </main>
  )
}

function verdict(ms: number, goal: number, best: number | null, count: number) {
  if (count > 1 && ms === best) return 'Your best yet!'
  const gap = ms - goal * 1000
  return gap < 0 ? `Under your ${goal}-second goal.` : `${formatTime(gap, 1)} seconds over your ${goal}-second goal.`
}
