const AXES = ['UD', 'LR', 'FB']

/** Random moves, never turning the same side twice in a row, not even with its opposite in between. */
export function makeScramble(length = 20, random = Math.random): string[] {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)]
  const moves: string[] = []
  while (moves.length < length) {
    const letter = pick([...'UDLRFB'])
    const axis = AXES.find((a) => a.includes(letter))!
    const previous = moves.at(-1)?.[0] ?? ''
    if (letter === previous) continue
    if (axis.includes(previous) && previous && axis.includes(moves.at(-2)?.[0] ?? '-')) continue
    moves.push(letter + pick(['', "'", '2']))
  }
  return moves
}
