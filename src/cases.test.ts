import { describe, expect, it } from 'vitest'
import {
  CASES, caseMoves, caseState, LEARNING_ORDER, stickerMatters, type Step,
} from './cases'
import { applyAlg, applyMove, isSolved, SLOTS, SOLVED, type Face, type State } from './cube'
import { explainMove } from './notation'
import { pictureOf } from './picture'

const get = (id: string) => CASES.find((c) => c.id === id)!

/** Read the generated picture the way a person would: a grid of colours per side. */
function read(state: State) {
  const picture = pictureOf(state)
  const at = (face: Face, x: number, z: number) =>
    SLOTS[picture.find((s) => s.face === face && s.pos[0] === x && s.pos[2] === z)!.sticker].face
  const spots = { BL: [-1, -1], B: [0, -1], BR: [1, -1], L: [-1, 0], R: [1, 0], FL: [-1, 1], F: [0, 1], FR: [1, 1] } as const
  type Spot = keyof typeof spots
  /** Which way the yellow sticker faces at a spot. */
  const yellow = (spot: Spot): string => {
    const [x, z] = spots[spot]
    const faces: Face[] = ['U', ...([...spot] as Face[])]
    return faces.find((f) => at(f, x, z) === 'U')!
  }
  /** The three colours along one side, left to right in the picture (or back to front). */
  const side = (f: Face) =>
    [-1, 0, 1].map((a) => (f === 'F' || f === 'B' ? at(f, a, f === 'F' ? 1 : -1) : at(f, f === 'R' ? 1 : -1, a)))
  return { yellow, side }
}
const yellows = (id: string, spots: string[]) => {
  const { yellow } = read(caseState(get(id)))
  return spots.map((s) => yellow(s as 'BL')).join(' ')
}
const EDGES = ['B', 'L', 'R', 'F']
const CORNERS = ['BL', 'BR', 'FL', 'FR']

describe('all 16 cases', () => {
  it('has 16, and the learning order uses each once', () => {
    expect(CASES.map((c) => c.number)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1))
    expect(new Set(LEARNING_ORDER).size).toBe(16)
  })

  it.each(CASES)('$number $name: the algorithm solves the generated case', (c) => {
    const state = caseState(c)
    expect(isSolved(state)).toBe(false)
    expect(applyAlg(state, caseMoves(c))).toEqual(SOLVED)
  })

  it.each(CASES)('$number $name: leaves the first two layers and centres alone', (c) => {
    const state = caseState(c)
    for (const s of SLOTS) if (s.pos[1] < 1 || s.pos.filter(Boolean).length === 1) expect(state[s.index]).toBe(s.index)
  })

  it.each(CASES)('$number $name: only has the problems its step is meant to fix', (c) => {
    const { yellow } = read(caseState(c))
    const up = (spots: string[]) => spots.every((s) => yellow(s as 'BL') === 'U')
    expect(up(EDGES)).toBe(c.step !== 'oll-edges')
    if (c.step === 'oll-corners') expect(up(CORNERS)).toBe(false)
    if (c.step.startsWith('pll')) expect(up(CORNERS)).toBe(true)
  })

  it('can explain every move', () => {
    for (const c of CASES) for (const m of caseMoves(c)) expect(explainMove(m).action).toBeTruthy()
  })
})

