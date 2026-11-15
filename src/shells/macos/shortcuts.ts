import { useEffect } from 'react'
import { getApp, type AppId } from '@/core/apps/registry'
import { useDesktop } from './store'
import { useSwitcher } from './switcher'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

export const shortcutLabel = (key: string) => (isMac ? `⌥${key}` : `Alt+${key}`)

const isTyping = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]')

function withFocused(action: (id: AppId) => void, needsResize = false) {
  return () => {
    const { focusedId } = useDesktop.getState()
    if (!focusedId) return
    if (needsResize && getApp(focusedId)?.window?.resizable === false) return
    action(focusedId)
  }
}

const actions: Record<string, () => void> = {
  KeyW: withFocused((id) => useDesktop.getState().close(id)),
  KeyQ: withFocused((id) => useDesktop.getState().close(id)),
  KeyM: withFocused((id) => useDesktop.getState().minimize(id)),
  KeyH: withFocused((id) => useDesktop.getState().minimize(id)),
  KeyF: withFocused((id) => useDesktop.getState().toggleMaximize(id), true),
  ArrowLeft: withFocused((id) => useDesktop.getState().tile(id, 'left'), true),
  ArrowRight: withFocused((id) => useDesktop.getState().tile(id, 'right'), true),
  ArrowUp: () => useDesktop.getState().setOverview(!useDesktop.getState().overview),
  ArrowDown: () => useDesktop.getState().setOverview(false),
  Comma: () => useDesktop.getState().open('settings'),
}

export function useWindowShortcuts() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const { booting, locked, overview, setOverview } = useDesktop.getState()
      if (booting || locked) return
      const switcher = useSwitcher.getState()

      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'Tab' || e.code === 'Backquote')) {
        e.preventDefault()
        switcher.step(e.shiftKey ? -1 : 1)
        return
      }
      if (e.key === 'Escape' && (switcher.ids || overview)) {
        e.preventDefault()
        if (switcher.ids) switcher.cancel()
        else setOverview(false)
        return
      }
      if (e.code === 'F3' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        setOverview(!overview)
        return
      }
      if (!e.altKey || e.ctrlKey || e.metaKey || e.getModifierState('AltGraph')) return
      if (isTyping(e.target)) return
      const action = actions[e.code]
      if (!action) return
      e.preventDefault()
      action()
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Alt' || !useSwitcher.getState().ids) return
      e.preventDefault()
      useSwitcher.getState().commit()
    }
    const onBlur = () => useSwitcher.getState().cancel()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])
}
