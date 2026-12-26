import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CaseList, LearnCase } from './Learn'
import { loadSettings, saveSettings, type Settings } from './settings'
import { SettingsPage } from './SettingsPage'
import './style.css'

const route = () => location.hash.replace(/^#\/?/, '').split('/')

function App() {
  const [[page, id], setRoute] = useState(route)
  const [settings, setSettings] = useState(loadSettings)
  const update = (change: Partial<Settings>) => setSettings((s) => ({ ...s, ...change }))

  useEffect(() => saveSettings(settings), [settings])
  useEffect(() => {
    const onHash = () => {
      setRoute(route())
      window.scrollTo(0, 0)
    }
    // After a mouse click, let go of the button so space goes back to the main action.
    const onClick = (e: MouseEvent) => {
      if (e.detail > 0) (e.target as Element).closest<HTMLElement>('button, a, input[type=checkbox], label')
        && (document.activeElement as HTMLElement | null)?.blur()
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('click', onClick)
    }
  }, [])

  return (
    <>
      <header className="top">
        <a className="brand" href="#/learn">Cube Trainer</a>
        <nav>
          <a href="#/learn" aria-current={page !== 'settings' ? 'page' : undefined}>Learn</a>
          <a href="#/settings" aria-current={page === 'settings' ? 'page' : undefined}>Settings</a>
        </nav>
      </header>
      {page === 'settings' ? (
        <SettingsPage settings={settings} update={update} />
      ) : id ? (
        <LearnCase id={id} settings={settings} update={update} />
      ) : (
        <CaseList settings={settings} />
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
