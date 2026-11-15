import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { setAppLauncher } from '@/core/apps/launch'
import { Wallpaper } from '@/ui/Wallpaper'
import { AppSwitcher } from './AppSwitcher'
import { ContextMenu } from '@/ui/ContextMenu'
import { Desktop } from './Desktop'
import { useDesktop } from './store'
import { Dock } from './Dock'
import { useWindowShortcuts } from './shortcuts'
import { MenuBar } from './MenuBar'

export default function MacShell() {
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
        <MenuBar />
        <Desktop />
        <Dock />
        <ContextMenu />
        <AppSwitcher />
      </div>
    </MotionConfig>
  )
}
