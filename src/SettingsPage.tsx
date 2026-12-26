import { useState } from 'react'
import { caseState, CASES } from './cases'
import { CasePicture } from './CasePicture'
import { SLOTS, SOLVED, type Face } from './cube'
import { Cube3D } from './Cube3D'
import { COLOUR_NAMES, DEFAULTS, setFace, type ColourName, type Settings } from './settings'

const SIDES: [Face, string][] = [
  ['U', 'Top'],
  ['F', 'Front'],
  ['R', 'Right'],
  ['L', 'Left'],
  ['B', 'Back'],
  ['D', 'Bottom'],
]

type Props = { settings: Settings; update: (s: Partial<Settings>) => void }

export function SettingsPage({ settings, update }: Props) {
  const [sample] = useState(() => caseState(CASES.find((c) => c.id === 't-perm')!))
  const colourOf = (sticker: number) => settings.shades[settings.faces[SLOTS[sticker].face]]
  return (
    <main>
      <h1>Settings</h1>
      <h2>Cube colours</h2>
      <p className="lead">
        Hold your solved cube with yellow on top and green facing you. Set each side to match. Choosing a colour swaps
        it with the side that had it.
      </p>
      <div className="settings">
        <table>
          <thead>
            <tr>
              <th>Side</th>
              <th>Colour</th>
              <th>Shade</th>
            </tr>
          </thead>
          <tbody>
            {SIDES.map(([face, name]) => {
              const colour = settings.faces[face]
              return (
                <tr key={face}>
                  <th scope="row">{name}</th>
                  <td>
                    <select
                      aria-label={`${name} colour`}
                      value={colour}
                      onChange={(e) => update({ faces: setFace(settings.faces, face, e.target.value as ColourName) })}
                    >
                      {COLOUR_NAMES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="color"
                      aria-label={`Shade of ${colour}`}
                      value={settings.shades[colour]}
                      onChange={(e) => update({ shades: { ...settings.shades, [colour]: e.target.value } })}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <Cube3D state={SOLVED} turning={null} colourOf={colourOf} />
        <div className="sample">
          <CasePicture state={sample} colourOf={colourOf} label="Example picture in your colours" />
          <span className="hint">Example picture</span>
        </div>
      </div>
      <button onClick={() => update({ faces: DEFAULTS.faces, shades: DEFAULTS.shades })}>
        Use the standard colours
      </button>
    </main>
  )
}
