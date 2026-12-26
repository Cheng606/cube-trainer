import { describe, expect, it } from 'vitest'
import { exportText, importText } from './backup'
import { caseState, CASES, paint } from './cases'
import { applyMove, type State } from './cube'
import { formatTime } from './display'
import { pictureOf } from './picture'
import {
  addAttempt, choicesFor, cleanProgress, EMPTY, nextCase, pickWeighted, practicePool, readyToMoveOn, start, statusOf,
  streak, weight, type Mode, type Progress,
} from './progress'
import { DEFAULTS } from './settings'

const S = DEFAULTS
const many = (p: Progress, id: string, mode: Mode, ...tries: [number, boolean][]) =>
  tries.reduce((q, [ms, ok]) => addAttempt(q, id, mode, { at: 1, ms, ok }), p)
const times = (n: number, ms: number, ok = true) => Array.from({ length: n }, (): [number, boolean] => [ms, ok])
const names = (p: Progress) => practicePool(p).map((c) => c.id)

describe('status', () => {
  it('is new, then learning, then known once both modes have five fast answers in a row', () => {
    expect(statusOf(EMPTY, 'sune', S)).toBe('new')
    let p = many(EMPTY, 'sune', 'recognise', ...times(5, 3999))
    expect(statusOf(p, 'sune', S)).toBe('learning')
    p = many(p, 'sune', 'recall', ...times(4, 9999))
    expect(statusOf(p, 'sune', S)).toBe('learning')
    p = many(p, 'sune', 'recall', [9999, true])
    expect(statusOf(p, 'sune', S)).toBe('known')
    expect(statusOf(many(p, 'sune', 'recall', [500, false]), 'sune', S)).toBe('learning')
  })
  it('needs answers under the target, and follows a changed target', () => {
    const list = times(5, 4000).map(([ms, ok]) => ({ at: 1, ms, ok }))
    expect(streak(list, 4000)).toBe(0)
    expect(streak(list, 5000)).toBe(5)
    const p = many(many(EMPTY, 'h', 'recognise', ...times(3, 4500)), 'h', 'recall', ...times(3, 4500))
    expect(statusOf(p, 'h', S)).toBe('learning')
    expect(statusOf(p, 'h', { ...S, streak: 3, recogniseSecs: 5 })).toBe('known')
  })
})

describe('introducing cases', () => {
  it('starts with two, in order', () => expect(names(EMPTY)).toEqual(['line', 'l-shape']))
  it('brings in the next after three right in a row at any speed, without needing it to be known', () => {
    let p = start(start(EMPTY, 'line'), 'l-shape')
    p = many(p, 'line', 'recall', [60000, true], [60000, true], [9000, false], [60000, true], [60000, true])
    expect(names(p)).toEqual(['line', 'l-shape'])
    p = many(p, 'line', 'recall', [60000, true])
    expect(statusOf(p, 'line', S)).toBe('learning')
    expect(names(p)).toEqual(['line', 'l-shape', 'sune'])
  })
  it('does not take a case back after a later mistake', () => {
    const p = many(EMPTY, 'line', 'recall', ...times(3, 9000), [9000, false])
    expect(readyToMoveOn(p, 'line')).toBe(true)
  })
  it('goes through the whole order: 1, 2, 4, 5, 11, 13, 14, then the rest', () => {
    let p = EMPTY
    const seen: number[] = []
    for (let i = 0; i < 16; i++) {
      const c = practicePool(p).find((x) => !p.started.includes(x.id))!
      seen.push(c.number)
      p = many(p, c.id, 'recall', ...times(3, 9000))
    }
    expect(seen).toEqual([1, 2, 4, 5, 11, 13, 14, 3, 6, 7, 8, 9, 10, 12, 15, 16])
  })
  it('lets you skip ahead', () => expect(names(start(EMPTY, 'z-perm'))).toEqual(['z-perm', 'line']))
})

