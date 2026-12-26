import { CASES, LEARNING_ORDER, type Case } from './cases'
import type { Settings } from './settings'

export type Mode = 'recognise' | 'recall'
export type Attempt = { at: number; ms: number; ok: boolean }
export type Solve = {
  at: number
  ms: number
  scramble: string
  /** How long each stage took: cross, F2L, OLL, PLL. */
  splits?: number[]
}
export type Progress = {
  /** Cases that have been introduced. Everything else is new. */
  started: string[]
  attempts: Record<string, Partial<Record<Mode, Attempt[]>>>
  solves: Solve[]
  drill: Record<string, Attempt[]>
}
export type Status = 'new' | 'learning' | 'known'

export const EMPTY: Progress = { started: [], attempts: {}, solves: [], drill: {} }

/** Right this many times in a row, at any speed, and the next case comes in. */
export const MOVE_ON_AFTER = 3
/** At most this many cases are still being learned before another is introduced. */
export const LEARNING_AT_ONCE = 2

export const attemptsOf = (p: Progress, id: string, mode: Mode) => p.attempts[id]?.[mode] ?? []

export const targetMs = (s: Settings, mode: Mode) => (mode === 'recognise' ? s.recogniseSecs : s.recallSecs) * 1000

/** How many of the latest attempts in a row were right and under the target. */
export function streak(list: Attempt[], target: number): number {
  let n = 0
  while (n < list.length && list[list.length - 1 - n].ok && list[list.length - 1 - n].ms < target) n++
  return n
}

export function statusOf(p: Progress, id: string, s: Settings): Status {
  if (!p.started.includes(id)) return 'new'
  const known = (['recognise', 'recall'] as Mode[]).every(
    (m) => streak(attemptsOf(p, id, m), targetMs(s, m)) >= s.streak,
  )
  return known ? 'known' : 'learning'
}

/** Has this case ever been recalled correctly three times in a row, at any speed? */
export function readyToMoveOn(p: Progress, id: string): boolean {
  let run = 0
  for (const a of attemptsOf(p, id, 'recall')) {
    run = a.ok ? run + 1 : 0
    if (run >= MOVE_ON_AFTER) return true
  }
  return false
}

export const start = (p: Progress, id: string): Progress =>
  p.started.includes(id) ? p : { ...p, started: [...p.started, id] }

export function addAttempt(p: Progress, id: string, mode: Mode, attempt: Attempt): Progress {
  const q = start(p, id)
  const attempts = { ...q.attempts[id], [mode]: [...attemptsOf(q, id, mode), attempt] }
  return { ...q, attempts: { ...q.attempts, [id]: attempts } }
}

/** Cases to practise now: all started ones, topped up with the next new ones in order. */
export function practicePool(p: Progress): Case[] {
  const pool = LEARNING_ORDER.filter((c) => p.started.includes(c.id))
  let learning = pool.filter((c) => !readyToMoveOn(p, c.id)).length
  for (const c of LEARNING_ORDER) {
    if (learning >= LEARNING_AT_ONCE) break
    if (pool.includes(c)) continue
    pool.push(c)
    learning++
  }
  return pool
}

/** How often to bring something back: wrong and slow answers raise it, and so does having few tries. */
export function weight(list: Attempt[], target: number): number {
  const recent = list.slice(-5)
  if (recent.length === 0) return 5
  const wrong = recent.filter((a) => !a.ok).length / recent.length
  const slow = recent.filter((a) => a.ok && a.ms >= target).length / recent.length
  return 1 + 5 * wrong + 2.5 * slow + (5 - recent.length) * 0.4
}

export function pickWeighted<T>(items: T[], weigh: (item: T) => number, random = Math.random): T {
  const weights = items.map(weigh)
  let r = random() * weights.reduce((a, b) => a + b, 0)
  return items.find((_, i) => (r -= weights[i]) < 0) ?? items[items.length - 1]
}

/** The case to practise next. `allowNew` lets a case that hasn't been introduced come up. */
export function nextCase(
  p: Progress, mode: Mode, s: Settings, last: string | null, allowNew: boolean, random = Math.random,
): Case {
  const pool = practicePool(p)
  const fresh = pool.find((c) => !p.started.includes(c.id))
  const others = pool.filter((c) => p.started.includes(c.id) && c.id !== last)
  if (fresh && (allowNew || others.length === 0)) return fresh
  if (others.length === 0) return pool[0]
  return pickWeighted(others, (c) => weight(attemptsOf(p, c.id, mode), targetMs(s, mode)), random)
}

/** Names offered for a case: every case at the same step, plus others from the same half (OLL or PLL). */
export function choicesFor(c: Case, random = Math.random): Case[] {
  const same = CASES.filter((x) => x.step === c.step)
  const half = c.step.slice(0, 3)
  const extra = CASES.filter((x) => x.step !== c.step && x.step.startsWith(half))
    .map((x) => ({ x, r: random() }))
    .sort((a, b) => a.r - b.r)
    .map(({ x }) => x)
  return [...same, ...extra.slice(0, Math.max(0, 6 - same.length))].sort((a, b) => a.number - b.number)
}

// ---- Reading saved data -----------------------------------------------------

type Raw = Record<string, unknown>
const isRecord = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const attempts = (v: unknown): Attempt[] =>
  (Array.isArray(v) ? v : [])
    .filter((a): a is Attempt => isRecord(a) && isTime(a.at) && isTime(a.ms) && typeof a.ok === 'boolean')
    .map(({ at, ms, ok }) => ({ at, ms, ok }))

/** Keep everything valid and drop anything damaged. */
export function cleanProgress(raw: unknown): Progress {
  if (!isRecord(raw)) return EMPTY
  const ids = CASES.map((c) => c.id)
  const byCase = isRecord(raw.attempts) ? raw.attempts : {}
  const drill = isRecord(raw.drill) ? raw.drill : {}
  return {
    started: ids.filter((id) => Array.isArray(raw.started) && raw.started.includes(id)),
    attempts: Object.fromEntries(
      ids.flatMap((id) => {
        const v = byCase[id]
        return isRecord(v) ? [[id, { recognise: attempts(v.recognise), recall: attempts(v.recall) }]] : []
      }),
    ),
    solves: (Array.isArray(raw.solves) ? raw.solves : [])
      .filter((s): s is Solve => isRecord(s) && isTime(s.at) && isTime(s.ms) && typeof s.scramble === 'string')
      .map(({ at, ms, scramble, splits }) => ({
        at,
        ms,
        scramble,
        ...(Array.isArray(splits) && splits.length === 4 && splits.every(isTime) ? { splits } : {}),
      })),
    drill: Object.fromEntries(
      Object.entries(drill)
        .filter(([move]) => /^[UDLRFBMrf]['2]?$/.test(move))
        .map(([move, list]) => [move, attempts(list)]),
    ),
  }
}
