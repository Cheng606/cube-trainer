import { useState } from 'react'
import { exportText, importText } from './backup'
import { useStore } from './store'
import type { Progress } from './progress'

const count = (p: Progress) =>
  Object.values(p.attempts).reduce((n, a) => n + (a.recognise?.length ?? 0) + (a.recall?.length ?? 0), 0)
const describe = (p: Progress) =>
  `${p.started.length} cases started, ${count(p)} practice answers and ${p.solves.length} solves`

export function BackupPanel() {
  const { progress, settings, change, update } = useStore()
  const [message, setMessage] = useState('')

  const save = () => {
    const url = URL.createObjectURL(new Blob([exportText(progress, settings)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `cube-trainer-${new Date().toLocaleDateString('en-CA')}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage(`Exported ${describe(progress)}.`)
  }

  const load = async (file: File) => {
    try {
      const data = importText(await file.text())
      const question = `Replace what's here now (${describe(progress)}) with the file (${describe(data.progress)})?`
      if (!window.confirm(question)) return setMessage('Import cancelled. Nothing was changed.')
      change(() => data.progress)
      update(data.settings)
      setMessage(`Imported ${describe(data.progress)}.`)
    } catch (e) {
      setMessage((e as Error).message)
    }
  }

  return (
    <section>
      <h2>Back up your progress</h2>
      <p className="lead">
        Progress is saved in this browser only. Export a file now and then, or to move to another computer.
      </p>
      <div className="row">
        <button onClick={save}>Export to a file</button>
        <label className="file">
          Import from a file
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = '' // so the same file can be chosen again
              if (file) void load(file)
            }}
          />
        </label>
      </div>
      <p aria-live="polite">{message}</p>
    </section>
  )
}
