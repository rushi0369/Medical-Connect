import { useCallback, useState } from 'react'

export type ViewMode = 'list' | 'grid'

/** Persists a page's preferred List / Grid layout in localStorage (defaults to "list"). */
export function useViewMode(storageKey: string, defaultMode: ViewMode = 'list'): [ViewMode, (mode: ViewMode) => void] {
  const [mode, setModeState] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      return saved === 'grid' || saved === 'list' ? saved : defaultMode
    } catch {
      return defaultMode
    }
  })

  const setMode = useCallback(
    (next: ViewMode) => {
      setModeState(next)
      try {
        localStorage.setItem(storageKey, next)
      } catch {
        // Ignore storage quota/privacy errors
      }
    },
    [storageKey],
  )

  return [mode, setMode]
}
