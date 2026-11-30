import { useEffect } from 'react'
import { AnimatePresence, MotionConfig } from 'motion/react'
import { setAppLauncher } from '@/core/apps/launch'
import { setLinkHandler, useBrowser, useLinkInterception } from '@/core/links'
import { ContextMenu } from '@/ui/ContextMenu'
import { Wallpaper } from '@/ui/Wallpaper'
import { AppView } from './AppView'
import { HomeScreen } from './HomeScreen'
import { StatusBar } from './StatusBar'
import { usePhone } from './store'

export default function IOSShell() {
  const openId = usePhone((s) => s.openId)
  const origin = usePhone((s) => s.origin)

  useLinkInterception()
  useEffect(() => {
    const restoreLinks = setLinkHandler((url) => {
      useBrowser.getState().navigate(url)
      usePhone.getState().launch('safari')
    })
    const restoreLauncher = setAppLauncher((id) => usePhone.getState().launch(id))
    return () => {
      restoreLinks()
      restoreLauncher()
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && usePhone.getState().openId) usePhone.getState().goHome()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate h-dvh w-screen overflow-hidden">
        <Wallpaper />
        <HomeScreen appOpen={openId !== null} />
        <AnimatePresence>{openId && <AppView key={openId} id={openId} origin={origin} />}</AnimatePresence>
        <ContextMenu />
        <StatusBar overApp={openId !== null} showTime />
      </div>
    </MotionConfig>
  )
}
