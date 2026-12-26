import { useEffect, useReducer } from 'react'

/** `index` moves have been done. While `anim` is set, the next or previous one is turning. */
export type PlayerState = { length: number; index: number; anim: { dir: 1 | -1; t: number } | null; playing: boolean }
export type PlayerAction =
  | { type: 'step'; dir: 1 | -1 }
  | { type: 'jump'; index: number }
  | { type: 'toggle' }
  | { type: 'tick'; amount: number }

const settle = (s: PlayerState): PlayerState =>
  s.anim ? { ...s, index: s.index + s.anim.dir, anim: null } : s

const canGo = (s: PlayerState, dir: 1 | -1) => (dir === 1 ? s.index < s.length : s.index > 0)

export function playerReducer(s: PlayerState, a: PlayerAction): PlayerState {
  switch (a.type) {
    case 'step': {
      // Pressing again mid-turn finishes that turn at once, so no press is lost.
      const done = { ...settle(s), playing: false }
      return canGo(done, a.dir) ? { ...done, anim: { dir: a.dir, t: 0 } } : done
    }
    case 'jump':
      return { ...s, index: Math.min(s.length, Math.max(0, a.index)), anim: null, playing: false }
    case 'toggle': {
      if (s.playing) return { ...s, playing: false } // the current turn still finishes
      const done = settle(s)
      const from = canGo(done, 1) ? done : { ...done, index: 0 }
      return { ...from, playing: true, anim: { dir: 1, t: 0 } }
    }
    case 'tick': {
      if (!s.anim) return s
      const t = s.anim.t + a.amount
      if (t < 1) return { ...s, anim: { ...s.anim, t } }
      const done = settle(s)
      if (!done.playing) return done
      return canGo(done, 1) ? { ...done, anim: { dir: 1, t: 0 } } : { ...done, playing: false }
    }
  }
}

export function usePlayer(moves: string[], msPerTurn: number) {
  const [state, dispatch] = useReducer(playerReducer, {
    length: moves.length,
    index: 0,
    anim: null,
    playing: false,
  })
  const active = state.anim !== null
  const turning = state.anim && moves[state.anim.dir === 1 ? state.index : state.index - 1]
  const duration = turning?.endsWith('2') ? msPerTurn * 1.5 : msPerTurn

  useEffect(() => {
    if (!active) return
    let last = performance.now()
    let frame = requestAnimationFrame(function loop(now) {
      dispatch({ type: 'tick', amount: Math.max(0, now - last) / duration })
      last = now
      frame = requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(frame)
  }, [active, duration])

  return [state, dispatch] as const
}
