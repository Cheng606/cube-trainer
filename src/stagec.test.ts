import { describe, expect, it } from 'vitest'
import { applyMove, SOLVED } from './cube'
import { DRILL_MOVES, nextDrill, type DrillQuestion } from './drillQuestions'
import { explainMove } from './notation'
import { makeScramble } from './scramble'
import { averageOf, rollingAverage, stageMeans, ticks } from './stats'

describe('scrambles', () => {
  it('are 20 outer turns with no wasted ones', () => {
    for (let i = 0; i < 300; i++) {
      const s = makeScramble()
      expect(s).toHaveLength(20)
      const text = s.map((m) => m[0]).join('')
      expect(text).toMatch(/^[UDLRFB]+$/)
      expect(text).not.toMatch(/(.)\1|[UD]{3}|[LR]{3}|[FB]{3}/)
    }
  })
})

describe('averages', () => {
  it('leave out the best and worst of the last five or twelve', () => {
    expect(averageOf([1, 2, 3, 4], 5)).toBeNull()
    expect(averageOf([999, 10, 50, 20, 30, 40], 5)).toBe(30)
    expect(averageOf([1, ...Array(10).fill(20), 100], 12)).toBe(20)
    expect(rollingAverage([10, 20, 30, 40, 50, 60], 5)).toEqual([null, null, null, null, 30, 40])
  })
  it('of stages use only solves with splits', () => {
    expect(stageMeans([{}])).toBeNull()
    expect(stageMeans([{ splits: [1, 2, 3, 4] }, {}, { splits: [3, 4, 5, 6] }])).toEqual({ count: 2, means: [2, 3, 4, 5] })
  })
  it('chart gridlines start at zero and cover the slowest time', () => {
    for (const max of [3, 30, 61, 200, 5000]) {
      const t = ticks(max)
      expect(t[0]).toBe(0)
      expect(t.at(-1)).toBeGreaterThanOrEqual(max)
      expect(t.length).toBeLessThanOrEqual(8)
    }
  })
})

describe('notation drill', () => {
  it('asks clear questions: four different turns, one of them right, alternating direction', () => {
    let q: DrillQuestion | null = null
    for (let i = 0; i < 500; i++) {
      const next: DrillQuestion = nextDrill({}, q)
      expect(next.options).toHaveLength(4)
      expect(next.options).toContain(next.move)
      expect(new Set(next.options.map((m) => applyMove(SOLVED, m).join())).size).toBe(4)
      if (q) {
        expect(next.move).not.toBe(q.move)
        expect(next.ask).not.toBe(q.ask)
      }
      q = next
    }
  })
  it('can explain every move it asks about', () => {
    for (const m of DRILL_MOVES) expect(explainMove(m).detail).toBeTruthy()
  })
  it('asks about mistakes more often', () => {
    const history = { R: Array(5).fill({ at: 1, ms: 1000, ok: false }), U: Array(5).fill({ at: 1, ms: 1000, ok: true }) }
    const asked = Array.from({ length: 1000 }, (_, i) => nextDrill(history, null, () => i / 1000).move)
    const n = (m: string) => asked.filter((x) => x === m).length
    expect(n('R')).toBeGreaterThan(4 * n('U'))
  })
})
