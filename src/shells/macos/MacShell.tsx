import { useEffect } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { setAppLauncher } from '@/core/apps/launch'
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
import { MenuBar } from './MenuBar'

export default function MacShell() {
  const booting = useDesktop((s) => s.booting)
  const locked = useDesktop((s) => s.locked)
  const sleeping = useDesktop((s) => s.sleeping)
  const poweredOff = useDesktop((s) => s.poweredOff)
  useWindowShortcuts()

  useEffect(() => setAppLauncher((id) => useDesktop.getState().open(id)), [])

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
