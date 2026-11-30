import { useRef } from 'react'
import { AnimatePresence, animate, motion, type MotionValue } from 'motion/react'
import { profile } from '@/content/profile'
import { useT } from '@/core/i18n'
import { useNotifications } from '@/core/notifications'
import { useClock } from '@/core/useClock'
import { useViewport } from '@/core/useViewport'
import { Glyph } from '@/ui/Glyph'
import { Wallpaper } from '@/ui/Wallpaper'
import { NotificationCard, SwipeToRemove } from './NotificationBanner'
import { coverSpring, usePhone } from './store'

const SHOWN = 5

export function LockScreen({ coverY }: { coverY: MotionValue<number> }) {
  const unlock = usePhone((s) => s.unlock)
  const notifications = useNotifications((s) => s.list)
  const { remove, clear } = useNotifications.getState()
  const now = useClock()
  const { height } = useViewport()
  const { t, locale } = useT()
  const vertical = useRef(true)
  const date = now.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })
  const time = now.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')

  const dismiss = (then?: () => void) =>
    animate(coverY, -height, coverSpring).then(() => {
      unlock()
      then?.()
    })

  return (
    <motion.section
      aria-label={t('ios.lockScreen')}
      style={{ y: coverY }}
      onPanStart={(_, info) => (vertical.current = Math.abs(info.offset.y) >= Math.abs(info.offset.x))}
      onPan={(_, info) => {
        if (!vertical.current) return
        coverY.set(info.offset.y < 0 ? info.offset.y : info.offset.y * 0.12)
      }}
      onPanEnd={(_, info) => {
        if (!vertical.current) return
        if (info.offset.y < -height * 0.25 || info.velocity.y < -600) void dismiss()
        else animate(coverY, 0, coverSpring)
      }}
      className="absolute inset-0 isolate z-40 flex touch-none flex-col items-center text-white"
    >
      <Wallpaper />
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/15" />

      <header className="flex flex-col items-center pt-[calc(var(--status-bar-height)+1.5rem)] drop-shadow">
        <p className="text-xl font-medium">{date}</p>
        <time dateTime={now.toISOString()} className="text-[5.5rem] leading-none font-bold tabular-nums">
          {time}
        </time>
      </header>

      {notifications.length > 0 && (
        <section aria-label={t('notify.label')} className="mt-8 w-full max-w-md px-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-[15px] font-semibold drop-shadow">{t('notify.label')}</h2>
            <button
              type="button"
              onClick={clear}
              aria-label={t('notify.clear')}
              title={t('notify.clear')}
              className="flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-1 text-[13px] font-medium transition-colors active:bg-white/40"
            >
              <Glyph name="close" strokeWidth={2.6} className="size-3" />
              {t('notify.clear')}
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {notifications.slice(0, SHOWN).map((n) => (
                <li key={n.id}>
                  <SwipeToRemove onRemove={() => remove(n.id)}>
                    <NotificationCard
                      notification={n}
                      onOpen={() => void dismiss(() => usePhone.getState().launch(n.appId))}
                    />
                  </SwipeToRemove>
                </li>
              ))}
            </AnimatePresence>
          </ul>
          {notifications.length > SHOWN && (
            <p className="mt-2 text-center text-[13px] text-white/80 drop-shadow">
              {t('notify.more', { count: notifications.length - SHOWN })}
            </p>
          )}
        </section>
      )}

      <footer className="mt-auto flex flex-col items-center gap-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <p className="text-sm text-white/80 drop-shadow">{profile.name}</p>
        <motion.button
          type="button"
          onClick={() => void dismiss()}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 1.2, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.6 }}
          className="text-[15px] font-medium drop-shadow"
        >
          {t('ios.swipeToUnlock')}
        </motion.button>
        <span aria-hidden className="h-[5px] w-[134px] rounded-full bg-white" />
      </footer>
    </motion.section>
  )
}
