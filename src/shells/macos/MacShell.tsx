import { useEffect } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { setAppLauncher } from '@/core/apps/launch'
import type { AppId } from '@/core/apps/registry'
import { setLinkHandler, useBrowser, useLinkInterception } from '@/core/links'
import { Wallpaper } from '@/ui/Wallpaper'
import { AppSwitcher } from './AppSwitcher'
import { BootScreen } from './BootScreen'
import { ContextMenu } from '@/ui/ContextMenu'
import { Desktop } from './Desktop'
import { useDesktop } from './store'
import { Dock } from './Dock'
import { LockScreen } from './LockScreen'
import { OffScreen, SleepScreen } from './PowerScreens'
import { useWindowShortcuts } from './shortcuts'
import { Spotlight } from './Spotlight'
import { useSpotlight } from './spotlight'
import { MenuBar } from './MenuBar'

export default function MacShell() {
  const booting = useDesktop((s) => s.booting)
  const locked = useDesktop((s) => s.locked)
  const sleeping = useDesktop((s) => s.sleeping)
  const poweredOff = useDesktop((s) => s.poweredOff)
  const spotlight = useSpotlight((s) => s.open)
  useWindowShortcuts()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || (e.key.toLowerCase() !== 'k' && e.code !== 'Space')) return
      const { booting, locked } = useDesktop.getState()
      if (booting || locked) return
      e.preventDefault()
      useSpotlight.getState().toggle()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
  useLinkInterception()

  useEffect(() => {
    const restore = setLinkHandler((url) => {
      useBrowser.getState().navigate(url)
      useDesktop.getState().open('safari')
    })
    const restoreLauncher = setAppLauncher((id) => useDesktop.getState().open(id))
    const onBlur = () =>
      setTimeout(() => {
        const frame = document.activeElement
        if (!(frame instanceof HTMLIFrameElement)) return
        const id = frame.closest<HTMLElement>('[data-window-id]')?.dataset.windowId
        if (id) useDesktop.getState().focus(id as AppId)
      })
    window.addEventListener('blur', onBlur)
    return () => {
      restore()
      restoreLauncher()
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="mac-cursor relative isolate h-dvh w-screen overflow-hidden"
        onContextMenu={(e) => {
          if ((e.target as HTMLElement).closest('input, textarea, [contenteditable="true"], .select-text')) return
          e.preventDefault()
        }}
      >
        <Wallpaper />
        <div inert={booting || locked} className="contents">
          <MenuBar />
          <Desktop />
          <Dock />
          <ContextMenu />
          <AppSwitcher />
          <AnimatePresence>{spotlight && <Spotlight key="spotlight" />}</AnimatePresence>
        </div>
        <AnimatePresence>
          {locked && <LockScreen key="lock" active={!booting && !sleeping && !poweredOff} />}
        </AnimatePresence>
        <AnimatePresence>{booting && <BootScreen key="boot" />}</AnimatePresence>
        <AnimatePresence>
          {sleeping && <SleepScreen key="sleep" />}
          {poweredOff && <OffScreen key="off" />}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
