import { FACES, type Face } from './cube'

export const COLOUR_NAMES = ['yellow', 'white', 'green', 'blue', 'orange', 'red'] as const
export type ColourName = (typeof COLOUR_NAMES)[number]

export const SPEEDS = [
  { name: 'Very slow', ms: 2000 },
  { name: 'Slow', ms: 1000 },
  { name: 'Normal', ms: 500 },
  { name: 'Fast', ms: 220 },
]

export type Settings = {
  /** Which colour is on each side when the cube is held yellow on top. */
  faces: Record<Face, ColourName>
  /** The exact shade of each colour. */
  shades: Record<ColourName, string>
  msPerTurn: number
  showAll: boolean
}

export const DEFAULTS: Settings = {
  faces: { U: 'yellow', D: 'white', F: 'green', B: 'blue', R: 'orange', L: 'red' },
  shades: {
    yellow: '#ffd500',
    white: '#ffffff',
    green: '#00a651',
    blue: '#0057d9',
    orange: '#ff7a00',
    red: '#d0122d',
  },
  msPerTurn: 1000,
  showAll: false,
}

/** Put a colour on a side, swapping with whichever side had it, so no colour is used twice. */
export function setFace(faces: Settings['faces'], face: Face, colour: ColourName): Settings['faces'] {
  const other = FACES.find((f) => faces[f] === colour)!
  return { ...faces, [other]: faces[face], [face]: colour }
}

const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}

/** Rebuild settings from saved text, using the default for anything missing or damaged. */
export function parseSettings(text: string | null): Settings {
  let raw: Record<string, unknown> = {}
  try {
    raw = record(JSON.parse(text ?? '{}'))
  } catch {
    // Damaged save: fall through to the defaults.
  }
  const faces = record(raw.faces)
  const shades = record(raw.shades)
  const validFaces = COLOUR_NAMES.every((c) => FACES.filter((f) => faces[f] === c).length === 1)
  return {
    faces: validFaces
      ? (Object.fromEntries(FACES.map((f) => [f, faces[f]])) as Settings['faces'])
      : DEFAULTS.faces,
    shades: Object.fromEntries(
      COLOUR_NAMES.map((c) => {
        const v = shades[c]
        return [c, typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : DEFAULTS.shades[c]]
      }),
    ) as Settings['shades'],
    msPerTurn: SPEEDS.find((s) => s.ms === raw.msPerTurn)?.ms ?? DEFAULTS.msPerTurn,
    showAll: raw.showAll === true,
  }
}

const KEY = 'cube-trainer.settings'

export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY))
  } catch {
    return DEFAULTS
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // Storage is blocked or full. The app still works for this visit.
  }
}
