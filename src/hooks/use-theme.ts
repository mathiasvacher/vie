import { useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'

const initial = (): Theme =>
  (localStorage.getItem('vie-theme') as Theme | null) ??
  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

/** Même principe que meteo : classe light-theme / dark-theme sur <body>. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initial)
  useEffect(() => {
    document.body.classList.remove('light-theme', 'dark-theme')
    document.body.classList.add(`${theme}-theme`)
    localStorage.setItem('vie-theme', theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0f1113' : '#f5f5f7')
  }, [theme])
  return { theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }
}
