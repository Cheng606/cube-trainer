import { useEffect, useMemo, useState } from 'react'
import {
  caseMoves, caseState, CASES, FIRST_CASES, isPll, LEARNING_ORDER, paint, PLL_TIP, STEP_GOALS, STEP_NAMES,
  STEP_RESULTS,
  type Case,
} from './cases'
import { CasePicture } from './CasePicture'
import { applyMove, invertMove } from './cube'
import { Cube3D } from './Cube3D'
import { explainMove } from './notation'
import { usePlayer } from './player'
import { SPEEDS, type Settings } from './settings'

export const GREY = '#9ba1a8'

const painter = (c: Case, s: Settings) => (sticker: number) => {
  const face = paint(c.step, sticker, s.showAll)
  return face ? s.shades[s.faces[face]] : GREY
}

function holdText(c: Case, s: Settings) {
  const hold = c.hold === 'any' ? 'any way round' : c.hold.replace(/yellow/g, s.faces.U)
  return hold[0].toUpperCase() + hold.slice(1)
}

export function CaseList({ settings }: { settings: Settings }) {
  const group = (title: string, cases: Case[]) => (
    <section>
      <h2>{title}</h2>
      <ul className="grid">
        {cases.map((c) => (
          <li key={c.id}>
            <a className="card" href={`#/learn/${c.id}`}>
              <CasePicture state={caseState(c)} colourOf={painter(c, settings)} label="" />
              <strong>{c.name}</strong>
              <span>{STEP_NAMES[c.step]}</span>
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

type Props = { settings: Settings; update: (s: Partial<Settings>) => void }

export function LearnCase({ id, settings, update }: Props & { id: string }) {
  const c = CASES.find((x) => x.id === id)
  if (!c) {
    return (
      <main>
        <h1>That case doesn't exist</h1>
        <a href="#/learn">See all 16 cases</a>
      </main>
    )
  }
  return <LearnCaseView key={id} c={c} settings={settings} update={update} />
}

function LearnCaseView({ c, settings, update }: Props & { c: Case }) {
  const moves = useMemo(() => caseMoves(c), [c])
  const states = useMemo(() => {
    const list = [caseState(c)]
    for (const m of moves) list.push(applyMove(list[list.length - 1], m))
    return list
  }, [c, moves])
  const [player, dispatch] = usePlayer(moves, settings.msPerTurn)
  const [hovered, setHovered] = useState<number | null>(null)
  const { index, anim } = player

  const turning = anim && {
    move: anim.dir === 1 ? moves[index] : invertMove(moves[index - 1]),
    t: anim.t,
  }
  // The move being done now, or the next one to do.
  const current = anim?.dir === -1 ? index - 1 : index
  const finished = index === moves.length && !anim
  const explained = hovered !== null ? moves[hovered] : turning ? turning.move : moves[index]
  const explanation = explained ? explainMove(explained) : null

  const main = () => (finished ? dispatch({ type: 'jump', index: 0 }) : dispatch({ type: 'step', dir: 1 }))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest('input, select, textarea')) return
      // Someone moving around with Tab expects space to press the focused button.
      if (e.key === ' ' && el.closest('button, a')) return
      if (e.key === ' ') {
        if (!e.repeat) main()
      } else if (e.key === 'ArrowRight') dispatch({ type: 'step', dir: 1 })
      else if (e.key === 'ArrowLeft') dispatch({ type: 'step', dir: -1 })
      else if (e.key === 'p' || e.key === 'P') dispatch({ type: 'toggle' })
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const colourOf = painter(c, settings)
  const place = LEARNING_ORDER.indexOf(c)
  const previous = LEARNING_ORDER[place - 1]
  const next = LEARNING_ORDER[place + 1]
  const upcoming = moves[anim?.dir === 1 ? index + 1 : index]
  const undo = index > 0 ? invertMove(moves[index - 1]) : null
  const hold = holdText(c, settings)

  return (
    <main className="learn">
      <nav className="crumbs">
        <a href="#/learn">All cases</a>
        <span>
          {previous && <a href={`#/learn/${previous.id}`}>← {previous.name}</a>}
          {next && <a href={`#/learn/${next.id}`}>{next.name} →</a>}
        </span>
      </nav>

      <header className="case-head">
        <div className="picture-wrap">
          <CasePicture state={states[0]} colourOf={colourOf} label={`${c.name} from above. ${hold}.`} />
          <span className="hint">front, facing you</span>
        </div>
        <div>
          <p className="step">
            {STEP_NAMES[c.step]}. {STEP_GOALS[c.step].replace('yellow', settings.faces.U)}
          </p>
          <h1>{c.name}</h1>
          <p className="hold">
            <b>Hold:</b> {hold}
          </p>
          {isPll(c) && (
            <div className="tips">
              {c.tip && <p>{c.tip}</p>}
              <p>{PLL_TIP}</p>
            </div>
          )}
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

      <ol className={moves.length > 14 ? 'alg long' : 'alg'} aria-label="Algorithm" onMouseLeave={() => setHovered(null)}>
        {moves.map((m, i) => (
          <li key={i}>
            <button
              className={i === current ? 'now' : i < index ? 'done' : ''}
              aria-current={i === current ? 'step' : undefined}
              aria-label={`Move ${i + 1}: ${m}. ${explainMove(m).action}`}
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              onClick={() => dispatch({ type: 'jump', index: i })}
            >
              {m}
            </button>
          </li>
        ))}
      </ol>

      <div className="explain">
        {explanation ? (
          <>
            <b>{explained}</b>
            <div>
              <p>{explanation.action}</p>
              <p className="detail">{explanation.detail}</p>
            </div>
          </>
        ) : (
          <div>
            <p>Done</p>
            <p className="detail">
              {STEP_RESULTS[c.step].replace('yellow', settings.faces.U)} Press space to start again.
            </p>
          </div>
        )}
      </div>

      <Cube3D state={states[index]} turning={turning} colourOf={colourOf} />

      <div className="controls">
        <button onClick={() => dispatch({ type: 'jump', index: 0 })} disabled={index === 0 && !anim}>
          Start
        </button>
        <button onClick={() => dispatch({ type: 'step', dir: -1 })} disabled={!undo && !anim}>
          ← Back{undo && !anim ? ` (${undo})` : ''}
        </button>
        <button className="primary" onClick={main}>
          {finished ? 'Start again' : `Next${upcoming ? ` (${upcoming})` : ''} →`}
          <kbd>space</kbd>
        </button>
        <button onClick={() => dispatch({ type: 'toggle' })}>{player.playing ? 'Pause' : 'Play all'}</button>
        <button onClick={() => dispatch({ type: 'jump', index: moves.length })} disabled={finished}>
          End
        </button>
      </div>

      <div className="speeds" role="group" aria-label="Speed">
        <span>Speed</span>
        {SPEEDS.map((s) => (
          <button key={s.ms} aria-pressed={settings.msPerTurn === s.ms} onClick={() => update({ msPerTurn: s.ms })}>
            {s.name}
          </button>
        ))}
      </div>
      <p className="hint keys">Keys: space or → next move, ← back, P play or pause</p>
    </main>
  )
}
