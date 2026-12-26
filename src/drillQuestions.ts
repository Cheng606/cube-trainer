import { pickWeighted, weight, type Attempt } from './progress'

/** Turns that are easy to mix up with each letter. */
const SIMILAR: Record<string, string[]> = {
  R: ['r', 'L', 'M'],
  L: ['M', 'R'],
  U: ['D'],
  D: ['U'],
  F: ['f', 'B'],
  B: ['F'],
  M: ['L', 'r'],
  r: ['R', 'M'],
  f: ['F'],
}
const SUFFIXES = ['', "'", '2']
export const DRILL_MOVES = Object.keys(SIMILAR).flatMap((l) => SUFFIXES.map((s) => l + s))
/** Slower than this counts as slow. */
const TARGET = 4000

export type DrillQuestion = { move: string; options: string[]; ask: 'turn' | 'symbol' }

function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** The next question: moves got wrong or answered slowly come up more, and the direction alternates. */
export function nextDrill(
  history: Record<string, Attempt[]>, previous: DrillQuestion | null, random = Math.random,
): DrillQuestion {
  const move = pickWeighted(
    DRILL_MOVES.filter((m) => m !== previous?.move),
    (m) => (history[m]?.length ? weight(history[m], TARGET) : 2.5),
    random,
  )
  const [letter, suffix = ''] = move
  const wrong = [
    ...SUFFIXES.filter((s) => s !== suffix).map((s) => letter + s),
    ...SIMILAR[letter].map((l) => l + suffix),
  ]
  return {
    move,
    options: shuffle([move, ...shuffle(wrong, random).slice(0, 3)], random),
    ask: previous?.ask === 'turn' ? 'symbol' : 'turn',
  }
}
