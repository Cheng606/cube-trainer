import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { cleanProgress, type Progress } from './progress'
import { parseSettings, type Settings } from './settings'

const SETTINGS_KEY = 'cube-trainer.settings'
const PROGRESS_KEY = 'cube-trainer.progress'

type Store = {
  settings: Settings
  update: (change: Partial<Settings>) => void
  progress: Progress
  change: (fn: (p: Progress) => Progress) => void
  /** False when the browser refused to save. */
  saving: boolean
}

const Context = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(Context)
  if (!store) throw new Error('useStore needs a StoreProvider')
  return store
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function parseProgress(text: string | null): Progress {
  if (text === null) return cleanProgress(null)
  try {
    return cleanProgress(JSON.parse(text))
  } catch {
    write(`${PROGRESS_KEY}.damaged`, text) // keep a copy rather than overwrite it
    return cleanProgress(null)
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(() => parseSettings(read(SETTINGS_KEY)))
  const [progress, setProgress] = useState(() => parseProgress(read(PROGRESS_KEY)))
  const [saving, setSaving] = useState(true)
  const loaded = useRef({ settings, progress })

  // Only save real changes, so a tab that has just opened never writes over another one.
  useEffect(() => {
    if (settings === loaded.current.settings) return
    loaded.current.settings = settings
    setSaving(write(SETTINGS_KEY, JSON.stringify(settings)))
  }, [settings])
  useEffect(() => {
    if (progress === loaded.current.progress) return
    loaded.current.progress = progress
    setSaving(write(PROGRESS_KEY, JSON.stringify(progress)))
  }, [progress])

  // If the app is open in two tabs, pick up what the other one saved.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SETTINGS_KEY) setSettings((loaded.current.settings = parseSettings(e.newValue)))
      if (e.key === PROGRESS_KEY) setProgress((loaded.current.progress = parseProgress(e.newValue)))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return (
    <Context.Provider
      value={{
        settings,
        update: (change) => setSettings((s) => ({ ...s, ...change })),
        progress,
        change: setProgress,
        saving,
      }}
    >
      {children}
    </Context.Provider>
  )
}
