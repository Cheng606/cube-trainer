import { LEARNING_ORDER } from './cases'
import { formatTime } from './display'
import { StatusBadge } from './Learn'
import { attemptsOf, streak, targetMs, type Mode } from './progress'
import { SolveChart } from './SolveChart'
import { STAGES, stageMeans } from './stats'
import { useStore } from './store'

export function ProgressPage() {
  const { progress, settings } = useStore()
  const stages = stageMeans(progress.solves)
  const total = stages ? stages.means.reduce((a, b) => a + b, 0) : 0
  const cell = (id: string, mode: Mode) => {
    const list = attemptsOf(progress, id, mode)
    if (list.length === 0) return '–'
    const right = list.slice(-5).filter((a) => a.ok)
    const mean = right.reduce((n, a) => n + a.ms, 0) / right.length
    const run = Math.min(settings.streak, streak(list, targetMs(settings, mode)))
    return `${run} of ${settings.streak}${right.length ? `, ${formatTime(mean, 1)}s` : ''}`
  }
  return (
    <main>
      <h1>Progress</h1>
      <h2>Solve times</h2>
      {progress.solves.length ? (
        <SolveChart solves={progress.solves} goalSecs={settings.goalSecs} />
      ) : (
        <p className="lead">
          Your solves will be charted here against your {settings.goalSecs}-second goal.{' '}
          <a href="#/timer">Time your first solve</a>
        </p>
      )}
      {stages && (
        <>
          <h2>Where the time goes</h2>
          <p className="lead">
            Average of your last {stages.count === 1 ? 'timed solve' : `${stages.count} solves with stage times`}.
          </p>
          <dl className="figures">
            {STAGES.map((s, i) => (
              <div key={s}>
                <dt>{s}</dt>
                <dd>
                  {formatTime(stages.means[i], 1)} <small>{total ? Math.round((stages.means[i] / total) * 100) : 0}%</small>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <h2>Cases</h2>
      <p className="lead">Fast right answers in a row, and your average time over recent right answers.</p>
      <div className="scroll">
        <table className="cases">
          <thead>
            <tr>
              <th>Case</th>
              <th>Status</th>
              <th>Recognise</th>
              <th>Recall</th>
            </tr>
          </thead>
          <tbody>
            {LEARNING_ORDER.map((c) => (
              <tr key={c.id}>
                <th scope="row">
                  <a href={`#/learn/${c.id}`}>{c.name}</a>
                </th>
                <td>
                  <StatusBadge id={c.id} />
                </td>
                <td>{cell(c.id, 'recognise')}</td>
                <td>{cell(c.id, 'recall')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}
