import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, MotionConfig, useMotionValue } from 'motion/react'
import { useShallow } from 'zustand/react/shallow'
import { setAppLauncher } from '@/core/apps/launch'
import { t } from '@/core/i18n'
import { setLinkHandler, useBrowser, useLinkInterception } from '@/core/links'
import { notify, useNotifications } from '@/core/notifications'
import { useViewport } from '@/core/useViewport'
import { ContextMenu } from '@/ui/ContextMenu'
import { Wallpaper } from '@/ui/Wallpaper'
import { AppSwitcher } from './AppSwitcher'
import { AppView } from './AppView'
import { ControlCenter } from './ControlCenter'
import { HomeScreen } from './HomeScreen'
import { LockScreen } from './LockScreen'
import { NotificationBanner } from './NotificationBanner'
import { StatusBar } from './StatusBar'
import { coverSpring, usePhone } from './store'

function Brightness() {
  const brightness = usePhone((s) => s.brightness)
  if (brightness >= 1) return null
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[60] bg-black"
      style={{ opacity: (1 - brightness) * 0.8 }}
    />
  )
}

export default function IOSShell() {
  const { locked, openId, origin, controlCenter, switcher } = usePhone(
    useShallow((s) => ({
      locked: s.locked,
      openId: s.openId,
      origin: s.origin,
      controlCenter: s.controlCenter,
      switcher: s.switcher,
    })),
  )
  const welcomed = useRef(false)
  const { height } = useViewport()
  const coverY = useMotionValue(locked ? 0 : -height)
  const [pulling, setPulling] = useState(false)

  useEffect(() => {
    if (locked) animate(coverY, 0, coverSpring)
  }, [locked, coverY])

  const pull = {
    start: () => {
      coverY.set(-height)
      setPulling(true)
    },
    move: ({ offset }: { offset: { y: number } }) => coverY.set(Math.min(0, -height + Math.max(0, offset.y))),
    end: ({ offset, velocity }: { offset: { y: number }; velocity: { y: number } }) => {
      if (offset.y > height * 0.25 || velocity.y > 500) {
        animate(coverY, 0, coverSpring).then(() => {
          usePhone.setState({ locked: true, controlCenter: false, switcher: false })
          setPulling(false)
        })
      } else {
        animate(coverY, -height, coverSpring).then(() => setPulling(false))
      }
    },
  }

  useEffect(() => {
    useNotifications.setState({ enabled: true })
    return () => useNotifications.setState({ enabled: false })
  }, [])

  useEffect(() => {
    if (locked || welcomed.current) return
    welcomed.current = true
    const timer = window.setTimeout(
      () => notify({ appId: 'about', title: t('notify.welcomeTitle'), body: t('notify.welcomeBody') }),
      1200,
    )
    return () => window.clearTimeout(timer)
  }, [locked])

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
      if (e.key !== 'Escape') return
      const { controlCenter, switcher, openId, setControlCenter, setSwitcher, goHome } = usePhone.getState()
      if (controlCenter) setControlCenter(false)
      else if (switcher) setSwitcher(false)
      else if (openId) goHome()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate h-dvh w-screen overflow-hidden">
        <Wallpaper />
        <div inert={locked || controlCenter} className="contents">
          <HomeScreen appOpen={openId !== null} />
          <AnimatePresence>{openId && <AppView key={openId} id={openId} origin={origin} />}</AnimatePresence>
          {!openId && !switcher && (
            <motion.div
              aria-hidden
              onPanEnd={(_, info) => info.offset.y < -60 && usePhone.getState().setSwitcher(true)}
              className="absolute inset-x-0 bottom-0 z-20 h-3 touch-none"
            />
          )}
          <AnimatePresence>{switcher && <AppSwitcher key="switcher" />}</AnimatePresence>
          <ContextMenu />
        </div>
        {(locked || pulling) && <LockScreen coverY={coverY} />}
        <AnimatePresence>{controlCenter && <ControlCenter key="control-center" />}</AnimatePresence>
        <NotificationBanner />
        <Brightness />
        <StatusBar
          overApp={openId !== null && !locked && !controlCenter && !switcher}
          showTime={!locked && !pulling}
          onPull={locked || controlCenter ? undefined : pull}
        />
      </div>
    </MotionConfig>
  )
}