describe('choosing what to practise', () => {
  const list = (...t: [number, boolean][]) => t.map(([ms, ok]) => ({ at: 1, ms, ok }))
  it('brings back wrong and slow cases more often', () => {
    const good = weight(list(...times(5, 2000)), 4000)
    const slow = weight(list(...times(5, 6000)), 4000)
    const wrong = weight(list(...times(5, 2000, false)), 4000)
    expect(good).toBeLessThan(slow)
    expect(slow).toBeLessThan(wrong)
  })
  it('picks in proportion to weight', () => {
    const picks = Array.from({ length: 100 }, (_, i) => pickWeighted(['a', 'b'], (x) => (x === 'a' ? 3 : 1), () => i / 100))
    expect(picks.filter((x) => x === 'a')).toHaveLength(75)
  })
  it('does not repeat a case when there is another, and holds back new ones when asked', () => {
    let p = start(start(EMPTY, 'line'), 'l-shape')
    expect(nextCase(p, 'recall', S, 'line', false).id).toBe('l-shape')
    p = many(p, 'line', 'recall', ...times(3, 100))
    expect(nextCase(p, 'recall', S, 'line', true).id).toBe('sune')
    expect(nextCase(p, 'recall', S, 'line', false).id).toBe('l-shape')
  })
  it('always offers the right name, once, among at least six', () => {
    for (const c of CASES) {
      const choices = choicesFor(c)
      expect(choices.filter((x) => x === c)).toHaveLength(1)
      expect(new Set(choices).size).toBe(choices.length)
      expect(choices.length).toBeGreaterThanOrEqual(6)
    }
  })
  it('never shows a picture that could be two different cases, whichever way it is turned', () => {
    // Name colours in the order they appear, so the same pattern in other colours counts as equal.
    const pattern = (step: (typeof CASES)[0]['step'], state: State) => {
      const seen: (string | null)[] = [null]
      return pictureOf(state)
        .map((s) => {
          const colour = paint(step, s.sticker, false)
          if (!seen.includes(colour)) seen.push(colour)
          return seen.indexOf(colour)
        })
        .join('')
    }
    const patterns = CASES.map((c) => {
      const out = new Set<string>()
      let state = caseState(c)
      for (let i = 0; i < 4; i++) out.add(pattern(c.step, (state = applyMove(state, 'U'))))
      return out
    })
    patterns.forEach((a, i) => patterns.slice(i + 1).forEach((b) => expect([...a].some((x) => b.has(x))).toBe(false)))
  })
})

describe('saving', () => {
  const p: Progress = {
    ...many(EMPTY, 'line', 'recall', [1200, true]),
    solves: [{ at: 5, ms: 45000, scramble: "R U'", splits: [1, 2, 3, 4] }],
    drill: { "R'": [{ at: 1, ms: 900, ok: false }] },
  }
  it('comes back the same from an export', () => {
    const settings = { ...S, streak: 3, goalSecs: 25 }
    const back = importText(exportText(p, settings))
    expect(back.settings).toEqual(settings)
    expect(back.progress).toEqual({ ...p, attempts: { line: { recognise: [], recall: p.attempts.line.recall } } })
  })
  it('refuses files that are not exports', () => {
    for (const bad of ['', 'hello', 'null', '[]', '{}', '{"app":"cube-trainer"}', '{"app":"cube-trainer","version":2,"progress":{}}'])
      expect(() => importText(bad)).toThrow(/Nothing was changed/)
  })
  it('drops damaged entries and keeps the rest', () => {
    const dirty = {
      started: ['line', 'nope', 4],
      attempts: { line: { recall: [{ at: 1, ms: 2, ok: true }, { at: 1 }, null] }, nope: {} },
      solves: [{ at: 1, ms: -5, scramble: '' }, { at: 1, ms: 5, scramble: 'R', splits: [1] }],
      drill: { Q: [], R: 'x' },
    }
    expect(cleanProgress(dirty)).toEqual({
      started: ['line'],
      attempts: { line: { recognise: [], recall: [{ at: 1, ms: 2, ok: true }] } },
      solves: [{ at: 1, ms: 5, scramble: 'R' }],
      drill: { R: [] },
    })
  })
})

it('formats times', () => {
  expect(formatTime(9420)).toBe('9.42')
  expect(formatTime(62500)).toBe('1:02.50')
  expect(formatTime(59999)).toBe('59.99')
  expect(formatTime(0, 1)).toBe('0.0')
})
