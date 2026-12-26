import { useEffect } from 'react'

/** Listen for keys on this screen. Space arrives as "space"; the handler returns true if it used the key. */
export function useKeys(handler: (key: string) => boolean | void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest('select, textarea, input:not([type=checkbox])')) return
      // Someone moving around with Tab expects these to press the focused control.
      if ((e.key === ' ' || e.key === 'Enter') && el.closest('button, a, input, summary')) return
      if (e.repeat && !e.key.startsWith('Arrow')) {
        if (e.key === ' ') e.preventDefault()
        return
      }
      if (handler(e.key === ' ' ? 'space' : e.key.toLowerCase())) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
}