// Each expectation is the hold description, turned into what the picture must show.
describe('hold descriptions match the generated pictures', () => {
  it('Line: runs left to right', () => expect(yellows('line', EDGES)).toBe('B U U F'))
  it('L shape: yellow edges at back and left', () => expect(yellows('l-shape', EDGES)).toBe('U U R F'))
  it('Dot: no yellow edges, so any hold works', () => expect(yellows('dot', EDGES)).toBe('B L R F'))

  // Order: back left, back right, front left, front right.
  it('Sune: yellow at front left; front right has yellow facing me', () =>
    expect(yellows('sune', CORNERS)).toBe('B R U F'))
  it('Antisune: yellow at back right; front left has yellow facing me', () =>
    expect(yellows('antisune', CORNERS)).toBe('L U F R'))
  it('H: yellow pairs facing left and right', () => expect(yellows('h', CORNERS)).toBe('L R L R'))
  it('Pi: one yellow pair, facing left', () => expect(yellows('pi', CORNERS)).toBe('L B L F'))
  it('Headlights: two yellow at back, other two facing me', () => expect(yellows('headlights', CORNERS)).toBe('U U F F'))
  it('T: two yellow on the right, others facing front and back', () => expect(yellows('t', CORNERS)).toBe('B U F U'))
  it('Bowtie: yellow at front left and back right; front right faces me', () =>
    expect(yellows('bowtie', CORNERS)).toBe('L U U F'))

  it('T perm: matching corners on the left, and only there', () => {
    const { side } = read(caseState(get('t-perm')))
    const matching = (['F', 'R', 'B', 'L'] as Face[]).filter((f) => side(f)[0] === side(f)[2])
    expect(matching).toEqual(['L'])
  })
  it('Y perm: no side has matching corners, so any hold works', () => {
    const { side } = read(caseState(get('y-perm')))
    for (const f of ['F', 'R', 'B', 'L'] as Face[]) expect(side(f)[0]).not.toBe(side(f)[2])
  })
  it.each([['ua', 'R'], ['ub', 'L']])('%s: solved side at back, front edge belongs on %s', (id, where) => {
    const { side } = read(caseState(get(id)))
    expect(side('B')).toEqual(['B', 'B', 'B'])
    expect(side('F')).toEqual(['F', where, 'F'])
  })
  it('H perm: every edge belongs opposite, so any hold works', () => {
    const { side } = read(caseState(get('h-perm')))
    expect(['F', 'R', 'B', 'L'].map((f) => side(f as Face).join(''))).toEqual(['FBF', 'RLR', 'BFB', 'LRL'])
  })
  it('Z perm: front swaps with left and back with right, going by the corners', () => {
    const { side } = read(caseState(get('z-perm')))
    const corners = (f: Face) => side(f)[0]
    for (const [a, b] of [['F', 'L'], ['L', 'F'], ['B', 'R'], ['R', 'B']] as Face[][]) {
      expect(side(a)[2]).toBe(corners(a))
      expect(side(a)[1]).toBe(corners(b))
    }
  })
  it('Z perm tip: with corners lined up first, exactly one quarter turn of the top is left', () => {
    // Swap front/left and back/right with corners already matching the centres.
    const lined = [...SOLVED]
    const edge = (f: Face) => SLOTS.filter((s) => s.pos[1] === 1 && s.pos.filter(Boolean).length === 2 &&
      SLOTS.some((o) => o.pos === s.pos && o.face === f)).sort((a) => (a.face === 'U' ? -1 : 1))
    for (const [a, b] of [['F', 'L'], ['B', 'R']] as Face[][])
      edge(a).forEach((s, i) => {
        lined[s.index] = edge(b)[i].index
        lined[edge(b)[i].index] = s.index
      })
    const end = applyAlg(lined, get('z-perm').alg)
    expect(isSolved(end)).toBe(false)
    expect(['U', "U'"].filter((m) => isSolved(applyMove(end, m)))).toHaveLength(1)
  })
})

describe('grey stickers', () => {
  const shown = (step: Step) => SLOTS.filter((s) => s.pos[1] === 1 && stickerMatters(step, s.index)).length
  it('shows only what matters at each step', () => {
    expect(shown('oll-edges')).toBe(5) // centre and four edges
    expect(shown('oll-corners')).toBe(9) // all yellow stickers
    expect(shown('pll-corners')).toBe(17) // yellow stickers and corner sides
    expect(shown('pll-edges')).toBe(21) // everything
  })
})
