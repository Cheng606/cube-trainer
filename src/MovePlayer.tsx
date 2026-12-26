import { useMemo, useState, type ReactNode } from 'react'
import { applyMove, invertMove, type State } from './cube'
import { Cube3D } from './Cube3D'
import { explainMove } from './notation'
import { usePlayer } from './player'
import { SPEEDS } from './settings'
import { useStore } from './store'
import { useKeys } from './useKeys'

/** A row of big moves. Hovering or focusing one reports it, so it can be explained. */
export function Moves({ moves, current, onHover, onPick }: {
  moves: string[]
  current?: number
  onHover: (i: number | null) => void
  onPick?: (i: number) => void
}) {
  return (
    <ol className={moves.length > 14 ? 'alg long' : 'alg'} aria-label="Moves" onMouseLeave={() => onHover(null)}>
      {moves.map((m, i) => (
        <li key={i}>
          <button
            className={i === current ? 'now' : current !== undefined && i < current ? 'done' : ''}
            aria-current={i === current ? 'step' : undefined}
            aria-label={`Move ${i + 1}: ${m}. ${explainMove(m).action}`}
            onMouseEnter={() => onHover(i)}
            onFocus={() => onHover(i)}
            onBlur={() => onHover(null)}
            onClick={() => onPick?.(i)}
          >
            {m}
          </button>
        </li>
      ))}
    </ol>
  )
}

export function Explain({ move, children }: { move: string | null; children?: ReactNode }) {
  const text = move ? explainMove(move) : null
  return (
    <div className="explain">
      {text ? (
        <>
          <b>{move}</b>
          <div>
            <p>{text.action}</p>
            <p className="detail">{text.detail}</p>
          </div>
        </>
      ) : (
        <div>{children}</div>
      )}
    </div>
  )
}

type Props = {
  from: State
  moves: string[]
  colourOf: (sticker: number) => string
  /** Shown once every move is done. */
  done: ReactNode
  /** The part beside the animated cube. */
  children: ReactNode
}

/** An algorithm you can step through, next to an animated cube. */
export function MovePlayer({ from, moves, colourOf, done, children }: Props) {
  const { settings, update } = useStore()
  const states = useMemo(() => {
    const list = [from]
    for (const m of moves) list.push(applyMove(list[list.length - 1], m))
    return list
  }, [from, moves])
  const [player, dispatch] = usePlayer(moves, settings.msPerTurn)
  const [hovered, setHovered] = useState<number | null>(null)
  const { index, anim } = player

  const turning = anim && { move: anim.dir === 1 ? moves[index] : invertMove(moves[index - 1]), t: anim.t }
  // The move being done now, or the next one to do.
  const current = anim?.dir === -1 ? index - 1 : index
  const finished = index === moves.length && !anim
  const explained = hovered !== null ? moves[hovered] : turning ? turning.move : (moves[index] ?? null)
  const upcoming = moves[anim?.dir === 1 ? index + 1 : index]
  const undo = index > 0 ? invertMove(moves[index - 1]) : null

  const main = () => (finished ? dispatch({ type: 'jump', index: 0 }) : dispatch({ type: 'step', dir: 1 }))
  useKeys((key) => {
    if (key === 'space') main()
    else if (key === 'arrowright') dispatch({ type: 'step', dir: 1 })
    else if (key === 'arrowleft') dispatch({ type: 'step', dir: -1 })
    else if (key === 'p') dispatch({ type: 'toggle' })
    else return false
    return true
  })

  return (
    <div className="learn">
      {children}
      <Cube3D state={states[index]} turning={turning} colourOf={colourOf} />
      <Moves moves={moves} current={current} onHover={setHovered} onPick={(i) => dispatch({ type: 'jump', index: i })} />
      <Explain move={explained}>{done}</Explain>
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
    </div>
  )
}
