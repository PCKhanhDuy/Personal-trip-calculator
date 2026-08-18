import { useEffect } from 'react'
import { useLocalStorage } from './useLocalStorage.js'

/** Nền sáng hay tối, nhớ lại cho lần mở sau. */
export function useTheme() {
  const [theme, setTheme] = useLocalStorage('trip.theme', 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#f7f8fa' : '#1b1d24')
  }, [theme])

  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))]
}
