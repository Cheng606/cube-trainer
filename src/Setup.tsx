import { useMemo } from 'react'
import { caseMoves, caseState, CASES, STEP_NAMES, type Case } from './cases'
import { CasePicture } from './CasePicture'
import { invertAlg, SOLVED } from './cube'
import { fullPainter, holdText } from './display'
import { MovePlayer } from './MovePlayer'
import { practicePool } from './progress'
import { useStore } from './store'

const goTo = (c: Case) => (location.hash = `#/setup/${c.id}`)

export function Setup({ id }: { id?: string }) {
  const { progress } = useStore()
  const c = CASES.find((x) => x.id === id) ?? practicePool(progress)[0]
  return <SetupView key={c.id} c={c} />
}

function SetupView({ c }: { c: Case }) {
  const { settings, progress } = useStore()
  const moves = useMemo(() => invertAlg(caseMoves(c)), [c])
  const colourOf = fullPainter(settings)
  const { U, F } = settings.faces

  const random = () => {
    const others = practicePool(progress).filter((x) => x !== c)
    goTo(others[Math.floor(Math.random() * others.length)] ?? c)
  }

  return (
    <main>
      <div className="crumbs">
        <label>
          Set up{' '}
          <select
            value={c.id}
            onChange={(e) => {
              e.target.blur() // so space goes back to stepping
              goTo(CASES.find((x) => x.id === e.target.value)!)
            }}
          >
            {CASES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <button className="small" onClick={random}>
          Surprise me
        </button>
      </div>
      <MovePlayer
        from={SOLVED}
        moves={moves}
        colourOf={colourOf}
        done={
          <>
            <p>Your cube should now match the picture</p>
            <p className="detail">Keep holding it the same way and do the algorithm. It ends up solved again.</p>
          </>
        }
      >
        <header className="case-head">
          <div className="picture-wrap">
            <CasePicture state={caseState(c)} colourOf={colourOf} label={`${c.name}, what your cube will look like`} />
            <span className="hint">what you'll end up with</span>
          </div>
          <div>
            <p className="step">{STEP_NAMES[c.step]}</p>
            <h1>Set up {c.name}</h1>
            <p className="hold">
              Start with a <b>solved cube</b>: {U} on top, {F} facing you. Do the moves below.
            </p>
            <p className="hint">
              You'll be holding it ready to solve. Hold: {holdText(c, settings).toLowerCase()}.{' '}
              <a href={`#/learn/${c.id}`}>See the algorithm</a>
            </p>
          </div>
        </header>
      </MovePlayer>
    </main>
  )
}
