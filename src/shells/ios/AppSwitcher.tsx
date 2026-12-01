import { AnimatePresence, motion } from 'motion/react'
import { appName, getApp, type AppId } from '@/core/apps/registry'
import { useT } from '@/core/i18n'
import { AppIcon } from '@/ui/AppIcon'
import { Wallpaper } from '@/ui/Wallpaper'
import { usePhone } from './store'

function Card({ id }: { id: AppId }) {
  const app = getApp(id)
  const { pick } = useT()
  if (!app) return null
  const name = pick(appName(app, 'ios'))
  const { launch, closeApp, openId, setSwitcher } = usePhone.getState()

  return (
    <motion.li
      layout
      exit={{ y: -500, opacity: 0, transition: { type: 'spring', stiffness: 300, damping: 34 } }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 1, bottom: 0.15 }}
      onDragEnd={(_, info) => {
        if (info.offset.y < -120 || info.velocity.y < -700) closeApp(id)
      }}
      className="flex w-[62vw] max-w-xs shrink-0 snap-center touch-pan-x flex-col gap-2"
    >
      <span className="flex items-center gap-2 px-1 text-[14px] font-semibold text-white drop-shadow">
        <AppIcon app={app} size={28} fill={1} />
        {name}
      </span>
      <button
        type="button"
        aria-label={name}
        onClick={(e) => {
          if (id === openId) return setSwitcher(false)
          const r = e.currentTarget.getBoundingClientRect()
          launch(id, { x: r.x, y: r.y, width: r.width, height: r.height })
        }}
        className="flex aspect-[9/17] flex-col overflow-hidden rounded-[1.75rem] bg-surface shadow-[0_20px_50px_rgb(0_0_0/0.35)]"
      >
        <span className="shrink-0 border-b border-separator bg-titlebar py-3 text-center text-[13px] font-semibold text-label">
          {name}
        </span>
        <span className="grid flex-1 place-items-center" style={{ background: app.icon.background }}>
          <AppIcon app={app} size={88} fill={1} />
        </span>
      </button>
    </motion.li>
  )
}

export function AppSwitcher() {
  const recent = usePhone((s) => s.recent)
  const goHome = usePhone((s) => s.goHome)
  const { t } = useT()

  return (
    <motion.section
      aria-label={t('switcher.label')}
      initial={{ opacity: 0, scale: 1.04 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => e.target === e.currentTarget && goHome()}
      className="absolute inset-0 isolate z-30 flex items-center"
    >
      <Wallpaper />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-black/35" />
      {recent.length === 0 ? (
        <p className="pointer-events-none w-full text-center text-[15px] text-white drop-shadow">
          {t('switcher.empty')}
        </p>
      ) : (
        <ul
          onClick={(e) => e.target === e.currentTarget && goHome()}
          className="flex w-full snap-x snap-mandatory gap-4 overflow-x-auto px-[19vw] py-6 [scrollbar-width:none]"
        >
          <AnimatePresence>
            {recent.map((id) => (
              <Card key={id} id={id} />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </motion.section>
  )
}
