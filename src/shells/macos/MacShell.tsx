import { MotionConfig } from 'motion/react'
import { Wallpaper } from '@/ui/Wallpaper'
import { MenuBar } from './MenuBar'

export default function MacShell() {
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
      </div>
    </MotionConfig>
  )
}
