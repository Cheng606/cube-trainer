import { useEffect, useState } from 'react'
import { LEARNING_ORDER, type Case } from './cases'
import { formatTime } from './display'
import { PracticeCard, useQuestions } from './Practice'
import { attemptsOf, practicePool, statusOf, targetMs, weight, type Attempt, type Mode } from './progress'
import { averageOf } from './stats'
import { useStore } from './store'
import { useKeys } from './useKeys'

export const SESSION_MS = 10 * 60 * 1000
type Result = Attempt & { c: Case; mode: Mode }

/** One on the real cube, then two quick pictures. */
const modeAt = (n: number): Mode => (n % 3 === 0 ? 'recall' : 'recognise')

export function Today() {
  const [run, setRun] = useState<'idle' | 'going' | Result[]>('idle')
  if (run === 'going') return <Session onEnd={setRun} />
  return <Home results={run === 'idle' ? null : run} onStart={() => setRun('going')} />
}

function Home({ results, onStart }: { results: Result[] | null; onStart: () => void }) {
  const { progress, settings } = useStore()
  useKeys((key) => key === 'space' && (onStart(), true))
  const pool = practicePool(progress)
  const fresh = pool.filter((c) => !progress.started.includes(c.id))
  const need = (c: Case) =>
    (['recognise', 'recall'] as Mode[]).reduce((n, m) => n + weight(attemptsOf(progress, c.id, m), targetMs(settings, m)), 0)
  const weak = pool
    .filter((c) => progress.started.includes(c.id) && statusOf(progress, c.id, settings) !== 'known')
    .sort((a, b) => need(b) - need(a))
    .slice(0, 4)
  const known = LEARNING_ORDER.filter((c) => statusOf(progress, c.id, settings) === 'known').length
  const recent = averageOf(progress.solves.map((s) => s.ms), 5)
  const names = (list: Case[]) => list.map((c) => c.name).join(', ')

  return (
    <main className="today">
      {results && <Summary results={results} />}
      <button className="session" onClick={onStart}>
        <strong>{results ? 'Another session' : "Today's session"}</strong>
        <span>10 minutes of new and weak cases</span>
        <kbd>space</kbd>
      </button>
      <dl className="figures">
        {fresh.length > 0 && (
          <div>
            <dt>New</dt>
            <dd className="words">{names(fresh)}</dd>
          </div>
        )}
        {weak.length > 0 && (
          <div>
            <dt>Needs work</dt>
            <dd className="words">{names(weak)}</dd>
          </div>
        )}
        <div>
          <dt>Known</dt>
          <dd>{known} of 16</dd>
        </div>
        {recent !== null && (
          <div>
            <dt>Average of 5, goal {settings.goalSecs}</dt>
            <dd>{formatTime(recent)}</dd>
          </div>
        )}
      </dl>
    </main>
  )
}

function Summary({ results }: { results: Result[] }) {
  const right = results.filter((r) => r.ok).length
  const missed = LEARNING_ORDER.filter((c) => results.some((r) => r.c === c && !r.ok))
  return (
    <section className="summary">
      <h1>{results.length ? 'Session done' : 'Session ended'}</h1>
      {results.length > 0 && (
        <p className="lead">
          You got {right} of {results.length} right.
          {missed.length > 0 && ` Missed at least once: ${missed.map((c) => c.name).join(', ')}. They'll come up more.`}
        </p>
      )}
    </section>
  )
}

function Session({ onEnd }: { onEnd: (results: Result[]) => void }) {
  const [question, next] = useQuestions(modeAt)
  const [endsAt] = useState(() => Date.now() + SESSION_MS)
  const [left, setLeft] = useState(SESSION_MS)
  const [results, setResults] = useState<Result[]>([])
  useEffect(() => {
    const timer = setInterval(() => setLeft(Math.max(0, endsAt - Date.now())), 500)
    return () => clearInterval(timer)
  }, [endsAt])

  return (
    <main>
      <div className="session-bar">
        <progress max={SESSION_MS} value={SESSION_MS - left} aria-label="Session progress" />
        <span>{left ? `${formatTime(Math.ceil(left / 1000) * 1000, 0)} left` : 'Last one'}</span>
        <button className="small" onClick={() => onEnd(results)}>
          End now
        </button>
      </div>
      <PracticeCard
        key={question.n}
        c={question.c}
        mode={question.mode}
        onAttempt={(a) => setResults((r) => [...r, { ...a, c: question.c, mode: question.mode }])}
        // The current case is always finished before the session ends.
        onDone={() => (Date.now() >= endsAt ? setTimeout(() => setLeft(-1)) : next())}
      />
      {left === -1 && <Finish onEnd={() => onEnd(results)} />}
    </main>
  )
}

/** Ends the session once the last answer has been counted. */
function Finish({ onEnd }: { onEnd: () => void }) {
  useEffect(onEnd)
  return null
}
