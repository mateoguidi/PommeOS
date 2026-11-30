import { Suspense, useEffect, useRef } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { appName, getApp, type AppId } from '@/core/apps/registry'
import { useT } from '@/core/i18n'
import { useViewport } from '@/core/useViewport'
import { usePhone, type IconRect } from './store'

const zoom = { type: 'spring', stiffness: 300, damping: 32 } as const
const settle = { type: 'spring', stiffness: 400, damping: 40 } as const

interface AppViewProps {
  id: AppId
  origin: IconRect | null
}

export function AppView({ id, origin }: AppViewProps) {
  const app = getApp(id)
  const goHome = usePhone((s) => s.goHome)
  const { width, height } = useViewport()
  const { t, pick } = useT()
  const ref = useRef<HTMLElement>(null)
  const dragY = useMotionValue(0)
  const scale = useTransform(dragY, [0, -height / 2], [1, 0.75])
  const lift = useTransform(dragY, [0, -height / 2], [0, -height * 0.2])
  const corner = useTransform(dragY, [0, -100], [0, 40])
  const panned = useRef(false)

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])

  if (!app?.component) return null
  const Content = app.component

  const asIcon = origin
    ? {
        x: origin.x + origin.width / 2 - width / 2,
        y: origin.y + origin.height / 2 - height / 2,
        scaleX: origin.width / width,
        scaleY: origin.height / height,
        borderRadius: '22.5%',
        opacity: 1,
      }
    : { x: 0, y: 0, scaleX: 0.5, scaleY: 0.5, borderRadius: '22.5%', opacity: 0 }
  const asScreen = { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: '0%', opacity: 1 }

  const close = () => {
    animate(dragY, 0, settle)
    goHome()
  }

  return (
    <motion.section
      ref={ref}
      tabIndex={-1}
      aria-label={pick(appName(app, 'ios'))}
      initial={asIcon}
      animate={asScreen}
      exit={asIcon}
      transition={zoom}
      className="absolute inset-0 z-10 overflow-hidden outline-none"
    >
      <motion.div
        style={{ scale, y: lift, borderRadius: corner, originY: 1 }}
        className="flex h-full flex-col overflow-hidden bg-surface"
      >
        <header className="shrink-0 border-b border-separator bg-titlebar pt-(--status-bar-height)">
          <h1 className="pb-2.5 text-center text-[17px] font-semibold text-label">{pick(appName(app, 'ios'))}</h1>
        </header>
        <div className="min-h-0 flex-1">
          <Suspense fallback={<div className="h-full bg-surface" />}>
            <Content />
          </Suspense>
        </div>
        <footer className="flex shrink-0 justify-center bg-surface pt-2 pb-[max(env(safe-area-inset-bottom),0.5rem)]">
          <motion.button
            type="button"
            aria-label={t('ios.goHome')}
            onPointerDown={() => (panned.current = false)}
            onPanStart={() => (panned.current = true)}
            onPan={(_, info) => dragY.set(Math.min(0, info.offset.y))}
            onPanEnd={(_, info) => {
              if (info.offset.y < -height * 0.3 && info.velocity.y > -400) {
                animate(dragY, 0, settle)
                usePhone.getState().setSwitcher(true)
              } else if (info.offset.y < -80 || info.velocity.y < -500) close()
              else animate(dragY, 0, settle)
            }}
            onClick={() => !panned.current && close()}
            className="flex h-5 w-44 touch-none items-center justify-center"
          >
            <span className="h-[5px] w-[134px] rounded-full bg-label" />
          </motion.button>
        </footer>
      </motion.div>

      <motion.div
        aria-hidden
        initial={{ opacity: 1 }}
        animate={{ opacity: 0, transition: { duration: 0.25, delay: 0.1 } }}
        exit={{ opacity: 1, transition: { duration: 0.15 } }}
        className="pointer-events-none absolute inset-0"
        style={{ background: app.icon.background }}
      />
    </motion.section>
  )
}
