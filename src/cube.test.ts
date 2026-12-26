import { describe, expect, it } from 'vitest'
import { cssRotation } from './css3d'
import {
  applyAlg, applyMove, invertAlg, isSolved, NORMALS, parseAlg, rotate, slotAt, SLOTS, SOLVED,
  type Axis, type Face, type Vec,
} from './cube'
import { explainMove, LETTERS } from './notation'

const ALL = [...'UDLRFBMESudlrfb']
const same = (a: string, b: string) => expect(applyAlg(SOLVED, a)).toEqual(applyAlg(SOLVED, b))
const order = (alg: string) => {
  let s = applyAlg(SOLVED, alg)
  let n = 1
  for (; !s.every((v, i) => v === i); n++) s = applyAlg(s, alg)
  return n
}

describe('cube simulator', () => {
  it('has 54 stickers', () => expect(SLOTS).toHaveLength(54))

  // Directions written out by hand from the standard notation, not taken from the code.
  const directions: [string, Vec, Face, Vec, Face][] = [
    ['R', [1, 0, 1], 'F', [1, 1, 0], 'U'],
    ['L', [-1, 0, 1], 'F', [-1, -1, 0], 'D'],
    ['U', [0, 1, 1], 'F', [-1, 1, 0], 'L'],
    ['D', [0, -1, 1], 'F', [1, -1, 0], 'R'],
    ['F', [0, 1, 1], 'U', [1, 0, 1], 'R'],
    ['B', [0, 1, -1], 'U', [-1, 0, -1], 'L'],
    ['M', [0, 0, 1], 'F', [0, -1, 0], 'D'],
    ['r', [0, 0, 1], 'F', [0, 1, 0], 'U'],
    ['f', [0, 1, 0], 'U', [1, 0, 0], 'R'],
  ]
  it.each(directions)('%s turns the right way', (move, p1, f1, p2, f2) => {
    expect(applyMove(SOLVED, move)[slotAt(p2, f2)]).toBe(slotAt(p1, f1))
  })

  it.each(ALL)('%s: four turns do nothing, and 2 and \' agree', (m) => {
    expect(order(m)).toBe(4)
    same(`${m} ${m}`, `${m}2`)
    same(`${m} ${m} ${m}`, `${m}'`)
  })

  it('makes lowercase moves from the outer turn and the slice', () => {
    same('r', "R M'")
    same('f', 'F S')
    same('l', 'L M')
  })

  it('matches known facts about real cubes', () => {
    expect(order("R U R' U'")).toBe(6)
    expect(order('R U')).toBe(105)
    expect(order("R U2 D' B D'")).toBe(1260)
  })

  it('undoes any sequence with its inverse, and notices an unsolved cube', () => {
    const alg = parseAlg("R U2 F' M d' b S2 E l")
    expect(applyAlg(applyAlg(SOLVED, alg), invertAlg(alg))).toEqual(SOLVED)
    expect(isSolved(applyAlg(SOLVED, alg))).toBe(false)
  })

  it('rejects moves it does not know', () => expect(() => applyMove(SOLVED, 'Q')).toThrow())
})

describe('animation', () => {
  // The rotation matrices from the CSS Transforms spec, where y points down.
  const css = (fn: string, degrees: number, [x, y, z]: Vec): Vec => {
    const c = Math.round(Math.cos((degrees * Math.PI) / 180))
    const s = Math.round(Math.sin((degrees * Math.PI) / 180))
    if (fn === 'rotateX') return [x, y * c - z * s, y * s + z * c]
    if (fn === 'rotateY') return [x * c + z * s, y, z * c - x * s]
    return [x * c - y * s, x * s + y * c, z]
  }
  it.each(['x', 'y', 'z'] as Axis[])('turns about %s end where the simulator says', (axis) => {
    for (const quarters of [-2, -1, 1, 2]) {
      for (const v of Object.values(NORMALS)) {
        const { fn, degrees } = cssRotation(axis, quarters)
        const [x, y, z] = css(fn, degrees, [v[0], -v[1], v[2]])
        expect([x + 0, 0 - y, z + 0]).toEqual([...rotate(v, axis, quarters)])
      }
    }
  })
})

describe('move explanations', () => {
  it.each(Object.entries(LETTERS))('%s says the direction the simulator uses', (letter, { from, to }) => {
    for (const s of SLOTS.filter((s) => s.face === from)) {
      const state = applyMove(SOLVED, letter)
      const now = state.indexOf(s.index)
      if (now !== s.index) expect(SLOTS[now].face).toBe(to)
    }
  })
  it('describes plain, prime and double turns', () => {
    expect(explainMove('R').detail).toContain('moves up')
    expect(explainMove("R'").detail).toContain('moves down')
    expect(explainMove("U'").detail).toContain('to the right')
    expect(explainMove('M').detail).toContain('moves down')
    expect(explainMove('U2').action).toContain('halfway')
  })
})
