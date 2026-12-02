import { useEffect, useState } from 'react'

export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'soundframe-theme'

export function getStoredTheme(): ThemePreference {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    if (val === 'light' || val === 'dark' || val === 'system') return val
  } catch {
    // ignore storage errors
  }
  return 'system'
}

export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  ) {
    return 'light'
  }
  return 'dark'
}

export function applyThemeToDocument(pref: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(pref)
  const root = document.documentElement
  root.classList.remove('light', 'dark')
  root.classList.add(resolved)

  const themeMeta = document.querySelector('meta[name="theme-color"]')
  if (themeMeta) {
    themeMeta.setAttribute(
      'content',
      resolved === 'light' ? '#f4f3ef' : '#0e0f12',
    )
  }
  return resolved
}

export function useThemePreference() {
  const [preference, setPreference] = useState<ThemePreference>(() =>
    getStoredTheme(),
  )
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
    resolveTheme('system'),
  )

  const resolved: ResolvedTheme =
    preference === 'system' ? systemTheme : preference

  useEffect(() => {
    applyThemeToDocument(resolved)
    try {
      localStorage.setItem(STORAGE_KEY, preference)
    } catch {
      // ignore
    }
  }, [preference, resolved])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => {
      setSystemTheme(mq.matches ? 'light' : 'dark')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const cycleTheme = () => {
    setPreference((prev) =>
      prev === 'system' ? 'light' : prev === 'light' ? 'dark' : 'system',
    )
  }

  return { preference, resolved, setPreference, cycleTheme }
}
