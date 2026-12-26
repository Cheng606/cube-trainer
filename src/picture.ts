import { slotAt, type Face, type State, type Vec } from './cube'

/** One sticker of the flat picture, in units of one square from the top-left of the top face. */
export type PictureSticker = { sticker: number; pos: Vec; face: Face; x: number; y: number; w: number; h: number }

const D = 0.38 // depth of the side strips
const GAP = 0.08

/** The top layer seen from above. Front is at the bottom; the strips are the sides folded out. */
export function pictureOf(state: State): PictureSticker[] {
  const out: PictureSticker[] = []
  const add = (pos: Vec, face: Face, x: number, y: number, w = 1, h = 1) =>
    out.push({ sticker: state[slotAt(pos, face)], pos, face, x, y, w, h })
  for (const a of [-1, 0, 1]) {
    for (const z of [-1, 0, 1]) add([a, 1, z], 'U', a + 1, z + 1)
    add([a, 1, -1], 'B', a + 1, -D - GAP, 1, D)
    add([a, 1, 1], 'F', a + 1, 3 + GAP, 1, D)
    add([-1, 1, a], 'L', -D - GAP, a + 1, D, 1)
    add([1, 1, a], 'R', 3 + GAP, a + 1, D, 1)
  }
  return out
}
