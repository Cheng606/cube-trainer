import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { cssRotation } from './css3d'
import { FACES, getTurn, isInTurn, NORMALS, POSITIONS, slotAt, type Face, type State } from './cube'

const FACE_TRANSFORM: Record<Face, string> = {
  F: '',
  B: 'rotateY(180deg)',
  R: 'rotateY(90deg)',
  L: 'rotateY(-90deg)',
  U: 'rotateX(90deg)',
  D: 'rotateX(-90deg)',
}
const START_VIEW = { pitch: -30, yaw: -32 }
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)

type Props = {
  state: State
  turning: { move: string; t: number } | null
  colourOf: (sticker: number) => string
  /** Smaller, and can't be dragged. */
  compact?: boolean
  hint?: string
}

export function Cube3D({ state, turning, colourOf, compact, hint }: Props) {
  const [view, setView] = useState(START_VIEW)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const turn = turning && getTurn(turning.move)
  const rotation = turn && cssRotation(turn.axis, turn.quarters)
  const turnCss = turning && rotation ? `${rotation.fn}(${rotation.degrees * ease(turning.t)}deg) ` : ''

  const onMove = (e: PointerEvent) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    const dy = e.clientY - drag.current.y
    drag.current = { x: e.clientX, y: e.clientY }
    setView((v) => ({
      yaw: v.yaw + dx * 0.5,
      pitch: Math.max(-90, Math.min(90, v.pitch - dy * 0.5)),
    }))
  }
  const moved = view.pitch !== START_VIEW.pitch || view.yaw !== START_VIEW.yaw

  return (
    <div className={compact ? 'cube3d compact' : 'cube3d'}>
      <div
        className="stage"
        role="img"
        aria-label={compact ? 'Turning cube' : 'Animated cube. Drag to look at it from another angle.'}
        onPointerDown={(e) => {
          if (compact) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className="scene" style={{ transform: `rotateX(${view.pitch}deg) rotateY(${view.yaw}deg)` }}>
          {POSITIONS.map((pos) => {
            const [x, y, z] = pos
            const spin = turn && isInTurn(pos, turn) ? turnCss : ''
            const style = {
              transform: `${spin}translate3d(calc(${x} * var(--s)), calc(${-y} * var(--s)), calc(${z} * var(--s)))`,
            }
            return (
              <div key={pos.join()} className="cubie" style={style}>
                {FACES.map((face) => {
                  const outside = pos.some((n, i) => n !== 0 && n === NORMALS[face][i])
                  const faceStyle: CSSProperties = {
                    transform: `${FACE_TRANSFORM[face]} translateZ(calc(var(--s) / 2))`,
                  }
                  return (
                    <div key={face} className="plastic" style={faceStyle}>
                      {outside && <i style={{ background: colourOf(state[slotAt(pos, face)]) }} />}
                    </div>
                  )
                })}
              </div>
            )
          })}
          <div className="front-label">FRONT</div>
        </div>
      </div>
      {!compact && <p className="hint">
        {moved ? (
          <button className="link" onClick={() => setView(START_VIEW)}>
            Reset the view
          </button>
        ) : (
          hint ?? 'Drag the cube to see the other sides'
        )}
      </p>}
    </div>
  )
}
