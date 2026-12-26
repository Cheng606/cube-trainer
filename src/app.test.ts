import { describe, expect, it } from 'vitest'
import { playerReducer, type PlayerAction, type PlayerState } from './player'
import { DEFAULTS, parseSettings, setFace } from './settings'

const start: PlayerState = { length: 3, index: 0, anim: null, playing: false }
const run = (s: PlayerState, ...actions: PlayerAction[]) => actions.reduce(playerReducer, s)
const next: PlayerAction = { type: 'step', dir: 1 }
const back: PlayerAction = { type: 'step', dir: -1 }
const finish: PlayerAction = { type: 'tick', amount: 1 }

describe('stepping through an algorithm', () => {
  it('goes forwards and backwards one move at a time', () => {
    expect(run(start, next, finish).index).toBe(1)
    expect(run(start, next, finish, back, finish)).toEqual(start)
  })
  it('stops at both ends', () => {
    expect(run(start, back)).toEqual(start)
    expect(run({ ...start, index: 3 }, next).anim).toBeNull()
  })
  it('does not lose quick presses', () => {
    expect(run(start, next, next, next, finish).index).toBe(3)
    expect(run(start, next, back, finish).index).toBe(0)
  })
  it('plays to the end and stops, and can be paused', () => {
    const done = run(start, { type: 'toggle' }, finish, finish, finish)
    expect(done).toEqual({ ...start, index: 3 })
    expect(run(done, { type: 'toggle' })).toMatchObject({ index: 0, playing: true })
    expect(run(start, { type: 'toggle' }, { type: 'toggle' }, finish)).toEqual({ ...start, index: 1 })
  })
})

describe('settings', () => {
  it('swaps colours so none is used twice', () => {
    expect(setFace(DEFAULTS.faces, 'R', 'red')).toEqual({ ...DEFAULTS.faces, R: 'red', L: 'orange' })
    expect(setFace(DEFAULTS.faces, 'R', 'orange')).toEqual(DEFAULTS.faces)
  })
  it('survives saving, and falls back when the save is missing or damaged', () => {
    const mine = { ...DEFAULTS, faces: setFace(DEFAULTS.faces, 'F', 'blue'), msPerTurn: 500, showAll: true }
    expect(parseSettings(JSON.stringify(mine))).toEqual(mine)
    for (const bad of [null, '', 'null', '[]', '{"faces":{"U":"white"},"shades":{"red":"x"},"msPerTurn":0}'])
      expect(parseSettings(bad)).toEqual(DEFAULTS)
  })
})
