import { useEffect, useRef, useState } from 'react'
import { caseMoves, caseState, LEARNING_ORDER, STEP_NAMES, type Case } from './cases'
import { CasePicture } from './CasePicture'
import { applyMove, invertAlg, type State } from './cube'
import { casePainter, formatTime, holdText } from './display'
import { Tips } from './Learn'
import { Explain, Moves } from './MovePlayer'
import {
  addAttempt, attemptsOf, choicesFor, nextCase, start, streak, targetMs, type Attempt, type Mode,
} from './progress'
import { useStore } from './store'
import { useKeys } from './useKeys'

/** Milliseconds since `from`, updating on screen. */
export function useElapsed(from: number | null) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (from === null) return
    let frame = requestAnimationFrame(function loop() {
      setNow(performance.now())
      frame = requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(frame)
  }, [from])
  return from === null ? 0 : Math.max(0, now - from)
}

/** The algorithm, with an explanation of whichever move is hovered. */
function Answer({ c }: { c: Case }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const { settings } = useStore()
  const moves = caseMoves(c)
  return (
    <>
      <Moves moves={moves} onHover={setHovered} />
      {hovered !== null ? (
        <Explain move={moves[hovered]} />
      ) : (
        <Explain move={null}>
          <p>Hold: {holdText(c, settings)}</p>
          <p className="detail">Hover over a move to see what it means.</p>
        </Explain>
      )}
    </>
  )
}

function Picture({ c, state, name }: { c: Case; state: State; name?: string }) {
  const { settings } = useStore()
  return (
    <div className="big-picture">
      <CasePicture state={state} colourOf={casePainter(c, settings)} label={name ?? 'The case to work out'} />
    </div>
  )
}

function Intro({ c }: { c: Case }) {
  const { change } = useStore()
  const go = () => change((p) => start(p, c.id))
  useKeys((key) => key === 'space' && (go(), true))
  return (
    <div className="practice">
      <Picture c={c} state={caseState(c)} name={c.name} />
      <div>
        <p className="step">New case. {STEP_NAMES[c.step]}.</p>
        <h1>{c.name}</h1>
        <p className="lead">
          Try the algorithm on your cube a few times. <a href={`#/learn/${c.id}`}>Watch it move by move</a>
        </p>
        <Tips c={c} />
        <button className="primary" onClick={go}>
          I'm ready <kbd>space</kbd>
        </button>
      </div>
      <div className="wide">
        <Answer c={c} />
      </div>
    </div>
  )
}

function StreakLine({ c, mode }: { c: Case; mode: Mode }) {
  const { progress, settings } = useStore()
  const n = Math.min(settings.streak, streak(attemptsOf(progress, c.id, mode), targetMs(settings, mode)))
  return (
    <p className="hint">
      {n} of {settings.streak} in a row under {targetMs(settings, mode) / 1000} seconds
    </p>
  )
}

type CardProps = { c: Case; onAttempt: (a: Attempt) => void; onDone: () => void }

