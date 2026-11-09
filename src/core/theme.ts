import { useEffect, useSyncExternalStore } from 'react'
import { useSettings } from './store/settings'
import type { ResolvedTheme } from './types'

const darkScheme = '(prefers-color-scheme: dark)'

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(darkScheme)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

const systemTheme = (): ResolvedTheme => (window.matchMedia(darkScheme).matches ? 'dark' : 'light')

export function useResolvedTheme(): ResolvedTheme {
  const preference = useSettings((s) => s.theme)
  const system = useSyncExternalStore(subscribe, systemTheme)
  return preference === 'auto' ? system : preference
}

export function useApplyTheme() {
  const theme = useResolvedTheme()
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])
}
