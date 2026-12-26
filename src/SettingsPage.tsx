import { useState } from 'react'
import { caseState, CASES } from './cases'
import { CasePicture } from './CasePicture'
import { BackupPanel } from './BackupPanel'
import { SOLVED, type Face } from './cube'
import { Cube3D } from './Cube3D'
import { fullPainter } from './display'
import { useStore } from './store'
import { COLOUR_NAMES, DEFAULTS, LIMITS, setFace, type ColourName } from './settings'

const SIDES: [Face, string][] = [
  ['U', 'Top'],
  ['F', 'Front'],
  ['R', 'Right'],
  ['L', 'Left'],
  ['B', 'Back'],
  ['D', 'Bottom'],
]

const TARGETS: [keyof typeof LIMITS, string, string][] = [
  ['streak', 'Right answers in a row', 'times'],
  ['recogniseSecs', 'Recognise a case in under', 'seconds'],
  ['recallSecs', 'Do its algorithm in under', 'seconds'],
]

/** A number that is saved once it's valid, and goes back to the saved value if left invalid. */
function NumberField({ name, label, unit }: { name: keyof typeof LIMITS; label: string; unit: string }) {
  const { settings, update } = useStore()
  const [text, setText] = useState<string | null>(null)
  const [min, max] = LIMITS[name]
  return (
    <label className="number">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={name === 'streak' ? 1 : 0.5}
        value={text ?? settings[name]}
        onChange={(e) => {
          setText(e.target.value)
          const n = Number(e.target.value)
          if (e.target.value && n >= min && n <= max && (name !== 'streak' || Number.isInteger(n))) update({ [name]: n })
        }}
        onBlur={() => setText(null)}
      />
      <span>{unit}</span>
    </label>
  )
}

export function SettingsPage() {
  const { settings, update } = useStore()
  const [sample] = useState(() => caseState(CASES.find((c) => c.id === 't-perm')!))
  const colourOf = fullPainter(settings)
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
      <h2>When a case counts as known</h2>
      <p className="lead">
        You need this many right in a row, under these times, in both Recognise and Recall. The next new case comes in
        sooner: after 3 right in a row in Recall, at any speed.
      </p>
      {TARGETS.map(([name, label, unit]) => (
        <NumberField key={name} name={name} label={label} unit={unit} />
      ))}
      <h2>Solve goal</h2>
      <NumberField name="goalSecs" label="Solve the cube in under" unit="seconds" />
      <BackupPanel />
    </main>
  )
}
