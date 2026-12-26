import { useMemo } from 'react'
import {
  caseMoves, caseState, CASES, FIRST_CASES, isPll, LEARNING_ORDER, PLL_TIP, STEP_GOALS, STEP_NAMES, STEP_RESULTS,
  type Case,
} from './cases'
import { CasePicture } from './CasePicture'
import { casePainter, holdText } from './display'
import { MovePlayer } from './MovePlayer'
import { start, statusOf, type Status } from './progress'
import { useStore } from './store'

const STATUS_NAMES: Record<Status, string> = { new: 'New', learning: 'Learning', known: '✓ Known' }

export function StatusBadge({ id }: { id: string }) {
  const { progress, settings } = useStore()
  const status = statusOf(progress, id, settings)
  return <span className={`badge ${status}`}>{STATUS_NAMES[status]}</span>
}

export function CaseList() {
  const { settings } = useStore()
  const group = (title: string, cases: Case[]) => (
    <section>
      <h2>{title}</h2>
      <ul className="grid">
        {cases.map((c) => (
          <li key={c.id}>
            <a className="card" href={`#/learn/${c.id}`}>
              <CasePicture state={caseState(c)} colourOf={casePainter(c, settings)} label="" />
              <strong>{c.name}</strong>
              <span>{STEP_NAMES[c.step]}</span>
              <StatusBadge id={c.id} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <main>
      <h1>Learn</h1>
      <p className="lead">
        Pick a case. They are in the order to learn them. Each picture looks down on the top of the cube, with the
        front at the bottom.
      </p>
      {group('Start with these', LEARNING_ORDER.slice(0, FIRST_CASES))}
      {group('Then the rest', LEARNING_ORDER.slice(FIRST_CASES))}
    </main>
  )
}

export function LearnCase({ id }: { id: string }) {
  const c = CASES.find((x) => x.id === id)
  if (!c) {
    return (
      <main>
        <h1>That case doesn't exist</h1>
        <a href="#/learn">See all 16 cases</a>
      </main>
    )
  }
  return <LearnCaseView key={id} c={c} />
}

export const Tips = ({ c }: { c: Case }) =>
  isPll(c) ? (
    <div className="tips">
      {c.tip && <p>{c.tip}</p>}
      <p>{PLL_TIP}</p>
    </div>
  ) : null

function LearnCaseView({ c }: { c: Case }) {
  const { settings, update, progress, change } = useStore()
  const moves = useMemo(() => caseMoves(c), [c])
  const from = useMemo(() => caseState(c), [c])
  const colourOf = casePainter(c, settings)
  const place = LEARNING_ORDER.indexOf(c)
  const previous = LEARNING_ORDER[place - 1]
  const next = LEARNING_ORDER[place + 1]
  const hold = holdText(c, settings)

  return (
    <main>
      <nav className="crumbs">
        <a href="#/learn">All cases</a>
        <span>
          {previous && <a href={`#/learn/${previous.id}`}>← {previous.name}</a>}
          {next && <a href={`#/learn/${next.id}`}>{next.name} →</a>}
        </span>
      </nav>
      <MovePlayer
        from={from}
        moves={moves}
        colourOf={colourOf}
        done={
          <>
            <p>Done</p>
            <p className="detail">
              {STEP_RESULTS[c.step].replace('yellow', settings.faces.U)} Press space to start again.
            </p>
          </>
        }
      >
        <header className="case-head">
          <div className="picture-wrap">
            <CasePicture state={from} colourOf={colourOf} label={`${c.name} from above. ${hold}.`} />
            <span className="hint">front, facing you</span>
          </div>
          <div>
            <p className="step">
              {STEP_NAMES[c.step]}. {STEP_GOALS[c.step].replace('yellow', settings.faces.U)}
            </p>
            <div className="title">
              <h1>{c.name}</h1>
              <StatusBadge id={c.id} />
              {!progress.started.includes(c.id) && (
                <button className="small" onClick={() => change((p) => start(p, c.id))}>
                  Add to my practice
                </button>
              )}
            </div>
            <p className="hold">
              <b>Hold:</b> {hold}
            </p>
            <Tips c={c} />
            <label className="check">
              <input type="checkbox" checked={settings.showAll} onChange={(e) => update({ showAll: e.target.checked })} />
              Show all stickers
            </label>
            {!settings.showAll && c.step !== 'pll-edges' && (
              <span className="hint">
                {c.step === 'pll-corners'
                  ? 'Grey stickers don’t matter yet'
                  : `Grey stickers aren’t ${settings.faces.U}, or don’t matter yet`}
              </span>
            )}
          </div>
        </header>
      </MovePlayer>
    </main>
  )
}
