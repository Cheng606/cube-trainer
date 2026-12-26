import { parseMove, type Face } from './cube'

type Letter = {
  what: string
  /** For a plain turn: where stickers on one face end up. Tested against the simulator. */
  from: Face
  to: Face
}

export const LETTERS: Record<string, Letter> = {
  R: { what: 'the right side', from: 'F', to: 'U' },
  L: { what: 'the left side', from: 'F', to: 'D' },
  U: { what: 'the top layer', from: 'F', to: 'L' },
  D: { what: 'the bottom layer', from: 'F', to: 'R' },
  F: { what: 'the front side', from: 'U', to: 'R' },
  B: { what: 'the back side', from: 'U', to: 'L' },
  M: { what: 'the middle slice', from: 'F', to: 'D' },
  r: { what: 'the right two layers together', from: 'F', to: 'U' },
  f: { what: 'the front two layers together', from: 'U', to: 'R' },
}

const OPPOSITE: Record<Face, Face> = { U: 'D', D: 'U', L: 'R', R: 'L', F: 'B', B: 'F' }
const TOWARDS: Record<Face, string> = {
  U: 'up',
  D: 'down',
  L: 'to the left',
  R: 'to the right',
  F: 'towards you',
  B: 'away from you',
}

export function explainMove(move: string): { action: string; detail: string } {
  const { letter, suffix } = parseMove(move)
  const info = LETTERS[letter]
  if (!info) throw new Error(`No explanation for "${move}"`)
  const start = info.from === 'F' ? 'The part facing you' : 'The part on top'
  const like = letter === 'M' ? ' M is the slice between the left and right sides.' : ''
  if (suffix === '2') {
    return { action: `Turn ${info.what} halfway round`, detail: `The 2 means two quarter turns. Either direction works.${like}` }
  }
  const to = suffix === "'" ? OPPOSITE[info.to] : info.to
  const clockwise =
    letter === 'M'
      ? suffix === "'" ? "This is the slice between left and right. M' goes the opposite way to L." : 'This is the slice between left and right. M turns the same way as L.'
      : suffix === "'"
        ? "The ' means anticlockwise, as if you were looking straight at that side."
        : 'No mark means clockwise, as if you were looking straight at that side.'
  return { action: `Turn ${info.what} a quarter turn`, detail: `${start} moves ${TOWARDS[to]}. ${clockwise}` }
}
