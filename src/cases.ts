import { applyAlg, invertAlg, parseAlg, SLOTS, SOLVED, type State } from './cube'

export type Step = 'oll-edges' | 'oll-corners' | 'pll-corners' | 'pll-edges'

export const STEP_NAMES: Record<Step, string> = {
  'oll-edges': 'OLL edges',
  'oll-corners': 'OLL corners',
  'pll-corners': 'PLL corners',
  'pll-edges': 'PLL edges',
}

export const STEP_GOALS: Record<Step, string> = {
  'oll-edges': 'Makes a yellow cross on top.',
  'oll-corners': 'Makes the whole top yellow.',
  'pll-corners': 'Puts the top corners in the right places.',
  'pll-edges': 'Puts the top edges in the right places and finishes the cube.',
}

export const STEP_RESULTS: Record<Step, string> = {
  'oll-edges': 'You now have a yellow cross on top.',
  'oll-corners': 'The whole top is now yellow.',
  'pll-corners': 'The top corners are now in the right places.',
  'pll-edges': 'The cube is solved.',
}

export type Case = {
  id: string
  number: number
  name: string
  step: Step
  hold: string
  alg: string
  tip?: string
}

export const CASES: Case[] = [
  { number: 1, id: 'line', name: 'Line', step: 'oll-edges', hold: 'line runs left to right', alg: "F R U R' U' F'" },
  { number: 2, id: 'l-shape', name: 'L shape', step: 'oll-edges', hold: 'yellow edges at back and left', alg: "F U R U' R' F'" },
  { number: 3, id: 'dot', name: 'Dot', step: 'oll-edges', hold: 'any', alg: "F R U R' U' F' f R U R' U' f'" },
  { number: 4, id: 'sune', name: 'Sune', step: 'oll-corners', hold: 'yellow corner at front left, front right corner has yellow facing me', alg: "R U R' U R U2 R'" },
  { number: 5, id: 'antisune', name: 'Antisune', step: 'oll-corners', hold: 'yellow corner at back right, front left corner has yellow facing me', alg: "R U2 R' U' R U' R'" },
  { number: 6, id: 'h', name: 'H', step: 'oll-corners', hold: 'yellow pairs facing left and right', alg: "R U R' U R U' R' U R U2 R'" },
  { number: 7, id: 'pi', name: 'Pi', step: 'oll-corners', hold: 'one yellow pair, facing left', alg: "R U2 R2 U' R2 U' R2 U2 R" },
  { number: 8, id: 'headlights', name: 'Headlights', step: 'oll-corners', hold: 'two yellow corners at back, other two facing me', alg: "R2 D R' U2 R D' R' U2 R'" },
  { number: 9, id: 't', name: 'T', step: 'oll-corners', hold: 'two yellow corners on the right, other two facing front and back', alg: "r U R' U' r' F R F'" },
  { number: 10, id: 'bowtie', name: 'Bowtie', step: 'oll-corners', hold: 'yellow corners at front left and back right, yellow facing me at front right', alg: "F' r U R' U' r' F R" },
  { number: 11, id: 't-perm', name: 'T perm', step: 'pll-corners', hold: 'matching corners on the left', alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { number: 12, id: 'y-perm', name: 'Y perm', step: 'pll-corners', hold: 'any', alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
  { number: 13, id: 'ua', name: 'Ua', step: 'pll-edges', hold: 'solved side at back, front edge belongs on the right', alg: "R U' R U R U R U' R' U' R2" },
  { number: 14, id: 'ub', name: 'Ub', step: 'pll-edges', hold: 'solved side at back, front edge belongs on the left', alg: "R2 U R U R' U' R' U' R' U R'" },
  { number: 15, id: 'h-perm', name: 'H perm', step: 'pll-edges', hold: 'any', alg: 'M2 U M2 U2 M2 U M2' },
  {
    number: 16,
    id: 'z-perm',
    name: 'Z perm',
    step: 'pll-edges',
    hold: 'front swaps with left, back with right',
    alg: "M' U M2 U M2 U M' U2 M2",
    tip: 'Compare each edge with the corners beside it, not the centres. The top layer here is a quarter turn off. If you line up the corners first, finish with one extra turn of the top.',
  },
]

export const PLL_TIP =
  "Any PLL case may need a final turn of the top (U, U' or U2)."

export const isPll = (c: Case) => c.step.startsWith('pll')

/** The order new cases are introduced in. */
export const LEARNING_ORDER: Case[] = [1, 2, 4, 5, 11, 13, 14, 3, 6, 7, 8, 9, 10, 12, 15, 16].map(
  (n) => CASES.find((c) => c.number === n)!,
)
export const FIRST_CASES = 7

export const caseMoves = (c: Case) => parseAlg(c.alg)

/** A case is, by definition, what the inverse of its algorithm does to a solved cube. */
export const caseState = (c: Case): State => applyAlg(SOLVED, invertAlg(caseMoves(c)))

/**
 * Whether a sticker matters for recognising a case at this step. It is decided by
 * the piece itself, so a greyed-out sticker stays grey as the piece moves around.
 */
export function stickerMatters(step: Step, sticker: number): boolean {
  const { pos, face } = SLOTS[sticker]
  if (pos[1] !== 1) return true // first two layers
  const isCorner = pos[0] !== 0 && pos[2] !== 0
  switch (step) {
    case 'oll-edges':
      return face === 'U' && !isCorner
    case 'oll-corners':
      return face === 'U'
    case 'pll-corners':
      return face === 'U' || isCorner
    case 'pll-edges':
      return true
  }
}

/** What each sticker is painted: a face colour, or null for greyed out. */
export const paint = (step: Step, sticker: number, showAll: boolean) =>
  showAll || stickerMatters(step, sticker) ? SLOTS[sticker].face : null
