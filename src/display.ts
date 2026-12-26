import { paint, type Case } from './cases'
import { SLOTS } from './cube'
import type { Settings } from './settings'

export const GREY = '#9ba1a8'

/** Colours for a case's stickers, with the ones that don't matter greyed out. */
export const casePainter = (c: Case, s: Settings) => (sticker: number) => {
  const face = paint(c.step, sticker, s.showAll)
  return face ? s.shades[s.faces[face]] : GREY
}

export const fullPainter = (s: Settings) => (sticker: number) => s.shades[s.faces[SLOTS[sticker].face]]

export function holdText(c: Case, s: Settings) {
  const hold = c.hold === 'any' ? 'any way round' : c.hold.replace(/yellow/g, s.faces.U)
  return hold[0].toUpperCase() + hold.slice(1)
}

/** 9.42, 31.07 or 1:02.50 */
export function formatTime(ms: number, places = 2): string {
  const unit = 10 ** places
  const total = Math.floor((ms / 1000) * unit + 1e-6)
  const minutes = Math.floor(total / (60 * unit))
  const seconds = ((total - minutes * 60 * unit) / unit).toFixed(places)
  return minutes ? `${minutes}:${seconds.padStart(places ? places + 3 : 2, '0')}` : seconds
}
