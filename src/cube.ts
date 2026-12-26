// Cube simulator. Every picture, animation and set-up in the app comes from here.
//
// Coordinates: x points right, y points up, z points towards you.
// A "slot" is a place a sticker can be: a cubie position plus the way it faces.
// The state says, for each slot, which sticker is there, naming the sticker by
// the slot it occupies on a solved cube. That lets us follow individual pieces.

export type Face = 'U' | 'D' | 'L' | 'R' | 'F' | 'B'
export type Axis = 'x' | 'y' | 'z'
export type Vec = readonly [number, number, number]
export type Slot = { index: number; pos: Vec; normal: Vec; face: Face }
export type State = readonly number[]

export const FACES: Face[] = ['U', 'D', 'L', 'R', 'F', 'B']

export const NORMALS: Record<Face, Vec> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  R: [1, 0, 0],
  L: [-1, 0, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
}

const RANGE = [-1, 0, 1]
const AXIS_INDEX: Record<Axis, number> = { x: 0, y: 1, z: 2 }

export const POSITIONS: Vec[] = RANGE.flatMap((x) =>
  RANGE.flatMap((y) => RANGE.map((z): Vec => [x, y, z])),
).filter((p) => p.some((n) => n !== 0))

const key = (pos: Vec, normal: Vec) => `${pos.join()}|${normal.join()}`

export const SLOTS: Slot[] = POSITIONS.flatMap((pos) =>
  FACES.filter((f) => pos.reduce((sum, n, i) => sum + n * NORMALS[f][i], 0) === 1).map((face) => ({
    pos,
    normal: NORMALS[face],
    face,
  })),
).map((s, index) => ({ ...s, index }))

const SLOT_INDEX = new Map(SLOTS.map((s) => [key(s.pos, s.normal), s.index]))

export function slotAt(pos: Vec, face: Face): number {
  const i = SLOT_INDEX.get(key(pos, NORMALS[face]))
  if (i === undefined) throw new Error(`No ${face} sticker at ${pos.join()}`)
  return i
}

/** Rotate by quarter turns about an axis, anticlockwise when the axis points at you. */
export function rotate([x, y, z]: Vec, axis: Axis, quarters: number): Vec {
  let v: Vec = [x, y, z]
  for (let i = 0; i < ((quarters % 4) + 4) % 4; i++) {
    const [a, b, c] = v
    // `0 - n` rather than `-n` avoids negative zero.
    v = axis === 'x' ? [a, 0 - c, b] : axis === 'y' ? [c, b, 0 - a] : [0 - b, a, c]
  }
  return v
}

type Turn = { axis: Axis; layers: readonly number[]; quarters: number }

// One plain (clockwise) turn of each letter. M follows L, E follows D, S follows F.
const TURNS: Record<string, Turn> = {
  U: { axis: 'y', layers: [1], quarters: -1 },
  D: { axis: 'y', layers: [-1], quarters: 1 },
  R: { axis: 'x', layers: [1], quarters: -1 },
  L: { axis: 'x', layers: [-1], quarters: 1 },
  F: { axis: 'z', layers: [1], quarters: -1 },
  B: { axis: 'z', layers: [-1], quarters: 1 },
  M: { axis: 'x', layers: [0], quarters: 1 },
  E: { axis: 'y', layers: [0], quarters: 1 },
  S: { axis: 'z', layers: [0], quarters: -1 },
  u: { axis: 'y', layers: [0, 1], quarters: -1 },
  d: { axis: 'y', layers: [-1, 0], quarters: 1 },
  r: { axis: 'x', layers: [0, 1], quarters: -1 },
  l: { axis: 'x', layers: [-1, 0], quarters: 1 },
  f: { axis: 'z', layers: [0, 1], quarters: -1 },
  b: { axis: 'z', layers: [-1, 0], quarters: 1 },
}

export type Suffix = '' | "'" | '2'

export function parseMove(move: string): { letter: string; suffix: Suffix } {
  const m = /^([UDLRFBMESudlrfb])(['2]?)$/.exec(move)
  if (!m) throw new Error(`Unknown move "${move}"`)
  return { letter: m[1], suffix: m[2] as Suffix }
}

export function getTurn(move: string): Turn {
  const { letter, suffix } = parseMove(move)
  const base = TURNS[letter]
  return { ...base, quarters: base.quarters * (suffix === '2' ? 2 : suffix === "'" ? -1 : 1) }
}

export const isInTurn = (pos: Vec, turn: Turn) => turn.layers.includes(pos[AXIS_INDEX[turn.axis]])

export const SOLVED: State = SLOTS.map((s) => s.index)

export function applyMove(state: State, move: string): State {
  const turn = getTurn(move)
  const next = [...state]
  for (const s of SLOTS) {
    if (!isInTurn(s.pos, turn)) continue
    const to = key(rotate(s.pos, turn.axis, turn.quarters), rotate(s.normal, turn.axis, turn.quarters))
    next[SLOT_INDEX.get(to)!] = state[s.index]
  }
  return next
}

export const parseAlg = (alg: string): string[] => alg.trim().split(/\s+/).filter(Boolean)

export const applyAlg = (state: State, alg: string | string[]): State =>
  (typeof alg === 'string' ? parseAlg(alg) : alg).reduce(applyMove, state)

export function invertMove(move: string): string {
  const { letter, suffix } = parseMove(move)
  return letter + (suffix === '2' ? '2' : suffix === "'" ? '' : "'")
}

export const invertAlg = (moves: string[]): string[] => [...moves].reverse().map(invertMove)

/** Solved means every face is a single colour (compared with its own centre). */
export const isSolved = (state: State) => SLOTS.every((s) => SLOTS[state[s.index]].face === s.face)
