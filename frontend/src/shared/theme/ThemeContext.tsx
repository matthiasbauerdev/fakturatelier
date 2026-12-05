import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ColorTheme = 'default' | 'blue' | 'green' | 'purple' | 'orange'

interface ThemeState {
  mode: ThemeMode
  colorTheme: ColorTheme
  setMode: (mode: ThemeMode) => void
  setColorTheme: (theme: ColorTheme) => void
}

const ThemeContext = createContext<ThemeState | undefined>(undefined)
const STORAGE_KEY = 'fakturatelier-theme'

interface StoredTheme {
  mode?: ThemeMode
  colorTheme?: ColorTheme
}

function getStoredTheme(): StoredTheme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : {}
  } catch {
    return {}
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const stored = getStoredTheme()
  const [mode, setMode] = useState<ThemeMode>(stored.mode ?? 'system')
  const [colorTheme, setColorTheme] = useState<ColorTheme>(stored.colorTheme ?? 'default')
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    media.addEventListener('change', handler)
    return () => media.removeEventListener('change', handler)
  }, [])

  useEffect(() => {
    const isDark = mode === 'dark' || (mode === 'system' && systemDark)
    const root = document.documentElement
    root.classList.toggle('dark', isDark)
    root.dataset.theme = colorTheme
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode, colorTheme }))
  }, [mode, colorTheme, systemDark])

  return (
    <ThemeContext.Provider value={{ mode, colorTheme, setMode, setColorTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
