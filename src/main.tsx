import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CaseList, LearnCase } from './Learn'
import { PracticePage } from './Practice'
import { SettingsPage } from './SettingsPage'
import { Setup } from './Setup'
import { StoreProvider, useStore } from './store'
import './style.css'

const PAGES = [
  ['learn', 'Learn'],
  ['recognise', 'Recognise'],
  ['recall', 'Recall'],
  ['setup', 'Set-up'],
  ['settings', 'Settings'],
] as const

const route = () => {
  const [page, id] = location.hash.replace(/^#\/?/, '').split('/')
  return { page: PAGES.find(([p]) => p === page)?.[0] ?? PAGES[0][0], id }
}

function Page({ page, id }: ReturnType<typeof route>) {
  switch (page) {
    case 'learn':
      return id ? <LearnCase id={id} /> : <CaseList />
    case 'recognise':
    case 'recall':
      return <PracticePage key={page} mode={page} />
    case 'setup':
      return <Setup id={id} />
    case 'settings':
      return <SettingsPage />
  }
}

function App() {
  const [current, setCurrent] = useState(route)
  const { saving } = useStore()

  useEffect(() => {
    const onHash = () => {
      setCurrent(route())
      window.scrollTo(0, 0)
    }
    // After a mouse click, let go of the button so space goes back to the main action.
    const onClick = (e: MouseEvent) => {
      const control = (e.target as Element).closest('button, a, input[type=checkbox], label, summary')
      if (e.detail > 0 && control && !control.querySelector('select, input[type=number]'))
        (document.activeElement as HTMLElement | null)?.blur()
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
        <a className="brand" href={`#/${PAGES[0][0]}`}>Cube Trainer</a>
        <nav>
          {PAGES.map(([page, name]) => (
            <a key={page} href={`#/${page}`} aria-current={page === current.page ? 'page' : undefined}>
              {name}
            </a>
          ))}
        </nav>
      </header>
      {!saving && (
        <p className="warning" role="alert">
          The browser couldn't save your progress. Export it from Settings so you don't lose it.
        </p>
      )}
      <Page {...current} />
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)
