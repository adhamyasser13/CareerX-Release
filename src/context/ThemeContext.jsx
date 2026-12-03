import { createContext, useCallback, useContext, useLayoutEffect, useState } from 'react'
import {
  APPEARANCE_KEY,
  getSystemAppearance,
  normalizePreference,
  persistPreference,
  readPreference,
  resolveTheme,
} from '../lib/theme.js'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(() => readPreference())
  const [systemDark, setSystemDark] = useState(() => getSystemAppearance()?.matches ?? false)
  const resolvedTheme = resolveTheme(preference, systemDark)

  const setPreference = useCallback((value) => {
    const next = normalizePreference(value)
    if (next === 'system') setSystemDark(getSystemAppearance()?.matches ?? false)
    setPreferenceState(next)
    persistPreference(next)
  }, [])

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    root.style.colorScheme = resolvedTheme
    root.style.removeProperty('background-color')
  }, [resolvedTheme])

  useLayoutEffect(() => {
    if (preference !== 'system') return

    const media = getSystemAppearance()
    if (!media) return

    const sync = () => setSystemDark(media.matches)
    if (media.addEventListener) {
      media.addEventListener('change', sync)
    } else {
      media.addListener(sync)
    }
    sync()
    return () => {
      if (media.removeEventListener) {
        media.removeEventListener('change', sync)
      } else {
        media.removeListener(sync)
      }
    }
  }, [preference])

  useLayoutEffect(() => {
    function sync(event) {
      if (event.key !== APPEARANCE_KEY && event.key !== null) return
      try {
        if (event.storageArea !== window.localStorage) return
      } catch {
        return
      }

      const next = readPreference()
      if (next === 'system') setSystemDark(getSystemAppearance()?.matches ?? false)
      setPreferenceState(next)
    }

    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  return (
    <ThemeContext.Provider value={{ preference, resolvedTheme, setPreference }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider')
  return theme
}
