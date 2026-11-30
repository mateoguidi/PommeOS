import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { appName, getApp } from '@/core/apps/registry'
import { useT } from '@/core/i18n'
import { useNotifications, type Notification } from '@/core/notifications'
import { useClock } from '@/core/useClock'
import { AppIcon } from '@/ui/AppIcon'
import { usePhone } from './store'

const SHOW_MS = 5000

export function NotificationCard({ notification, onOpen }: { notification: Notification; onOpen: () => void }) {
  const { t, pick, locale } = useT()
  const app = getApp(notification.appId)
  const now = useClock()
  const age = now.getTime() - notification.at
  const when =
    age < 60_000
      ? t('notify.now')
      : new Date(notification.at).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start gap-3 rounded-[1.4rem] bg-(--menu-bg) p-3 text-left text-label shadow-[0_8px_30px_rgb(0_0_0/0.25)]"
    >
      {app && <AppIcon app={app} size={38} fill={1} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[15px] font-semibold">{notification.title}</span>
          <span className="shrink-0 text-[12px] text-label-secondary">{when}</span>
        </span>
        {notification.body && <span className="line-clamp-2 block text-[14px]">{notification.body}</span>}
        {app && <span className="sr-only">{pick(appName(app, 'ios'))}</span>}
      </span>
    </button>
  )
}

export function SwipeToRemove({ onRemove, children }: { onRemove: () => void; children: ReactNode }) {
  const dragged = useRef(false)
  return (
    <motion.div
      layout
      drag="x"
      dragDirectionLock
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0.9, right: 0.05 }}
      onDragStart={() => (dragged.current = true)}
      onDragEnd={(_, info) => {
        if (info.offset.x < -110 || info.velocity.x < -600) onRemove()
        window.setTimeout(() => (dragged.current = false))
      }}
      onClickCapture={(e) => {
        if (dragged.current) e.stopPropagation()
      }}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: '-110%', transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
      className="touch-pan-y"
    >
      {children}
    </motion.div>
  )
}

export function NotificationBanner() {
  const notification = useNotifications((s) => s.list.find((n) => n.id === s.bannerId))
  const dismiss = useNotifications((s) => s.dismissBanner)

  useEffect(() => {
    if (!notification) return
    const timer = window.setTimeout(dismiss, SHOW_MS)
    return () => window.clearTimeout(timer)
  }, [notification, dismiss])

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[45] flex justify-center px-2 pt-[calc(var(--status-bar-height)-0.5rem)]">
      <AnimatePresence>
        {notification && (
          <motion.div
            key={notification.id}
            role="status"
            initial={{ y: -120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -120, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 1, bottom: 0.1 }}
            onDragEnd={(_, info) => info.offset.y < -30 && dismiss()}
            className="pointer-events-auto w-full max-w-md touch-none"
          >
            <NotificationCard
              notification={notification}
              onOpen={() => {
                dismiss()
                usePhone.getState().launch(notification.appId)
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