export function RecogniseCard({ c, onAttempt, onDone }: CardProps) {
  const { settings } = useStore()
  const [{ choices, state }] = useState(() => {
    // Turn the top layer by a random amount, so the case shows up from any side.
    let turned = caseState(c)
    for (let i = Math.floor(Math.random() * 4); i > 0; i--) turned = applyMove(turned, 'U')
    return { choices: choicesFor(c), state: turned }
  })
  const [shownAt] = useState(() => performance.now())
  const [answer, setAnswer] = useState<{ c: Case; ms: number } | null>(null)
  const elapsed = useElapsed(answer ? null : shownAt)
  const target = targetMs(settings, 'recognise')
  const right = answer?.c === c

  const choose = (picked: Case) => {
    if (answer) return
    const ms = performance.now() - shownAt
    setAnswer({ c: picked, ms })
    onAttempt({ at: Date.now(), ms: Math.round(ms), ok: picked === c })
  }

  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (!right) return
    const timer = setTimeout(() => done.current(), 1100)
    return () => clearTimeout(timer)
  }, [right])

  useKeys((key) => {
    if (key === 'space') {
      if (answer && !right) onDone()
      return true
    }
    const picked = choices[Number(key) - 1]
    if (picked) choose(picked)
    return Boolean(picked)
  })

  const ms = answer ? answer.ms : elapsed
  return (
    <div className="practice">
      <Picture c={c} state={state} />
      <div>
        <p className="step">{STEP_NAMES[c.step]}. It may be turned round.</p>
        <h1>Which case is this?</h1>
        <p className={`clock ${ms >= target ? 'over' : ''}`}>{formatTime(ms, 1)}</p>
        <div className="choices">
          {choices.map((x, i) => (
            <button
              key={x.id}
              disabled={Boolean(answer) && x !== c && x !== answer?.c}
              className={answer ? (x === c ? 'right' : x === answer.c ? 'wrong' : '') : ''}
              onClick={() => choose(x)}
            >
              <kbd>{i + 1}</kbd> {x.name}
              {answer && x === c && ' ✓'}
              {answer && x === answer.c && x !== c && ' ✗'}
            </button>
          ))}
        </div>
        <div className="feedback" aria-live="polite">
          {answer && (
            <>
              <p>
                {right
                  ? answer.ms < target
                    ? 'Right!'
                    : `Right, but slower than ${target / 1000} seconds.`
                  : `This one is ${c.name}. You'd hold it: ${holdText(c, settings).toLowerCase()}.`}
              </p>
              <StreakLine c={c} mode="recognise" />
              {!right && (
                <button className="primary" onClick={onDone}>
                  Next <kbd>space</kbd>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function RecallCard({ c, onAttempt, onDone }: CardProps) {
  const { settings } = useStore()
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [result, setResult] = useState<{ ms: number; at: number; gaveUp: boolean } | null>(null)
  const [setup, setSetup] = useState(false)
  const elapsed = useElapsed(result ? null : startedAt)
  const target = targetMs(settings, 'recall')

  const finish = (gaveUp: boolean) => {
    const now = performance.now()
    setResult({ ms: startedAt === null ? 0 : now - startedAt, at: now, gaveUp })
  }
  const mark = (ok: boolean) => {
    if (!result) return
    onAttempt({ at: Date.now(), ms: Math.round(result.ms), ok })
    onDone()
  }
  const main = () => {
    if (startedAt === null && !result) setStartedAt(performance.now())
    else if (!result) finish(false)
    // Ignore a bounce of the space bar straight after stopping the clock.
    else if (performance.now() - result.at > 600) mark(!result.gaveUp)
  }
  useKeys((key) => {
    if (key === 'space') main()
    else if (key === 'x' && result) mark(false)
    else if (key === 'escape' && !result) finish(true)
    else return false
    return true
  })

  return (
    <div className="practice">
      <Picture c={c} state={caseState(c)} />
      <div>
        <p className="step">
          {STEP_NAMES[c.step]}
          {result && `. ${c.name}`}
        </p>
        <h1>{!result ? 'Do the algorithm on your cube' : result.gaveUp ? 'Here it is' : 'Did you get it right?'}</h1>
        <p className={`clock ${(result?.ms ?? elapsed) >= target ? 'over' : ''}`}>
          {formatTime(result ? result.ms : elapsed, 1)}
        </p>
        <div className="row">
          {!result ? (
            <>
              <button className="primary" onClick={main}>
                {startedAt === null ? 'Start' : 'Stop'} <kbd>space</kbd>
              </button>
              <button onClick={() => finish(true)}>
                I don't remember <kbd>esc</kbd>
              </button>
            </>
          ) : result.gaveUp ? (
            <button className="primary" onClick={() => mark(false)}>
              Next <kbd>space</kbd>
            </button>
          ) : (
            <>
              <button className="primary" onClick={() => mark(true)}>
                Right <kbd>space</kbd>
              </button>
              <button onClick={() => mark(false)}>
                Wrong <kbd>X</kbd>
              </button>
            </>
          )}
        </div>
        {result ? (
          <Tips c={c} />
        ) : (
          startedAt === null && (
            <div className="setup-help">
              {setup ? (
                <p>
                  From solved, {settings.faces.U} on top: <b>{invertAlg(caseMoves(c)).join(' ')}</b>
                </p>
              ) : (
                <button className="link" onClick={() => setSetup(true)}>
                  Show set-up moves
                </button>
              )}
              <p className="hint">These are the answer backwards, so they are a bit of a hint.</p>
            </div>
          )
        )}
      </div>
      {result && (
        <div className="wide">
          <Answer c={c} />
        </div>
      )}
    </div>
  )
}

/** Show one case in one mode, introducing it first if it's new. Saves the attempt. */
export function PracticeCard({ c, mode, onAttempt, onDone }: Omit<CardProps, 'onAttempt'> & {
  mode: Mode
  onAttempt?: (a: Attempt) => void
}) {
  const { progress, change } = useStore()
  if (!progress.started.includes(c.id)) return <Intro c={c} />
  const save = (a: Attempt) => {
    change((p) => addAttempt(p, c.id, mode, a))
    onAttempt?.(a)
  }
  const Card = mode === 'recognise' ? RecogniseCard : RecallCard
  return <Card c={c} onAttempt={save} onDone={onDone} />
}

/** How many questions to leave between new cases. */
const NEW_GAP = 6

/** Chooses one case after another, bringing back the weak ones more often. */
export function useQuestions(modeAt: (n: number) => Mode) {
  const { progress, settings } = useStore()
  const make = (n: number, last: string | null, sinceNew: number) => {
    const c = nextCase(progress, modeAt(n), settings, last, sinceNew >= NEW_GAP)
    const isNew = !progress.started.includes(c.id)
    // A new case is always tried on the real cube first.
    return { n, c, mode: isNew ? ('recall' as Mode) : modeAt(n), sinceNew: isNew ? 0 : sinceNew + 1 }
  }
  const [question, setQuestion] = useState(() => make(0, null, NEW_GAP))
  // Choose after the answer has been saved, so it counts towards the choice.
  const choose = useRef(() => {})
  choose.current = () => setQuestion(make(question.n + 1, question.c.id, question.sinceNew))
  return [question, () => setTimeout(() => choose.current())] as const
}

export function PracticePage({ mode }: { mode: Mode }) {
  const [question, next] = useQuestions(() => mode)
  const { progress, change } = useStore()
  const upcoming = LEARNING_ORDER.find((c) => !progress.started.includes(c.id) && c !== question.c)
  return (
    <main>
      <PracticeCard key={question.n} c={question.c} mode={question.mode} onDone={next} />
      <footer className="practice-foot">
        <span className="hint">In practice:</span>
        {LEARNING_ORDER.filter((c) => progress.started.includes(c.id)).length} of 16
        {upcoming && (
          <button className="small" onClick={() => change((p) => start(p, upcoming.id))}>
            Skip ahead: add {upcoming.name}
          </button>
        )}
      </footer>
    </main>
  )
}
