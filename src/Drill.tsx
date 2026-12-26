import { useEffect, useRef, useState } from 'react'
import { SOLVED } from './cube'
import { Cube3D } from './Cube3D'
import { fullPainter } from './display'
import { nextDrill, type DrillQuestion } from './drillQuestions'
import { Explain } from './MovePlayer'
import { explainMove } from './notation'
import { useElapsed } from './Practice'
import { useStore } from './store'
import { useKeys } from './useKeys'

/** A solved cube making one turn over and over, with a pause at each end. */
function TurnLoop({ move, compact }: { move: string; compact?: boolean }) {
  const { settings } = useStore()
  const [from] = useState(() => performance.now())
  const turn = move.endsWith('2') ? 1300 : 800
  const t = Math.min(1, Math.max(0, (useElapsed(from) % (turn + 1100)) - 400) / turn)
  return (
    <Cube3D state={SOLVED} turning={{ move, t }} colourOf={fullPainter(settings)} compact={compact} />
  )
}

export function Drill() {
  const { progress, change } = useStore()
  const [question, setQuestion] = useState<DrillQuestion>(() => nextDrill(progress.drill, null))
  const [shownAt, setShownAt] = useState(() => performance.now())
  const [answer, setAnswer] = useState<string | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const { move, options, ask } = question
  const right = answer === move

  const next = () => {
    setQuestion(nextDrill(progress.drill, question))
    setAnswer(null)
    setShownAt(performance.now())
  }
  const choose = (option: string) => {
    if (answer) return
    const ok = option === move
    const attempt = { at: Date.now(), ms: Math.round(performance.now() - shownAt), ok }
    setAnswer(option)
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }))
    change((p) => ({ ...p, drill: { ...p.drill, [move]: [...(p.drill[move] ?? []), attempt] } }))
  }

  const latest = useRef(next)
  latest.current = next
  useEffect(() => {
    if (!right) return
    const timer = setTimeout(() => latest.current(), 1300)
    return () => clearTimeout(timer)
  }, [right])

  useKeys((key) => {
    if (key === 'space') {
      if (answer && !right) next()
      return true
    }
    const option = options[Number(key) - 1]
    if (option) choose(option)
    return Boolean(option)
  })

  const mark = (o: string) => (answer ? (o === move ? 'right' : o === answer ? 'wrong' : '') : '')
  const tick = (o: string) => (answer ? (o === move ? ' ✓' : o === answer ? ' ✗' : '') : '')

  return (
    <main className="drill">
      <div className="drill-head">
        {ask === 'turn' ? (
          <>
            <b className="symbol">{move}</b>
            <h1>Which turn is this?</h1>
          </>
        ) : (
          <h1>Which move is the cube making?</h1>
        )}
        <span className="hint">
          {score.right} right out of {score.total}
        </span>
      </div>

      {ask === 'turn' ? (
        <div className="turns">
          {options.map((o, i) => (
            <button
              key={`${move}${o}`}
              className={mark(o)}
              aria-label={`${i + 1}: ${explainMove(o).action}. ${explainMove(o).detail}`}
              onClick={() => choose(o)}
            >
              <TurnLoop move={o} compact />
              <span>
                <kbd>{i + 1}</kbd> {answer ? o + tick(o) : ''}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="symbols">
          <TurnLoop key={move} move={move} />
          <div>
            {options.map((o, i) => (
              <button key={o} className={mark(o)} onClick={() => choose(o)}>
                <kbd>{i + 1}</kbd> {o}
                {tick(o)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="drill-foot" aria-live="polite">
        {answer && (
          <>
            <Explain move={move} />
            {!right && (
              <button className="primary" onClick={next}>
                Next <kbd>space</kbd>
              </button>
            )}
          </>
        )}
      </div>
    </main>
  )
}
